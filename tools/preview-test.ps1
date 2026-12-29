# PREVIEW-ADDRESS (28 Dec 2026) -- proves tools/preview.ps1 on a made-up repo. tools/checks.ps1 runs it as the check
# "harness preview-test" (tools/preview-test starts it); by hand:
#   powershell -NoProfile -ExecutionPolicy Bypass -File tools/preview-test.ps1 [-Tool <another copy of the script>]
# No network, and nothing real is pushed: it makes a small repo and a bare "origin" in a new folder under %TEMP%, and the
# real script runs on them in a process of its own. Each refusal must exit 1, leave origin's preview where it was, and
# name ITS OWN reason, so a refusal for some other cause does not count. After every run the test hashes the build's
# files, index file, branch and commit itself (it does not take the script's word), and main must not have moved.
# The cases are in five groups that need nothing from each other. Each group has its own repo and origin, and the five run
# side by side, because one after another they take three minutes.
# Exit: 0 every case as wanted; 1 one was not; 2 it could not finish.
param([string]$Tool = '', [int]$Group = 0)
$ErrorActionPreference = 'Stop'
$utf8 = New-Object System.Text.UTF8Encoding($false)
function Say([string]$s) { [Console]::Out.WriteLine($s); [Console]::Out.Flush() }
$script:total = 0; $script:bad = 0
function Check([string]$name, [bool]$ok, [string]$got = '') {
  $script:total++
  if ($ok) { Say ('  PASS  ' + $name) } else { $script:bad++; Say ('  FAIL  ' + $name); if ($got) { Say ('        got: ' + $got.Replace("`n", "`n        ")) } }
}

