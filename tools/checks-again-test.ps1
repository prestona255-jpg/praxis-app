# QUICK SET (1 Jan 2027) -- proves the one more run, alone, of tools/checks.ps1. That script runs this as the self check
# "self again-alone"; by hand:
#   powershell -NoProfile -ExecutionPolicy Bypass -File tools/checks-again-test.ps1 [-Checks <another copy of the script>]
# It makes a small tree of made-up checks, puts a copy of tools/checks.ps1 in it, byte for byte, and runs that copy. No real
# suite or harness runs and no Chrome starts. Each made-up check writes one line to runs.txt every time it is run, and
# passes or fails as plan.txt says, so how often and in what order things ran is counted there and not taken from the
# script's own words. What the real files say (the part line and the seconds note as tools/checks-join.ps1 reads them, the
# out-of-time line of tools/rig/run.ps1) is read out of those files, so a change there is seen here.
# The cases do not depend on each other: three groups of them run side by side (-Group 1 to 3), each in a tree of its own.
# Exit: 0 every case as wanted; 1 one was not; 2 it could not finish.
param([string]$Checks = '', [string]$Dir = '', [int]$Group = 0)
$Groups = 3
$ErrorActionPreference = 'Stop'
$utf8 = New-Object System.Text.UTF8Encoding($false)
# "::" is broken up in everything printed: on GitHub a line of a test's own output would otherwise become a real note.
function Say([string]$s) { [Console]::Out.WriteLine($s.Replace('::', ': :')); [Console]::Out.Flush() }
function Put([string]$rel, [string]$text) {
  $p = Join-Path $script:tree $rel
  [void][IO.Directory]::CreateDirectory((Split-Path -Parent $p))
  [IO.File]::WriteAllText($p, $text, $utf8)
}
function Want([string]$what, $held) { if (-not $held) { [void]$script:bad.Add($what) } }
function Count-Of($list, [string]$item) { return @($list | Where-Object { $_ -ceq $item }).Count }

