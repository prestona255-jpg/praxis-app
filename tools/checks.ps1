# P1 -- the Praxis checks. Runs every check the repo already has and reports each one.
#   powershell -NoProfile -ExecutionPolicy Bypass -File tools/checks.ps1
# Takes no arguments, and runs from any folder: the repo root is the parent of the folder this file is in,
# so a copy of the tree checks itself. Windows PowerShell 5.1, cscript and the installed Chrome; nothing is
# downloaded and nothing inside the repo is written (logs go to a new folder under %TEMP%).
# What runs, in order: the guard (one reduced-motion switch, in tools/rig/motion.js only), three self checks (the parse check must reject a broken file; the rig must not pass a suite
# that does not exist; a script that crashes must be caught although cscript exits 0), the parse check on sw.js,
# js/*.js and assets/*.js, every cscript harness in $Harnesses below (a harness that crashes FAILS, whatever its
# exit code), and every rig suite in tools/rig/scenarios/ (picked up by itself). One PASS or FAIL line per check.
# Exit: 0 when every check passed; 1 when any check failed; 2 when this script itself could not finish.
# A NEW HARNESS is added as one line in $Harnesses, and nowhere else.
# With PRAXIS_PROVE_RED=true a last check fails on purpose (the workflow's "prove red" run).
# With GITHUB_ACTIONS=true it also prints annotations and writes the step summary. When checks fail, each failed check's
# own FAIL lines go up as an error note on the run (first failing lines first; GitHub keeps 10 error notes a step, so 9
# checks get one and the last note is the CHECKS line), and anyone can read them without signing in:
#   GET https://api.github.com/repos/<owner>/<repo>/check-runs/<job id>/annotations
#
# ONE-ROOM CHECKS (TOOLING, 1 Dec 2026): while working, run only what you touched:
#   powershell -NoProfile -ExecutionPolicy Bypass -File tools/checks.ps1 -Only b2,b3,r2-test
# -Only takes names, comma-separated: a rig suite (b2), a harness (r2-test), "parse" (every parse check), "self" (the
# self checks), "guard" (the guard alone). The guard check always runs. Its last line reads "CHECKS (only ...)", never "CHECKS:", so it can never
# stand in for the full run: the full run (no -Only) is run once, at the end of a build, and its CHECKS: line is the one
# pasted at the commit gate. A name that matches nothing stops the script (exit 2).
param([string]$Only = '')

$Harnesses = @(
  @('fx1c-sim',          'tools/fx1c-sim'),
  @('delete-test',       'tools/delete-test'),
  @('export-test',       'tools/export-test'),
  @('ceiling-core-test', 'tools/ceiling-core-test'),
  @('lens-data-test',    'tools/lens-data-test/run.js'),
  @('lens-eval-test',    'tools/lens-eval-test/run.js'),
  @('r1-test',           'tools/r1-test'),
  @('r3-test',           'tools/r3-test'),
  @('r2-test',           'tools/r2-test'),
  @('lc2-test',          'tools/lc2-test'),
  @('kit-test',          'tools/kit-test')
)
$CscriptTimeoutSec = 300
$RigTimeoutSec = 1000

$ErrorActionPreference = 'Stop'
$script:results = New-Object System.Collections.ArrayList
$script:ci = ($env:GITHUB_ACTIONS -eq 'true')