try {
  if (-not $Tool) { $Tool = Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) 'preview.ps1' }
  if ($Group -eq 0) {
    $runs = @()
    foreach ($k in 1..5) {
      $psi = New-Object System.Diagnostics.ProcessStartInfo
      $psi.FileName = 'powershell.exe'
      $psi.Arguments = '-NoProfile -ExecutionPolicy Bypass -File "' + $MyInvocation.MyCommand.Path + '" -Tool "' + $Tool + '" -Group ' + $k
      $psi.UseShellExecute = $false; $psi.CreateNoWindow = $true; $psi.RedirectStandardOutput = $true
      $p = [System.Diagnostics.Process]::Start($psi)
      $runs += @{ p = $p; out = $p.StandardOutput.ReadToEndAsync() }
    }
    $code = 0; $all = 0; $good = 0; $k = 0
    foreach ($r in $runs) {
      $k++; $r.p.WaitForExit(); $text = $r.out.Result.TrimEnd(); Say $text
      if ($text -match 'GROUP [1-5]: ([0-9]+) of ([0-9]+) as wanted$') { $good += [int]$Matches[1]; $all += [int]$Matches[2] } else { $code = 2; Say ('  FAIL  group ' + $k + ' did not finish') }
      if ($r.p.ExitCode -gt $code) { $code = $r.p.ExitCode }
    }
    if ($code -eq 2) { Say 'PREVIEW-TEST: could not finish'; exit 2 }
    Say ('PREVIEW-TEST: ' + $good + ' of ' + $all + ' as wanted, ' + ($all - $good) + ' not')
    exit $code
  }

  $base = Join-Path $env:TEMP ('praxis-preview-test-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
  $repo = Join-Path $base 'build'; $origin = Join-Path $base 'origin.git'; $diff = Join-Path $base 'x-staged-diff.txt'
  [void](New-Item -ItemType Directory -Path $repo)
  # Its own git settings, so no machine's settings and no real name are used. Inherited by the script under test.
  $cfg = Join-Path $base 'gitconfig'
  [IO.File]::WriteAllText($cfg, "[user]`n`tname = Preview Test`n`temail = preview-test@example.invalid`n[core]`n`tautocrlf = true`n[safe]`n`tdirectory = *`n", $utf8)
  $env:GIT_CONFIG_GLOBAL = $cfg; $env:GIT_CONFIG_NOSYSTEM = '1'
  foreach ($n in @('GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE')) { [Environment]::SetEnvironmentVariable($n, $null) }

  function G([string[]]$a) {
    $ErrorActionPreference = 'Continue'
    $out = & git.exe -C $repo @a 2>&1 | ForEach-Object { if ($_ -is [System.Management.Automation.ErrorRecord]) { $_.Exception.Message } else { "$_" } }
    $script:gitCode = $LASTEXITCODE
    return ($out -join "`n")
  }
  function Must([string[]]$a) { $o = G $a; if ($script:gitCode -ne 0) { throw ('git ' + ($a -join ' ') + ': ' + $o) }; return $o }
  function Put([string]$name, [string]$text) {
    $f = Join-Path $repo $name; $dir = Split-Path -Parent $f
    if (-not (Test-Path -LiteralPath $dir)) { [void](New-Item -ItemType Directory -Path $dir) }
    [IO.File]::WriteAllText($f, $text, $utf8)
  }
  function Stage([string]$name, [string]$text) { Put $name $text; [void](Must @('add', '-f', '--', $name)) }
  # The diff file as a build writes it: git's own bytes, sent straight to the file.
  function Write-Diff { & cmd.exe /d /c ('git -C "' + $repo + '" diff --cached > "' + $diff + '" 2>nul') }
  function Clean([string]$branch) { [void](Must @('checkout', '-q', '-f', $branch)); [void](Must @('clean', '-qfdx')) }
  function Sw([string]$v, [string]$rest = '') { return ("// sw`nvar CACHE_VERSION = '" + $v + "';`nvar X = 1;`n" + $rest) }
  function Hash([string]$f) { return (Get-FileHash -LiteralPath $f -Algorithm MD5).Hash }
  # A branch's commit, read from its own file ('' when it is not there); these repos never pack their refs.
  function Ref-File([string]$git, [string]$ref) { $f = Join-Path $git $ref; if (Test-Path -LiteralPath $f) { return [IO.File]::ReadAllText($f).Trim() }; return '' }
  function Snap {
    $h = [IO.File]::ReadAllText((Join-Path $repo '.git\HEAD')).Trim()
    $s = $h + ' ' + (Ref-File (Join-Path $repo '.git') $h.Substring(5)) + ' ' + (Hash (Join-Path $repo '.git\index'))
    # .git is left out by its name, not by its path: GitHub's %TEMP% is a short path (RUNNER~1), and listed names are long.
    foreach ($top in (Get-ChildItem -LiteralPath $repo -Force | Where-Object { $_.Name -ne '.git' })) {
      foreach ($f in (Get-ChildItem -LiteralPath $top.FullName -Recurse -File -Force | Sort-Object FullName)) { $s += "`n" + $f.FullName + ' ' + (Hash $f.FullName) }
    }
    return $s
  }
  function Tip([string]$b) { return (Ref-File $origin ('refs/heads/' + $b)) }
  # One run of the script. Every run, whatever it does, must leave the build as it was and main where it was.
  # $first runs in that process before the script does.
  function Run([string]$name, [string[]]$more = @(), [string]$first = '') {
    $snap = Snap; $was = Tip 'preview'
    $ErrorActionPreference = 'Continue'
    if ($first) { $out = @(& powershell.exe -NoProfile -ExecutionPolicy Bypass -Command ($first + '; & ''' + $Tool + ''' -Worktree ''' + $repo + ''' -Diff ''' + $diff + ''' ' + ($more -join ' ') + '; exit $LASTEXITCODE') 2>&1 | ForEach-Object { "$_" }) -join "`n" }
    else { $out = @(& powershell.exe -NoProfile -ExecutionPolicy Bypass -File $Tool -Worktree $repo -Diff $diff @more 2>&1 | ForEach-Object { "$_" }) -join "`n" }
    $code = $LASTEXITCODE
    $ErrorActionPreference = 'Stop'
    $same = ((Snap) -ceq $snap)
    Check ($name + ': the build''s files, index, branch and commit are unchanged, the script says so, and main has not moved') ($same -and $out.Contains('BUILD UNCHANGED: yes') -and (Tip 'main') -eq $mainSha) $out
    return @{ code = $code; out = $out; was = $was; now = (Tip 'preview') }
  }
  function Refused([string]$name, [string]$reason, [string[]]$more = @(), [string]$first = '') {
    $r = Run $name $more $first
    Check ($name + ': refused for its own reason, nothing pushed') ($r.code -eq 1 -and $r.out -cmatch $reason -and $r.out -cmatch 'PREVIEW: failed' -and $r.out -cnotmatch 'PREVIEW ADDRESS:' -and $r.now -eq $r.was) ('exit ' + $r.code + "`n" + $r.out)
  }
  # A dry run whose account line must be $want, and name $file when it is the test account.
  function Account([string]$name, [string]$want, [string]$file) {
    Write-Diff
    $r = Run $name @('-DryRun')
    $line = @($r.out.Split("`n") | Where-Object { $_ -match 'ACCOUNT: ' }) -join ''
    Check ($name + ': ' + $want) ($r.code -eq 0 -and $line.Contains('ACCOUNT: ' + $want) -and (-not $file -or $line.Contains($file)) -and $r.now -eq $r.was) ('exit ' + $r.code + "`n" + $r.out)
  }

  # ---- the made-up repo: a main, and two build branches cut from it ----
  [void](& git.exe init -q --bare $origin); if ($LASTEXITCODE -ne 0) { throw 'git init failed' }
  [void](Must @('init', '-q')); [void](Must @('symbolic-ref', 'HEAD', 'refs/heads/main')); [void](Must @('remote', 'add', 'origin', $origin))
  foreach ($n in @('index.html', 'js/app.js', 'js/old.js', 'assets/components.css', 'assets/marks.js', 'vendor/lib.js', 'netlify/functions/f.js', 'netlify.toml', 'firestore.rules', 'docs/a.md')) { Stage $n ($n + "`n") }
  Stage 'sw.js' (Sw 'praxis-v1.10'); Stage '.gitignore' "*.log`n/.private/*`n"
  [void](Must @('commit', '-q', '-m', 'main')); [void](Must @('push', '-q', 'origin', 'main'))
  $mainSha = Must @('rev-parse', 'HEAD')
  foreach ($b in @('build/one', 'build/two', 'build/three')) { [void](Must @('branch', $b)) }

  if ($Group -eq 1) {
  # ---- previews that must go up ----
  Clean 'build/one'; Stage 'assets/components.css' "a { }`n"; Stage 'sw.js' (Sw 'praxis-v1.11'); Write-Diff
  $md5 = (Hash $diff).ToLower(); $v = 'praxis-v1.11-' + $md5.Substring(0, 8); $tree = Must @('write-tree')
  $r = Run 'dry run' @('-DryRun')
  Check 'dry run: prints the block, says NOT pushed, and origin has no preview' ($r.code -eq 0 -and $r.out -cmatch 'PREVIEW ADDRESS: .*NOT pushed' -and $r.now -eq '') ('exit ' + $r.code + "`n" + $r.out)
  $r = Run 'first preview'; $first = $r.now
  Check 'first preview: pushed, and the block names its commit' ($r.code -eq 0 -and $first -and $r.out.Contains('(pushed ' + $first + ', not opened by Claude Code)')) ('exit ' + $r.code + "`n" + $r.out)
  if ($first) {
    Check 'first preview: it has no parent' ((Must @('log', '-1', '--format=%P', $first)).Trim() -eq '')
    Check 'first preview: it differs from the staged tree by the stamp and sw.js only' ((Must @('diff', '--name-only', $tree, $first)) -ceq "preview-stamp.html`nsw.js") (G @('diff', '--name-only', $tree, $first))
    Check 'first preview: sw.js differs by its version line only' ((Must @('show', ($first + ':sw.js'))) -ceq (Sw $v).TrimEnd()) (G @('show', ($first + ':sw.js')))
    $page = Must @('show', ($first + ':preview-stamp.html')); $miss = ''
    foreach ($w in @('build/one', $mainSha, $v, $md5, 'US Central', 'MAIN ACCOUNT ALLOWED', 'Deep reads are off on previews.')) { if (-not $page.Contains($w)) { $miss += ' [' + $w + ']' } }
    Check 'first preview: the stamp holds the branch, commit, version, md5, time, account and the deep-read line' ($miss -eq '') ('missing' + $miss)
    Check 'first preview: the stamp link and the version on the phone are in the block' ($r.out.Contains('preview-stamp.html?d=' + $md5) -and $r.out.Contains('VERSION ON THE PHONE: ' + $v + '   ACCOUNT: MAIN ACCOUNT ALLOWED'))
  }
  Stage 'js/app.js' "changed`n"; Write-Diff
  $r = Run 'second preview'; $second = $r.now
  Check 'second preview: its one parent is the last preview commit' ($r.code -eq 0 -and $second -ne $first -and (Must @('log', '-1', '--format=%P', $second)).Trim() -eq $first) ('exit ' + $r.code + "`n" + $r.out)
  Check 'second preview: a js/ file turns the account line to TEST ACCOUNT ONLY, on the stamp too' ($r.out.Contains('ACCOUNT: TEST ACCOUNT ONLY (decided by: js/app.js)') -and (Must @('show', ($second + ':preview-stamp.html'))).Contains('TEST ACCOUNT ONLY')) $r.out

  # ---- refusals: a stale file, and the wrong folder ----
  Stage 'docs/a.md' "more`n"
  Refused 'staged files moved on' 'the DIFF FILE is stale.*docs/a\.md'
  Put 'docs/a.md' "not staged`n"; & cmd.exe /d /c ('git -C "' + $repo + '" diff HEAD > "' + $diff + '" 2>nul')
  Refused 'edits not staged' 'the STAGED FILES are stale.*docs/a\.md'
  Clean 'main'; Stage 'docs/a.md' "x`n"; Write-Diff
  Refused 'a folder on main' 'must be on a build branch'
  }

  if ($Group -eq 2) {
  # ---- refusals: what is staged ----
  Clean 'build/one'; Write-Diff
  Refused 'nothing staged' 'nothing is staged'
  foreach ($s in @('.env.live', 'keys/site.pem', 'keys/site.key', 'my-service-account-1.json')) {
    Clean 'build/one'; Stage $s "x`n"; Write-Diff
    Refused ('added ' + $s) ('looks like a secret: ' + [regex]::Escape($s))
  }
  Clean 'build/one'; Stage 'notes.log' "x`n"; Write-Diff
  Refused 'an ignored file, added by force' 'one \.gitignore ignores: notes\.log'
  Clean 'build/one'; Stage 'preview-stamp.html' "x`n"; Write-Diff
  Refused 'a stamp page in the build' 'the build itself holds preview-stamp\.html'
  }

  if ($Group -eq 3) {
  # ---- refusals: the version line, another branch's preview, a push turned down ----
  Clean 'build/one'; Stage 'docs/a.md' "one`n"; Write-Diff
  $one = (Run 'a preview of build/one').now
  Check 'a preview of build/one: it went up' ($one -ne '')
  Clean 'build/one'; Stage 'sw.js' ((Sw 'praxis-v1.11') + "var CACHE_VERSION = 'praxis-v1.11';`n"); Write-Diff
  Refused 'the version line twice' 'exactly once; it matches 2 time'
  Clean 'build/one'; Stage 'sw.js' "var X = 1;`n"; Write-Diff
  Refused 'no version line' 'exactly once; it matches 0 time'
  Clean 'build/one'; Stage 'sw.js' (Sw 'praxis-v1.11' "CACHE_VERSION = 'x';`n"); Write-Diff
  Refused 'the version set again lower down' 'exactly once; it matches 1 time\(s\), and CACHE_VERSION is set 2'
  Clean 'build/two'; Stage 'docs/a.md' "two`n"; Write-Diff
  Refused 'another branch''s preview' 'the address now shows build/one, not build/two'
  $r = Run 'the same with -Replace' @('-Replace')
  Check 'the same with -Replace: pushed on top of the last preview' ($r.code -eq 0 -and $r.now -ne $one -and (Must @('log', '-1', '--format=%P', $r.now)).Trim() -eq $one) ('exit ' + $r.code + "`n" + $r.out)
  [IO.File]::WriteAllText((Join-Path $origin 'hooks\pre-receive'), "#!/bin/sh`nexit 1`n", $utf8)
  Refused 'origin turns the push down' 'the push did not land'
  Remove-Item -LiteralPath (Join-Path $origin 'hooks\pre-receive')

  }

  # ---- which account ----
  $names = @(); if ($Group -eq 4) { $names = @('vendor/lib.js', 'assets/marks.js', 'netlify.toml', 'netlify/functions/f.js', 'firestore.rules', 'index.html') }
  foreach ($n in $names) {
    Clean 'build/two'; Stage $n "changed`n"; Account ('a change to ' + $n) 'TEST ACCOUNT ONLY' $n
  }
  if ($Group -eq 5) {
  Clean 'build/two'; [void](Must @('mv', 'js/old.js', 'docs/old.js')); Account 'a file moved out of js/' 'TEST ACCOUNT ONLY' 'js/old.js'
  Clean 'build/two'; Stage 'sw.js' (Sw 'praxis-v1.11' "var Y = 2;`n"); Account 'sw.js beyond its version line' 'TEST ACCOUNT ONLY' 'sw.js (more than its version line)'
  Clean 'build/two'; Stage 'sw.js' (Sw 'praxis-v1.11'); Stage 'docs/js/x.md' "x`n"; Account 'the version line, and a docs folder called js' 'MAIN ACCOUNT ALLOWED' ''
  Clean 'build/three'; Stage 'js/app.js' "committed`n"; [void](Must @('commit', '-q', '-m', 'c')); Stage 'docs/a.md' "x`n"; Write-Diff
  $r = Run 'js/ already committed on the branch' @('-DryRun')
  Check 'js/ already committed on the branch, only docs staged: TEST ACCOUNT ONLY' ($r.code -eq 0 -and $r.out.Contains('ACCOUNT: TEST ACCOUNT ONLY (decided by: js/app.js)')) ('exit ' + $r.code + "`n" + $r.out)
  # main gains a js/ fix this branch does not have: the preview would run the old js/ on real data
  Clean 'main'; Stage 'js/app.js' "fixed on main`n"; [void](Must @('commit', '-q', '-m', 'm')); [void](Must @('push', '-q', 'origin', 'main')); $mainSha = Must @('rev-parse', 'HEAD')
  Clean 'build/two'; Stage 'docs/a.md' "x`n"; Account 'main has a js/ fix this build lacks' 'TEST ACCOUNT ONLY' 'js/app.js'

  # ---- the .gitignore gate, on a UTF-8 console and past an edit that is not staged ----
  Clean 'build/two'; Stage '.private/settings.json' "x`n"; Write-Diff
  $was = [Console]::InputEncoding
  Refused 'an ignored file that sorts first, on a UTF-8 console' 'one \.gitignore ignores: \.private/settings\.json' @('-DryRun') '[Console]::InputEncoding = [Text.Encoding]::UTF8'
  try { [Console]::InputEncoding = $was } catch {}
  Put '.gitignore' "*.log`n"
  Refused 'an ignored file, its rule taken out by an edit that is not staged' 'one \.gitignore ignores: \.private/settings\.json' @('-DryRun')
  }

  Say ('GROUP ' + $Group + ': ' + ($script:total - $script:bad) + ' of ' + $script:total + ' as wanted')
  $code = 0; if ($script:bad -gt 0) { $code = 1 }
} catch {
  Say ('  FAIL  could not finish: ' + $_.Exception.Message + ' (line ' + $_.InvocationInfo.ScriptLineNumber + ')')
  $code = 2
}
if ($base -and (Test-Path -LiteralPath $base)) { try { Remove-Item -LiteralPath $base -Recurse -Force } catch {} }
exit $code