# One run of the copy. $plan: "id=mode" for each check that does not simply pass. Returns its exit code, its lines, and
# the checks that really ran, in order.
function Go([string[]]$plan, [string[]]$argList, [hashtable]$vars = @{}, [string]$file = 'checks.ps1') {
  Put 'plan.txt' (($plan -join "`n") + "`n")
  Put 'runs.txt' ''
  $all = @{ GITHUB_ACTIONS = ''; GITHUB_STEP_SUMMARY = ''; PRAXIS_PROVE_RED = '' }
  foreach ($k in @($vars.Keys)) { $all[$k] = $vars[$k] }
  foreach ($k in @($all.Keys)) { [Environment]::SetEnvironmentVariable($k, $all[$k], 'Process') }
  $out = @(& powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $script:tree ('tools\' + $file)) @argList)
  $code = $LASTEXITCODE
  foreach ($k in @($all.Keys)) { [Environment]::SetEnvironmentVariable($k, '', 'Process') }
  $script:lastOut = $out
  return @{ code = $code; out = $out; runs = @([IO.File]::ReadAllLines((Join-Path $script:tree 'runs.txt')) | Where-Object { $_ -ne '' }) }
}
# The lines under "AGAIN ALONE: ..." down to the last line of the run, which must come straight after them.
function Alone-Block($r) {
  $at = -1; $n = 0
  for ($i = 0; $i -lt $r.out.Count; $i++) { if ($r.out[$i].StartsWith('AGAIN ALONE: ', [StringComparison]::Ordinal)) { $at = $i; $n++ } }
  Want ('one AGAIN ALONE line, not ' + $n) ($n -eq 1)
  if ($n -ne 1) { return @{ line = ''; under = @(); last = '' } }
  $under = New-Object System.Collections.ArrayList
  $i = $at + 1
  while ($i -lt $r.out.Count -and $r.out[$i].StartsWith('  ', [StringComparison]::Ordinal)) { [void]$under.Add($r.out[$i]); $i++ }
  $last = ''; if ($i -lt $r.out.Count) { $last = $r.out[$i] }
  return @{ line = $r.out[$at]; under = $under.ToArray(); last = $last }
}
# The seconds of the lines "<word>  <id>  exit <n>  <s> s  | <detail>", in the order printed.
function Line-Seconds($r, [string]$id, [string]$rest) {
  foreach ($ln in $r.out) { if ($ln -cmatch ('^(PASS|FAIL)  ' + [regex]::Escape($id) + '  exit -?[0-9]+  ([0-9.]+) s  \| ' + $rest + '$')) { [double]::Parse($Matches[2], [Globalization.CultureInfo]::InvariantCulture) } }
}

try {
  $tools = Split-Path -Parent $MyInvocation.MyCommand.Path
  if (-not $Checks) { $Checks = Join-Path $tools 'checks.ps1' }
  if (-not $Dir) { $Dir = Join-Path $env:TEMP ('praxis-again-test-' + [guid]::NewGuid().ToString('N').Substring(0, 8)) }
  if ($Group -eq 0) {
    $kids = @()
    for ($g = 1; $g -le $Groups; $g++) {
      $psi = New-Object System.Diagnostics.ProcessStartInfo
      $psi.FileName = 'powershell.exe'
      $psi.Arguments = '-NoProfile -ExecutionPolicy Bypass -File "' + $PSCommandPath + '" -Checks "' + $Checks + '" -Dir "' + (Join-Path $Dir ('group-' + $g)) + '" -Group ' + $g
      $psi.UseShellExecute = $false; $psi.CreateNoWindow = $true; $psi.RedirectStandardOutput = $true
      $p = [System.Diagnostics.Process]::Start($psi)
      $kids += @{ p = $p; out = $p.StandardOutput.ReadToEndAsync() }
    }
    $good = 0; $ran = 0; $whole = 0; $clean = $true
    foreach ($kid in $kids) {
      $kid.p.WaitForExit()
      $said = $kid.out.Result
      foreach ($ln in ($said -split "`r?`n")) { if ($ln -ne '' -and $ln -cnotmatch '^AGAIN-GROUP: ') { Say $ln } }
      if ($kid.p.ExitCode -ne 0) { $clean = $false }
      if ($said -cmatch '(?m)^AGAIN-GROUP: ([0-9]+) of ([0-9]+), of ([0-9]+) in all') { $good += [int]$Matches[1]; $ran += [int]$Matches[2]; $whole = [int]$Matches[3] } else { $clean = $false }
    }
    if ($ran -ne $whole -or $ran -eq 0) { $clean = $false; Say ('FAIL  the groups ran ' + $ran + ' cases of ' + $whole) }
    Say ('AGAIN-TEST: ' + $good + ' of ' + $whole + ' cases as wanted')
    if ($clean -and $good -eq $whole) { exit 0 }
    exit 1
  }
  $script:tree = Join-Path $Dir 'tree'
  $script:bad = New-Object System.Collections.ArrayList
  $script:lastOut = @()
  $own = Join-Path $Dir 'temp'
  [void][IO.Directory]::CreateDirectory($own)
  $env:TEMP = $own; $env:TMP = $own      # the copies' own log folders go here

  # What the real files say.
  $text = [IO.File]::ReadAllText($Checks)
  $join = [IO.File]::ReadAllText((Join-Path $tools 'checks-join.ps1'))
  $runner = [IO.File]::ReadAllText((Join-Path $tools 'rig\run.ps1'))
  $m = [regex]::Match($join, '\$line -cnotmatch ''([^'']+)''')
  if (-not $m.Success) { throw 'the part line''s pattern was not found in tools/checks-join.ps1' }
  $partPattern = $m.Groups[1].Value
  $m = [regex]::Match($join, '\(\[string\]\$secNotes\[0\]\.message -split ''([^'']+)''\)\) \{\s*if \(\$item -cmatch ''([^'']+)''\)')
  if (-not $m.Success) { throw 'the way the seconds note is read was not found in tools/checks-join.ps1' }
  $split = $m.Groups[1].Value; $itemPattern = $m.Groups[2].Value
  $m = [regex]::Match($runner, 'if \(-not \$done\) \{ \[IO\.File\]::AppendAllText\(\$Out, "`n(RUNNER: [^"`]*)`n"')
  if (-not $m.Success) { throw 'the out-of-time line was not found in tools/rig/run.ps1' }
  $lateLine = $m.Groups[1].Value.Replace('$TimeoutSec', '900')
  if ($runner -cnotmatch 'elseif \(\$done\) \{ exit 1 \} else \{ exit 2 \}') { throw 'tools/rig/run.ps1 no longer ends with exit 2 when it runs out of time' }
  $harness = @([regex]::Matches($text, '(?m)^  @\(''([^'']+)'',\s*''([^'']+)''\)') | ForEach-Object { ,@($_.Groups[1].Value, $_.Groups[2].Value) })
  if ($harness.Count -lt 4) { throw 'fewer than four harnesses were found in the script' }

  # The tree. A made-up check: it notes its run, then does what the plan says.
  $js = @'
var fso = new ActiveXObject('Scripting.FileSystemObject'), root = '@ROOT@', id = '@ID@';
if (id === 'parse') { id = 'parse ' + WScript.Arguments(0); }
var f = fso.OpenTextFile(root + '\\runs.txt', 8, true); f.WriteLine(id); f.Close();
function all(n) { var t = fso.OpenTextFile(root + '\\' + n, 1), s = t.AtEndOfStream ? '' : t.ReadAll(); t.Close(); return s.replace(/\r/g, '').split('\n'); }
var runs = all('runs.txt'), plan = all('plan.txt'), n = 0, mode = 'pass', i;
for (i = 0; i < runs.length; i++) { if (runs[i] === id) { n++; } }
for (i = 0; i < plan.length; i++) { if (plan[i].indexOf(id + '=') === 0) { mode = plan[i].substring(id.length + 1); } }
if (mode === 'sleep') { WScript.Sleep(60000); }
if (mode !== 'pass') { WScript.Sleep(400); }
if (mode === 'always' || ((mode === 'once' || mode === 'long') && n === 1)) {
  WScript.Echo('FAIL  ' + id + ' run ' + n); WScript.Echo('          got ' + n);
  for (i = 0; mode === 'long' && i < 60; i++) { WScript.Echo('FAIL  more ' + i); }
  WScript.Quit(1);
}
WScript.Echo(id + ' run ' + n + ' is well'); WScript.Quit(0);
'@
  $jsRoot = $script:tree.Replace('\', '\\')
  foreach ($h in $harness) { Put $h[1] ($js.Replace('@ROOT@', $jsRoot).Replace('@ID@', 'harness ' + $h[0])) }
  Put 'tools\parse-check' ($js.Replace('@ROOT@', $jsRoot).Replace('@ID@', 'parse'))
  Put 'sw.js' "var CACHE_VERSION = 'made-up';`n"
  foreach ($s in @('s1', 's2')) { Put ('tools\rig\scenarios\' + $s + '.js') "// made up`n" }
  Copy-Item -LiteralPath (Join-Path $tools 'rig\motion.js') -Destination (Join-Path $script:tree 'tools\rig\motion.js')
  # Stand-ins: were a part ever to hold this self check, it would end at once and not start itself.
  foreach ($n in @('again', 'join')) { Put ('tools\checks-' + $n + '-test.ps1') ('[IO.File]::AppendAllText(''' + (Join-Path $script:tree 'runs.txt') + ''', "self ' + $n + '`r`n"); exit 3') }
  Put 'tools\rig\run.ps1' (@'
param([string]$Suite, [string]$Tree, [string]$Label, [string]$Out)
$root = Split-Path -Parent (Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path))
$id = 'rig ' + $Suite
if ($Suite -eq 'no-such-suite') { exit 1 }
[IO.File]::AppendAllText((Join-Path $root 'runs.txt'), ($id + "`r`n"))
$n = @([IO.File]::ReadAllLines((Join-Path $root 'runs.txt')) | Where-Object { $_ -ceq $id }).Count
$mode = 'pass'
foreach ($ln in [IO.File]::ReadAllLines((Join-Path $root 'plan.txt'))) { if ($ln.StartsWith($id + '=')) { $mode = $ln.Substring($id.Length + 1) } }
if ($mode -eq 'nolog' -and $n -eq 1) { Write-Output ('FAIL  ' + $id + ' run 1 with no log'); exit 2 }
if ($mode -eq 'early' -and $n -eq 2) { Write-Output ('FAIL  ' + $id + ' run 2 ended early'); exit 2 }
if ($mode -eq 'late') { [IO.File]::WriteAllText($Out, "`n@LATE@`n"); exit 2 }
if ($mode -eq 'always' -or (($mode -eq 'once' -or $mode -eq 'early') -and $n -eq 1)) { [IO.File]::WriteAllText($Out, ('FAIL  ' + $id + ' run ' + $n + "`n" + $Label + ": 0 / 1 passed, 1 failed`nRIG-DONE`n")); exit 1 }
[IO.File]::WriteAllText($Out, ($Label + ": 1 / 1 passed, 0 failed`nRIG-DONE`n")); exit 0
'@.Replace('@LATE@', $lateLine))
  Copy-Item -LiteralPath $Checks -Destination (Join-Path $script:tree 'tools\checks.ps1')
  # A copy with one number changed, so that running out of time takes 10 seconds and not 300.
  $limit = '$CscriptTimeoutSec = 300'
  if (([regex]::Matches($text, [regex]::Escape($limit))).Count -ne 1) { throw 'the harness time limit was not found once in the script' }
  Put 'tools\checks-short.ps1' $text.Replace($limit, '$CscriptTimeoutSec = 10')

  $a = $harness[0][0]; $b = $harness[1][0]; $c = $harness[2][0]; $d = $harness[3][0]
  $ha = 'harness ' + $a; $hb = 'harness ' + $b; $hc = 'harness ' + $c; $hd = 'harness ' + $d
  $none = 'AGAIN ALONE: none'

  $cases = @(
    @('a harness and a suite that fail once', {
      $r = Go @(($ha + '=once'), 'rig s1=once') @('-Only', ($a + ',' + $b + ',s1,s2'))
      Want 'exit 0' ($r.code -eq 0)
      Want ('the second runs after every other check, in order; ran: ' + ($r.runs -join ', ')) (($r.runs -join '|') -ceq (@($ha, $hb, 'rig s1', 'rig s2', $ha, 'rig s1') -join '|'))
      $k = Alone-Block $r
      Want ('the AGAIN ALONE line: ' + $k.line) ($k.line -ceq ('AGAIN ALONE: ' + $ha + '; rig s1'))
      Want ('the last line straight after it: ' + $k.last) ($k.last -ceq ('CHECKS (only ' + $a + ', ' + $b + ', s1, s2; not the full run): 5 of 5 passed, 0 failed'))
      $u = $k.under -join "`n"
      Want ('the first failing lines under it: ' + $u) ($u.Contains('FAIL  ' + $ha + ' run 1') -and $u.Contains('got 1') -and $u.Contains('FAIL  rig s1 run 1') -and -not $u.Contains('run 2'))
      foreach ($id in @($ha, 'rig s1')) {
        $sum = @(Line-Seconds $r $id 'failed first, passed alone'); $every = @(Line-Seconds $r $id '.*')
        Want ($id + ': one record line') ($sum.Count -eq 1 -and $every.Count -eq 3)
        if ($sum.Count -eq 1 -and $every.Count -eq 3) { Want ($id + ': the seconds added: ' + ($every -join ', ')) ([Math]::Abs($every[0] + $every[1] - $sum[0]) -le 0.16 -and $sum[0] -gt $every[0] -and $sum[0] -gt $every[1]) }
      }
    }),
    @('a harness that always fails', {
      $r = Go @(($ha + '=always')) @('-Only', ($a + ',' + $b))
      Want 'exit 1' ($r.code -eq 1)
      Want 'run twice' ((Count-Of $r.runs $ha) -eq 2)
      $k = Alone-Block $r
      Want 'not on the AGAIN ALONE line' ($k.line -ceq $none)
      Want ('one record, failed: ' + $k.last) ($k.last -clike '*: 2 of 3 passed, 1 failed')
      Want 'its record line' (@(Line-Seconds $r $ha 'failed twice').Count -eq 1)
      $t = $r.out -join "`n"; $from = $t.LastIndexOf('----- output of ' + $ha)
      $t = $t.Substring([Math]::Max(0, $from)); $p1 = $t.IndexOf('FAIL  ' + $ha + ' run 1'); $p2 = $t.IndexOf('FAIL  ' + $ha + ' run 2')
      Want 'its record holds both runs, the first one first' ($from -ge 0 -and $p1 -gt 0 -and $p2 -gt $p1)
    }),
    @('a suite whose second run ends before it touches the log', {
      $r = Go @('rig s1=early') @('-Only', 's1')
      Want 'exit 1' ($r.code -eq 1)
      $t = $r.out -join "`n"; $cut = $t.LastIndexOf('FAIL  the second run, alone:')
      Want 'the second run''s own lines, and none of the first' ($cut -gt 0 -and $t.Substring($cut).Contains('run 2 ended early') -and -not $t.Substring($cut).Contains('run 1'))
    }),
    @('a suite whose first run made no log', {
      $r = Go @('rig s1=nolog') @('-Only', 's1')
      Want 'exit 0' ($r.code -eq 0)
      $k = Alone-Block $r
      Want ('named, with its lines: ' + $k.line) ($k.line -ceq 'AGAIN ALONE: rig s1' -and ($k.under -join "`n").Contains('run 1 with no log'))
    }),
    @('a harness out of time', {
      $r = Go @(($ha + '=sleep')) @('-Only', $a) @{} 'checks-short.ps1'
      Want 'exit 1' ($r.code -eq 1)
      Want 'timed out' (@(Line-Seconds $r $ha 'timed out').Count -eq 1)
      Want ('run once; ran: ' + ($r.runs -join ', ')) ((Count-Of $r.runs $ha) -eq 1)
      Want 'none again' ((Alone-Block $r).line -ceq $none)
    }),
    @('a suite out of the rig''s own time', {
      $r = Go @('rig s1=late') @('-Only', 's1')
      Want 'exit 1' ($r.code -eq 1)
      Want 'run once' ((Count-Of $r.runs 'rig s1') -eq 1)
      Want 'none again' ((Alone-Block $r).line -ceq $none)
    }),
    @('a parse check that fails', {
      $r = Go @('parse sw.js=once') @('-Only', 'parse')
      Want 'exit 1' ($r.code -eq 1)
      Want 'run once' ((Count-Of $r.runs 'parse sw.js') -eq 1)
      Want 'none again' ((Alone-Block $r).line -ceq $none)
    }),
    @('self checks that fail', {
      # In this tree three self checks fail: the stand-ins for the two test scripts, and the parse check, which passes a broken file.
      $r = Go @() @('-Only', 'self')
      Want 'exit 1' ($r.code -eq 1)
      $k = Alone-Block $r
      Want ('three failed, no more: ' + $k.last) ($k.last -clike '*, 3 failed')
      Want ('each run once; ran: ' + ($r.runs -join ', ')) ($r.runs.Count -eq 3 -and (Count-Of $r.runs 'self again') -eq 1 -and (Count-Of $r.runs 'self join') -eq 1)
      Want 'none again' ($k.line -ceq $none)
    }),
    @('three that fail once', {
      $r = Go @(($ha + '=once'), ($hb + '=once'), ($hc + '=once')) @('-Only', ($a + ',' + $b + ',' + $c))
      Want 'exit 0' ($r.code -eq 0)
      Want 'each run twice' ($r.runs.Count -eq 6)
      Want 'all three named' ((Alone-Block $r).line -ceq ('AGAIN ALONE: ' + $ha + '; ' + $hb + '; ' + $hc))
    }),
    @('four that fail', {
      $r = Go @(($ha + '=once'), ($hb + '=once'), ($hc + '=once'), ($hd + '=once')) @('-Only', ($a + ',' + $b + ',' + $c + ',' + $d))
      Want 'exit 1' ($r.code -eq 1)
      Want 'each run once' ($r.runs.Count -eq 4)
      $k = Alone-Block $r
      Want ('none again, four failed: ' + $k.last) ($k.line -ceq $none -and $k.last -clike '*: 1 of 5 passed, 4 failed')
    }),
    @('three that fail beside a parse check that fails', {
      $r = Go @(($ha + '=once'), ($hb + '=once'), ($hc + '=once'), 'parse sw.js=always') @('-Only', ($a + ',' + $b + ',' + $c + ',parse'))
      Want 'exit 1' ($r.code -eq 1)
      Want 'each run once' ($r.runs.Count -eq 4)
    }),
    @('prove red', {
      $r = Go @() @('-Only', $a) @{ PRAXIS_PROVE_RED = 'true' }
      Want 'exit 1 with everything passing' ($r.code -eq 1 -and $r.out -ccontains 'FAILED: prove-red')
      $r = Go @(($ha + '=once')) @('-Only', $a) @{ PRAXIS_PROVE_RED = 'true' }
      Want 'exit 1 beside one that passed alone' ($r.code -eq 1 -and $r.out -ccontains 'FAILED: prove-red' -and (Alone-Block $r).line -ceq ('AGAIN ALONE: ' + $ha))
    }),
    @('a part on GitHub', {
      # The self checks are made heavy, so that each gets a part of its own and the last part holds everything else.
      $list = (Go @() @('-List', '-Of', '1')).out
      $selfs = @($list | Where-Object { $_ -clike 'LIST 1 self *' } | ForEach-Object { $_.Substring(7) })
      Put 'tools\checks-seconds.txt' ((@($selfs | ForEach-Object { '90000 ' + $_ }) -join "`n") + "`n")
      $of = $selfs.Count + 1
      $list = (Go @() @('-List', '-Of', [string]$of)).out
      $mine = @($list | Where-Object { $_.StartsWith('LIST ' + $of + ' ') } | ForEach-Object { $_.Substring(('LIST ' + $of + ' ').Length) })
      Want ('a part with many checks and no self check: ' + ($mine -join ', ')) ($mine.Count -gt 5 -and ($mine -join '|') -cnotmatch 'self ')
      if ($script:bad.Count -gt 0) { return }
      $summary = Join-Path $script:tree 'summary.md'
      $on = @{ GITHUB_ACTIONS = 'true'; GITHUB_STEP_SUMMARY = $summary }
      foreach ($twice in @($false, $true)) {
        $say = 'passed alone: '; $plan = @(($ha + '=once'), ($hb + '=long')); if ($twice) { $say = 'failed twice: '; $plan = @(($ha + '=always')) }
        [IO.File]::WriteAllText($summary, '', $utf8)
        $r = Go $plan @('-Part', [string]$of, '-Of', [string]$of) $on
        $part = @($r.out | Where-Object { $_ -clike '::notice title=Praxis part::*' }); $secs = @($r.out | Where-Object { $_ -clike '::notice title=Praxis seconds::*' })
        $warn = @($r.out | Where-Object { $_ -clike '::warning *' }); $err = @($r.out | Where-Object { $_ -clike '::error *' })
        Want ($say + 'one part note and one seconds note') ($part.Count -eq 1 -and $secs.Count -eq 1)
        if ($part.Count -ne 1 -or $secs.Count -ne 1) { return }
        $line = $part[0].Substring('::notice title=Praxis part::'.Length)
        Want ($say + 'the part line reads as tools/checks-join.ps1 reads it: ' + $line) ($line -cmatch $partPattern)
        $ids = @($secs[0].Substring('::notice title=Praxis seconds::'.Length) -split $split | ForEach-Object { if ($_ -cmatch $itemPattern) { $Matches[1] } else { '?? ' + $_ } })
        Want ($say + 'the seconds note names the part''s checks: ' + ($ids -join ', ')) (($ids -join '|') -ceq ($mine -join '|'))
        $k = Alone-Block $r
        $table = [IO.File]::ReadAllText($summary)
        if (-not $twice) {
          Want ($say + 'exit 0') ($r.code -eq 0)
          Want ($say + 'the PART line straight after the AGAIN ALONE lines') ($k.last -ceq $line -and $k.line -ceq ('AGAIN ALONE: ' + $ha + '; ' + $hb))
          Want ($say + 'two warning notes and no error note') ($warn.Count -eq 2 -and $err.Count -eq 0)
          if ($warn.Count -ne 2) { return }
          Want ($say + 'the note: ' + $warn[0]) ($warn[0] -ceq ('::warning title=Praxis again alone::' + $ha + ': failed first, passed alone%0AFAIL  ' + $ha + ' run 1%0A          got 1'))
          $long = @($warn[1] -split '%0A')
          Want ($say + 'a long first run is cut at 40 lines and says so: ' + $long.Count) ($long.Count -eq 42 -and $long[41] -ceq '... and 22 more failing line(s), left out (GitHub keeps notes short)')
          Want ($say + 'the summary row') ($table.Contains('| ' + $ha + ' | PASS (failed first, passed alone) |'))
        } else {
          Want ($say + 'exit 1') ($r.code -eq 1)
          Want ($say + 'no warning note, one error note') ($warn.Count -eq 0 -and $err.Count -eq 1 -and $k.line -ceq $none)
          if ($err.Count -ne 1) { return }
          Want ($say + 'the note holds both runs: ' + $err[0]) ($err[0] -cmatch ('^::error title=FAIL ' + [regex]::Escape($ha) + '::.*' + [regex]::Escape($ha) + ' run 1%0A.*got 1%0A.*' + [regex]::Escape($ha) + ' run 2%0A.*got 2$'))
          Want ($say + 'the summary row') ($table.Contains('| ' + $ha + ' | FAIL |') -and $table.Contains('failed twice'))
        }
      }
    })
  )

  $asWanted = 0; $ran = 0
  for ($at = 0; $at -lt $cases.Count; $at++) {
    if ($at % $Groups -ne $Group - 1) { continue }
    $case = $cases[$at]; $ran++
    $script:bad.Clear()
    . $case[1]
    if ($script:bad.Count -eq 0) { $asWanted++; Say ('  ok    ' + $case[0]) }
    else {
      foreach ($x in $script:bad) { Say ('  FAIL  ' + $case[0] + ': not so: ' + $x) }
      foreach ($ln in $script:lastOut) { Say ('          ' + $ln) }
    }
  }
  Say ('AGAIN-GROUP: ' + $asWanted + ' of ' + $ran + ', of ' + $cases.Count + ' in all')
  if ($asWanted -eq $ran) { exit 0 }
  exit 1
} catch {
  Say ('AGAIN-TEST could not finish: ' + $_.Exception.Message + ' (line ' + $_.InvocationInfo.ScriptLineNumber + ')')
  exit 2
}