# Every printed line goes through Scrub, so no path under the user's profile is ever shown: a check's own output
# (a harness that names the file it could not load, say) reads %TEMP%\... or %USERPROFILE%\... instead.
function Scrub([string]$s) {
  if (-not $s) { return $s }
  foreach ($pair in @(@($env:TEMP, '%TEMP%'), @($env:USERPROFILE, '%USERPROFILE%'))) {
    $v = $pair[0]
    if ($v -and $v.Length -gt 3) {
      $s = [regex]::Replace($s, [regex]::Escape($v), $pair[1], 'IgnoreCase')
      $s = [regex]::Replace($s, [regex]::Escape($v.Replace('\', '/')), $pair[1], 'IgnoreCase')
    }
  }
  return $s
}

function Say([string]$s) { [Console]::Out.WriteLine((Scrub $s)); [Console]::Out.Flush() }

function Q([string]$s) { return '"' + $s + '"' }

function Last-Line([string]$text) {
  $last = ''
  foreach ($ln in ($text -split "`r?`n")) { if ($ln.Trim() -ne '') { $last = $ln.Trim() } }
  return $last
}

# Runs one command and returns @{ code; out; secs; timedOut }. The exit code is read from the process itself.
# Standard output and standard error are both captured through pipes, so nothing written to stderr can raise a
# PowerShell error. A command still running after $timeoutSec is ended, with its whole process tree.
function Run-Command([string]$exe, [string[]]$argList, [int]$timeoutSec) {
  $psi = New-Object System.Diagnostics.ProcessStartInfo
  $psi.FileName = $exe
  $psi.Arguments = (($argList | ForEach-Object { Q $_ }) -join ' ')
  $psi.UseShellExecute = $false
  $psi.CreateNoWindow = $true
  $psi.RedirectStandardOutput = $true
  $psi.RedirectStandardError = $true
  $psi.WorkingDirectory = $script:root
  $t0 = Get-Date
  $p = New-Object System.Diagnostics.Process
  $p.StartInfo = $psi
  [void]$p.Start()
  $outTask = $p.StandardOutput.ReadToEndAsync()
  $errTask = $p.StandardError.ReadToEndAsync()
  $timedOut = $false
  if (-not $p.WaitForExit($timeoutSec * 1000)) {
    $timedOut = $true
    try {
      $kpsi = New-Object System.Diagnostics.ProcessStartInfo
      $kpsi.FileName = 'taskkill.exe'
      $kpsi.Arguments = '/T /F /PID ' + $p.Id
      $kpsi.UseShellExecute = $false
      $kpsi.CreateNoWindow = $true
      $kpsi.RedirectStandardOutput = $true
      $kpsi.RedirectStandardError = $true
      $k = [System.Diagnostics.Process]::Start($kpsi)
      [void]$k.WaitForExit(30000)
    } catch {}
    try { if (-not $p.HasExited) { $p.Kill() } } catch {}
    [void]$p.WaitForExit(30000)
  } else {
    $p.WaitForExit()
  }
  $out = ''
  if ($outTask.Wait(30000)) { $out += $outTask.Result }
  if ($errTask.Wait(30000)) { $err = $errTask.Result; if ($err) { $out += $err } }
  $code = -1
  if ($p.HasExited -and -not $timedOut) { $code = $p.ExitCode }
  $secs = ((Get-Date) - $t0).TotalSeconds
  return @{ code = $code; out = $out; secs = $secs; timedOut = $timedOut }
}

function Record([string]$id, [bool]$pass, [int]$code, [double]$secs, [string]$detail, [string]$output) {
  $word = 'FAIL'; if ($pass) { $word = 'PASS' }
  $s = $secs.ToString('0.0', [Globalization.CultureInfo]::InvariantCulture)
  Say ($word + '  ' + $id + '  exit ' + $code + '  ' + $s + ' s  | ' + $detail)
  if (-not $pass) {
    Say ('----- output of ' + $id + ' -----')
    if ($output) { Say ($output.TrimEnd()) }
    Say '----- end -----'
  }
  $kept = ''; if (-not $pass) { $kept = $output }
  [void]$script:results.Add(@{ id = $id; pass = $pass; secs = $s; detail = $detail; out = $kept })
}

# The failing lines of a failed check's output, for its error note: every FAIL line with the got/want lines under it,
# every STOPPED line and the page-error lines under it, every crash line; when there is none of those, its last 12 lines.
function Fail-Lines([string]$out) {
  $keep = New-Object System.Collections.ArrayList
  $take = $false
  foreach ($ln in ($out -split "`r?`n")) {
    if ($ln -match '^\s*(FAIL\b|STOPPED\b)' -or $ln -match '(runtime|compilation) error' -or $ln -match '^RUNNER: no RIG-DONE') { [void]$keep.Add($ln.TrimEnd()); $take = $true; continue }
    if ($take -and $ln -match '^\s{6,}\S') { [void]$keep.Add($ln.TrimEnd()); continue }
    $take = $false
  }
  if ($keep.Count -eq 0) {
    $all = @($out -split "`r?`n" | Where-Object { $_.Trim() -ne '' })
    $from = [Math]::Max(0, $all.Count - 12)
    for ($i = $from; $i -lt $all.Count; $i++) { [void]$keep.Add($all[$i].TrimEnd()) }
  }
  return $keep.ToArray()   # unrolled: the caller collects the lines with @()
}

# A workflow-command value: %, CR and LF escaped (so a note keeps its lines); a property also escapes : and ,.
function Gh-Data([string]$s) { return $s.Replace('%', '%25').Replace("`r", '%0D').Replace("`n", '%0A') }
function Gh-Prop([string]$s) { return (Gh-Data $s).Replace(':', '%3A').Replace(',', '%2C') }

# The guard (TOOLING, 1 Dec 2026): the reduced-motion switch lives in tools/rig/motion.js and nowhere else. A copy is
# anything else under tools/rig/ that writes a media rule's text (.mediaText =) or replaces matchMedia (matchMedia =).
function Check-OneMotionSwitch {
  $t0 = Get-Date
  $rigDir = Join-Path $script:root 'tools\rig'
  $home1 = Join-Path $rigDir 'motion.js'
  $found = New-Object System.Collections.ArrayList
  if (-not (Test-Path -LiteralPath $home1 -PathType Leaf)) { [void]$found.Add('tools/rig/motion.js is missing') }
  else {
    $h = [IO.File]::ReadAllText($home1)
    if (-not ($h -match '\.mediaText\s*=[^=]' -and $h -match 'matchMedia\s*=[^=]')) { [void]$found.Add('tools/rig/motion.js no longer holds the switch') }
  }
  foreach ($f in (Get-ChildItem -LiteralPath $rigDir -Recurse -File | Where-Object { $_.Extension -eq '.js' -or $_.Extension -eq '.html' })) {
    if ($f.FullName -eq $home1) { continue }
    $n = 0
    foreach ($ln in [IO.File]::ReadAllLines($f.FullName)) {
      $n++
      if ($ln -match '\.mediaText\s*=[^=]' -or $ln -match 'matchMedia\s*=[^=]') {
        [void]$found.Add(($f.FullName.Substring($script:root.Length + 1).Replace('\', '/')) + ':' + $n)
      }
    }
  }
  $secs = ((Get-Date) - $t0).TotalSeconds
  if ($found.Count -eq 0) { Record 'guard one-motion-switch' $true 0 $secs 'the switch is in tools/rig/motion.js only' '' }
  else { Record 'guard one-motion-switch' $false 1 $secs ('a second copy: ' + ($found.ToArray() -join '; ')) ('FAIL  a second copy of the reduced-motion switch (keep it in tools/rig/motion.js only): ' + ($found.ToArray() -join '; ')) }
}

# cscript's own error line ("<file>(3, 1) JavaScript runtime error: ..."), or ''. cscript EXITS 0 after a runtime
# error, so a harness that died part-way used to score PASS on its exit code alone (R2-10: on 2026-11-26 tools/r1-test
# died after 33 of its checks and Checks still printed "PASS harness r1-test exit 0").
function Cscript-Crash([string]$out) {
  $m = [regex]::Match($out, '(?m)^.*\(\d+,\s*\d+\)\s+(Microsoft\s+)?(JavaScript|JScript)\s+(runtime|compilation)\s+error.*$')
  if ($m.Success) { return $m.Value.Trim() }
  return ''
}

# A cscript check. $wantCode is the exit code that means PASS; a script that crashed fails, whatever its exit code.
function Check-Cscript([string]$id, [string[]]$cscriptArgs, [int]$wantCode, [string]$fixedDetail) {
  $r = Run-Command 'cscript.exe' (@('//nologo', '//E:jscript') + $cscriptArgs) $CscriptTimeoutSec
  if ($r.timedOut) { Record $id $false $r.code $r.secs 'timed out' $r.out; return }
  $crash = Cscript-Crash $r.out
  if ($crash) { Record $id $false $r.code $r.secs ('crashed: ' + $crash) $r.out; return }
  $detail = $fixedDetail; if (-not $detail) { $detail = Last-Line $r.out }
  Record $id ($r.code -eq $wantCode) $r.code $r.secs $detail $r.out
}

# A rig run of one suite. $wantCode is the exit code that means PASS. Its detail is the last summary line of its log.
function Check-Rig([string]$id, [string]$suite, [string]$label, [string]$log, [int]$wantCode, [string]$fixedDetail) {
  $runPs1 = Join-Path $script:root 'tools\rig\run.ps1'
  $r = Run-Command 'powershell.exe' @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', $runPs1, '-Suite', $suite,
    '-Tree', $script:root, '-Label', $label, '-Out', $log) $RigTimeoutSec
  $logText = ''
  if (Test-Path -LiteralPath $log -PathType Leaf) { $logText = [IO.File]::ReadAllText($log) }
  $shown = $logText; if (-not $shown) { $shown = $r.out }
  if ($r.timedOut) { Record $id $false $r.code $r.secs 'timed out' $shown; return }
  $detail = $fixedDetail
  if (-not $detail) {
    $m = [regex]::Matches($logText, '(?m)^.*: \d+ / \d+ passed, \d+ failed.*$')
    if ($m.Count -gt 0) { $detail = $m[$m.Count - 1].Value.Trim() } else { $detail = Last-Line $r.out }
  }
  Record $id ($r.code -eq $wantCode) $r.code $r.secs $detail $shown
}

function Sorted-Names([string]$dir, [string]$ext) {
  $names = New-Object System.Collections.ArrayList
  if (Test-Path -LiteralPath $dir -PathType Container) {
    foreach ($f in (Get-ChildItem -LiteralPath $dir -File)) { if ($f.Extension -eq $ext) { [void]$names.Add($f.BaseName) } }
  }
  # Sorted on the name WITHOUT its extension, ordinal: fb-1a before fb-1a-extras on every machine.
  $arr = [string[]]$names.ToArray([string])
  [Array]::Sort($arr, [StringComparer]::Ordinal)
  for ($i = 0; $i -lt $arr.Length; $i++) { $arr[$i] = $arr[$i] + $ext }
  return ,$arr
}

function Gh-Escape([string]$s) { return $s.Replace('%', '%25').Replace("`r", ' ').Replace("`n", ' ') }

try {
  $script:root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
  Set-Location -LiteralPath $script:root
  [Environment]::CurrentDirectory = $script:root

  $logName = 'praxis-checks-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + ([guid]::NewGuid().ToString('N').Substring(0, 6))
  $logDir = Join-Path $env:TEMP $logName
  [void](New-Item -ItemType Directory -Path $logDir)

  # INFO lines (not checks)
  $sha = 'none'
  if ((Test-Path -LiteralPath (Join-Path $script:root '.git')) -and (Get-Command git.exe -ErrorAction SilentlyContinue)) {
    $g = Run-Command 'git.exe' @('rev-parse', '--short', 'HEAD') 60
    if ($g.code -eq 0 -and (Last-Line $g.out)) { $sha = Last-Line $g.out }
  }
  $version = 'unknown'; $eol = 'unknown'
  $swPath = Join-Path $script:root 'sw.js'
  if (Test-Path -LiteralPath $swPath -PathType Leaf) {
    $sw = [IO.File]::ReadAllText($swPath)
    $vm = [regex]::Match($sw, "CACHE_VERSION\s*=\s*'([^']+)'")
    if ($vm.Success) { $version = $vm.Groups[1].Value }
    if ($sw.Contains("`r`n")) { $eol = 'CRLF' } else { $eol = 'LF' }
  }
  $psv = $PSVersionTable.PSVersion.ToString()
  $chrome = 'not found'
  foreach ($cand in @((Join-Path $env:ProgramFiles 'Google\Chrome\Application\chrome.exe'), (Join-Path ${env:ProgramFiles(x86)} 'Google\Chrome\Application\chrome.exe'),
      (Join-Path $env:LOCALAPPDATA 'Google\Chrome\Application\chrome.exe'))) { if ($cand -and (Test-Path -LiteralPath $cand)) { $chrome = 'found'; break } }
  Say ('INFO commit ' + $sha)
  Say ('INFO version ' + $version)
  Say ('INFO line-endings sw.js ' + $eol)
  Say ('INFO powershell ' + $psv)
  Say ('INFO chrome ' + $chrome)
  Say ('INFO logs %TEMP%\' + $logName)

  # -Only: the names asked for, each checked against what exists before anything runs.
  $suites = Sorted-Names (Join-Path $script:root 'tools\rig\scenarios') '.js'
  $onlyNames = New-Object System.Collections.ArrayList
  foreach ($w in ($Only -split '[,\s]+')) { if ($w) { [void]$onlyNames.Add($w) } }
  if ($onlyNames.Count -gt 0) {
    $known = @('self', 'parse', 'guard')
    foreach ($h in $Harnesses) { $known += $h[0] }
    foreach ($n in $suites) { $known += $n.Substring(0, $n.Length - 3) }
    foreach ($w in $onlyNames) { if ($known -notcontains $w) { Say ('CHECKS: could not finish: -Only names "' + $w + '", which is no rig suite, harness, "parse", "self" or "guard"'); exit 2 } }
    Say ('INFO only ' + ($onlyNames.ToArray() -join ', ') + ' (and the guard): NOT the full run')
  }
  function Want([string]$name) { return ($onlyNames.Count -eq 0) -or ($onlyNames -contains $name) }

  # The guard: one reduced-motion switch, in tools/rig/motion.js. It takes no time, so it runs every time.
  Check-OneMotionSwitch

  # Self checks: each must see its check FAIL.
  if (Want 'self') {
    $broken = Join-Path $logDir 'broken.js'
    [IO.File]::WriteAllText($broken, 'var x = ;;; function {{{', (New-Object System.Text.UTF8Encoding($false)))
    Check-Cscript 'self parse-rejects-broken' @('tools/parse-check', $broken) 1 'wanted exit 1'
    Check-Rig 'self rig-missing-suite' 'no-such-suite' 'none' (Join-Path $logDir 'rig-none.txt') 1 'wanted exit 1'
    # a harness that dies part-way must be seen as dead: cscript exits 0 here, and the crash line must still be caught
    $crashJs = Join-Path $logDir 'crash.js'
    [IO.File]::WriteAllText($crashJs, "WScript.Echo('before');`nvar a = null;`na.b();`nWScript.Echo('after');`n", (New-Object System.Text.UTF8Encoding($false)))
    $rc = Run-Command 'cscript.exe' @('//nologo', '//E:jscript', $crashJs) $CscriptTimeoutSec
    $seen = Cscript-Crash $rc.out
    Record 'self harness-crash-fails' ([bool]$seen) $rc.code $rc.secs ('cscript exit ' + $rc.code + ', crash seen: ' + ([bool]$seen)) $rc.out
  }

  # The parse check on every served script.
  if (Want 'parse') {
    $targets = New-Object System.Collections.ArrayList
    if (Test-Path -LiteralPath $swPath -PathType Leaf) { [void]$targets.Add('sw.js') }
    foreach ($n in (Sorted-Names (Join-Path $script:root 'js') '.js')) { [void]$targets.Add('js/' + $n) }
    foreach ($n in (Sorted-Names (Join-Path $script:root 'assets') '.js')) { [void]$targets.Add('assets/' + $n) }
    if ($targets.Count -eq 0) { Record 'parse none found' $false 1 0 'no served script was found' '' }
    foreach ($t in $targets) { Check-Cscript ('parse ' + $t) @('tools/parse-check', $t) 0 '' }
  }

  # Every cscript harness.
  foreach ($h in $Harnesses) { if (Want $h[0]) { Check-Cscript ('harness ' + $h[0]) @($h[1]) 0 '' } }

  # Every rig suite, one at a time.
  if ($suites.Count -eq 0) { Record 'rig none found' $false 1 0 'no suite was found in tools/rig/scenarios' '' }
  foreach ($n in $suites) {
    $suite = $n.Substring(0, $n.Length - 3)
    if (Want $suite) { Check-Rig ('rig ' + $suite) $suite $suite (Join-Path $logDir ('rig-' + $suite + '.txt')) 0 '' }
  }

  if ($env:PRAXIS_PROVE_RED -eq 'true') { Record 'prove-red' $false 1 0 'deliberate failure' 'PRAXIS_PROVE_RED is true: this check fails on purpose.' }

  # The summary.
  $total = $script:results.Count
  $failedIds = New-Object System.Collections.ArrayList
  foreach ($x in $script:results) { if (-not $x.pass) { [void]$failedIds.Add($x.id) } }
  $failed = $failedIds.Count
  $passed = $total - $failed
  $checksLine = 'CHECKS: ' + $passed + ' of ' + $total + ' passed, ' + $failed + ' failed'
  if ($onlyNames.Count -gt 0) { $checksLine = 'CHECKS (only ' + ($onlyNames.ToArray() -join ', ') + '; not the full run): ' + $passed + ' of ' + $total + ' passed, ' + $failed + ' failed' }
  $failedList = ($failedIds.ToArray() -join '; ')

  if ($script:ci) {
    # One error note per failed check, in the order they ran, its first failing lines first. GitHub keeps 10 error notes
    # a step (and 50 notes of every kind a job); the last of the 10 is the CHECKS line below, so 9 are for checks.
    # Each note is held to 40 lines and 6,000 characters, and says how many of its lines were left out.
    $NoteChecks = 9; $NoteLines = 40; $NoteChars = 6000
    $shown = 0
    foreach ($x in $script:results) {
      if ($x.pass) { continue }
      if ($shown -ge $NoteChecks) { break }
      $shown++
      $lines = @(Fail-Lines (Scrub $x.out))
      $body = New-Object System.Collections.ArrayList
      $chars = 0; $left = 0
      foreach ($ln in $lines) {
        if ($body.Count -ge $NoteLines -or ($chars + $ln.Length + 1) -gt $NoteChars) { $left++; continue }
        [void]$body.Add($ln); $chars += $ln.Length + 1
      }
      if ($left -gt 0) { [void]$body.Add('... and ' + $left + ' more failing line(s), left out (GitHub keeps notes short)') }
      if ($shown -eq $NoteChecks -and $failed -gt $NoteChecks) { [void]$body.Add('... and ' + ($failed - $NoteChecks) + ' more failed check(s) with no note of their own: see the CHECKS note') }
      Say ('::error title=' + (Gh-Prop ('FAIL ' + $x.id)) + '::' + (Gh-Data ($body.ToArray() -join "`n")))
    }
    if ($failed -eq 0) { Say ('::notice title=Praxis checks::' + (Gh-Escape $checksLine)) }
    else { Say ('::error title=Praxis checks::' + (Gh-Escape ($checksLine + ' -- failed: ' + $failedList))) }
    Say ('::notice title=Praxis checks info::' + (Gh-Escape ('commit ' + $sha + ', ' + $version + ', sw.js ' + $eol + ', powershell ' + $psv + ', chrome ' + $chrome)))
    if ($env:GITHUB_STEP_SUMMARY) {
      $md = New-Object System.Text.StringBuilder
      [void]$md.Append('## ' + $checksLine + "`n`n| check | result | seconds | detail |`n|---|---|---|---|`n")
      foreach ($x in $script:results) {
        $res = 'FAIL'; if ($x.pass) { $res = 'PASS' }
        [void]$md.Append('| ' + $x.id + ' | ' + $res + ' | ' + $x.secs + ' | ' + ($x.detail.Replace('|', '\|')) + " |`n")
      }
      [IO.File]::AppendAllText($env:GITHUB_STEP_SUMMARY, (Scrub $md.ToString()),(New-Object System.Text.UTF8Encoding($false)))
    }
  }

  Say $checksLine
  if ($failed -gt 0) { Say ('FAILED: ' + $failedList) }
  Say 'CHECKS-DONE'
  if ($failed -gt 0) { exit 1 }
  exit 0
} catch {
  Say ('CHECKS: could not finish: ' + $_.Exception.Message)
  exit 2
}
