# P1 -- the Praxis checks. Runs every check the repo already has and reports each one.
#   powershell -NoProfile -ExecutionPolicy Bypass -File tools/checks.ps1
# With no arguments it runs EVERY check. It runs from any folder: the repo root is the parent of the folder this file is in,
# so a copy of the tree checks itself. Windows PowerShell 5.1, cscript and the installed Chrome; nothing is
# downloaded and nothing inside the repo is written (logs go to a new folder under %TEMP%).
# What runs, in order: the guard (one reduced-motion switch, in tools/rig/motion.js only), six self checks (the parse check must reject a broken file; the rig must not pass a suite
# that does not exist; a script that crashes must be caught although cscript exits 0; the parts below must hold every
# check exactly once; tools/checks-join.ps1 must refuse every bad set of parts; a suite or harness that fails must be
# run once more alone, and only then), the parse check on sw.js,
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
# stand in for the full run. From 31 Dec 2026 a build's QUICK SET (PROTOCOL.md 9) is a -Only run, and its line is the one
# pasted at the commit gate; the full run (no -Only) is GitHub's, at the push.
# A name that matches nothing stops the script (exit 2).
#
# ONE MORE RUN, ALONE (ruled 1 Jan 2027; PROTOCOL.md 9): a rig suite or harness that fails is run once more, by the same
# command, after every other check of this run has finished, and that run decides. It is one record either way: passed
# alone, it passes as "failed first, passed alone"; failed again, it fails as "failed twice". Each run prints its own PASS
# or FAIL line, and the record a last one. Not run again: the guard, a parse check, a self check; a check that ran out of
# its time (a suite also by tools/rig/run.ps1's own limit); any check at all when more than $AloneMost of this run failed.
# Before its last line every run prints "AGAIN ALONE: " and the checks that passed this way, each with the failing lines
# of its first run, or "AGAIN ALONE: none". On GitHub each is also a warning note, "Praxis again alone".
#
# PARTS (CHECK SPEED 1, 27 Dec 2026): GitHub runs the full set as four jobs side by side, one part each:
#   ... tools/checks.ps1 -Part 2 -Of 4        runs part 2 of 4, its checks one at a time
#   ... tools/checks.ps1 -List -Of 4          prints which check is in which part, and runs nothing
# Every check is in exactly one part. Which part follows from the files in the tree alone, so it is the same on every
# machine, and a new suite or harness needs no hand edit. tools/checks-seconds.txt (about how long each check takes) only
# evens the parts out: without it, or with a wrong line in it, every check is still in exactly one part. A part's last
# lines read "PART 2 OF 4: ..." and "PART-DONE", never "CHECKS:", so a part can never stand in for the full run;
# tools/checks-join.ps1 joins the four parts and prints the one CHECKS: line. A part first starts Chrome once, uncounted,
# so that no real suite is the machine's first start; it is not a check and changes no count. On GitHub a part writes two
# more notes: "Praxis part" (its PART line) and "Praxis seconds" (every check it ran and its seconds).
[CmdletBinding(PositionalBinding = $false)]
param([Parameter(Position = 0)][string]$Only = '', [string]$Part = '', [string]$Of = '', [switch]$List)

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
  @('kit-test',          'tools/kit-test'),
  @('preview-test',      'tools/preview-test')
)
$CscriptTimeoutSec = 300
$RigTimeoutSec = 1000
$JoinTestTimeoutSec = 600
$JoinCases = 53              # tools/checks-join-test.ps1 has at least this many cases; fewer is a failure
$AgainTestTimeoutSec = 300
$AgainCases = 13             # tools/checks-again-test.ps1 has at least this many cases; fewer is a failure
$AloneMost = 3               # more failed checks than this in one run: none is run again
$SecondsFile = 'tools\checks-seconds.txt'
$UnknownRigSeconds = 60     # a rig suite the seconds table does not name; any other check counts as 1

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
# PowerShell error. A command still running after $timeoutSec is ended, with its whole process tree. $dropEnv names
# environment variables this one child does not get.
function Run-Command([string]$exe, [string[]]$argList, [int]$timeoutSec, [string[]]$dropEnv = @()) {
  $psi = New-Object System.Diagnostics.ProcessStartInfo
  $psi.FileName = $exe
  $psi.Arguments = (($argList | ForEach-Object { Q $_ }) -join ' ')
  $psi.UseShellExecute = $false
  $psi.CreateNoWindow = $true
  $psi.RedirectStandardOutput = $true
  $psi.RedirectStandardError = $true
  $psi.WorkingDirectory = $script:root
  foreach ($name in $dropEnv) { if ($psi.EnvironmentVariables.ContainsKey($name)) { $psi.EnvironmentVariables.Remove($name) } }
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

function Record([string]$id, [bool]$pass, [int]$code, [double]$secs, [string]$detail, [string]$output, [bool]$late = $false) {
  $word = 'FAIL'; if ($pass) { $word = 'PASS' }
  $s = $secs.ToString('0.0', [Globalization.CultureInfo]::InvariantCulture)
  Say ($word + '  ' + $id + '  exit ' + $code + '  ' + $s + ' s  | ' + $detail)
  if (-not $pass) {
    Say ('----- output of ' + $id + ' -----')
    if ($output) { Say ($output.TrimEnd()) }
    Say '----- end -----'
  }
  $kept = ''; if (-not $pass) { $kept = $output }
  [void]$script:results.Add(@{ id = $id; pass = $pass; secs = $s; detail = $detail; out = $kept; code = $code; took = $secs; late = $late })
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
  if ($r.timedOut) { Record $id $false $r.code $r.secs 'timed out' $r.out $true; return }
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
  if ($r.timedOut) { Record $id $false $r.code $r.secs 'timed out' $shown $true; return }
  $detail = $fixedDetail
  if (-not $detail) {
    $m = [regex]::Matches($logText, '(?m)^.*: \d+ / \d+ passed, \d+ failed.*$')
    if ($m.Count -gt 0) { $detail = $m[$m.Count - 1].Value.Trim() } else { $detail = Last-Line $r.out }
  }
  # run.ps1 has a shorter limit of its own: a suite it ended ran out of time too.
  $late = ($r.code -eq 2 -and $logText -match '(?m)^RUNNER: no RIG-DONE within ')
  Record $id ($r.code -eq $wantCode) $r.code $r.secs $detail $shown $late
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

# ---- the plan and its parts ----
# The plan is the full list of checks, in the order they run. Everything below runs from it, so the list and the run
# cannot drift apart: at the end the checks that reported must be exactly the checks that were planned.
function Add-Check([string]$id, [string]$group, [string]$kind, [string]$arg) {
  [void]$script:plan.Add(@{ id = $id; group = $group; kind = $kind; arg = $arg })
}

function Table-Text {
  $path = Join-Path $script:root $SecondsFile
  if (Test-Path -LiteralPath $path -PathType Leaf) { return [IO.File]::ReadAllText($path) }
  return ''
}

# Which part each check is in: @{ id = part }. Longest check first (equal ones by name), each into the part with the least
# in it so far (equal ones: the lowest number). Whole numbers and ordinal sorting only, so every machine agrees. The
# table's text gives seconds and nothing else: the loop is over the PLAN, so no line in it can add, drop or double a check.
function Assign-Parts([int]$n, [string]$table) {
  $secs = New-Object System.Collections.Hashtable ([StringComparer]::Ordinal)
  foreach ($ln in ($table -split "`r?`n")) {
    if ($ln -match '^\s*([0-9]{1,5})\s+(\S.*)$') { $secs[$Matches[2].Trim()] = [Math]::Max(1, [int]$Matches[1]) }
  }
  $keys = New-Object System.Collections.ArrayList
  foreach ($c in $script:plan) {
    $s = 1; if ($c.kind -eq 'rig') { $s = $UnknownRigSeconds }
    if ($secs.ContainsKey($c.id)) { $s = $secs[$c.id] }
    [void]$keys.Add((99999 - $s).ToString('00000', [Globalization.CultureInfo]::InvariantCulture) + ' ' + $c.id)
  }
  $arr = [string[]]$keys.ToArray([string])
  [Array]::Sort($arr, [StringComparer]::Ordinal)
  $load = New-Object 'int[]' $n
  $map = New-Object System.Collections.Hashtable ([StringComparer]::Ordinal)
  foreach ($key in $arr) {
    $best = 0
    for ($i = 1; $i -lt $n; $i++) { if ($load[$i] -lt $load[$best]) { $best = $i } }
    $load[$best] += 99999 - [int]$key.Substring(0, 5)
    $map[$key.Substring(6)] = $best + 1
  }
  return $map
}

# The checks of part $k of $n, in plan order (unrolled: the caller collects them with @()).
function Part-Checks([int]$k, [int]$n, [string]$table) {
  $map = Assign-Parts $n $table
  foreach ($c in $script:plan) { if ($map[$c.id] -eq $k) { $c } }
}

# One value for "the same full set, cut the same way": the four parts and the joining job must all agree on it.
function Fingerprint([int]$n, [string]$table) {
  $map = Assign-Parts $n $table
  $sb = New-Object System.Text.StringBuilder
  foreach ($c in $script:plan) { [void]$sb.Append([string]$map[$c.id] + ' ' + $c.id + "`n") }
  [void]$sb.Append('of ' + $n + "`n")
  $h = [System.Security.Cryptography.SHA256]::Create().ComputeHash([Text.Encoding]::UTF8.GetBytes($sb.ToString()))
  return ([BitConverter]::ToString($h).Replace('-', '').ToLowerInvariant()).Substring(0, 16)
}

function Js-Count([string]$dir) {
  $full = Join-Path $script:root $dir
  if (-not (Test-Path -LiteralPath $full -PathType Container)) { return 0 }
  return @([IO.Directory]::GetFiles($full) | Where-Object { $_.EndsWith('.js', [StringComparison]::OrdinalIgnoreCase) }).Count
}

# The self check for the parts: for one to six parts, and for the seconds table as it is, gone, naming a check that does
# not exist, and with lines that cannot be read, the parts together hold every planned check exactly once, and one part
# is the full list in order. The plan itself is held against the files on disk, counted a second way.
function Check-PartsExact {
  $t0 = Get-Date
  $bad = New-Object System.Collections.ArrayList
  $size = $script:plan.Count
  $onDisk = (Js-Count 'tools\rig\scenarios') + (Js-Count 'js') + (Js-Count 'assets') + $Harnesses.Count
  if (Test-Path -LiteralPath (Join-Path $script:root 'sw.js') -PathType Leaf) { $onDisk++ }
  $planned = @($script:plan | Where-Object { @('rig', 'parse', 'harness') -contains $_.kind }).Count
  if ($planned -ne $onDisk) { [void]$bad.Add('the plan has ' + $planned + ' suites, scripts and harnesses; the tree has ' + $onDisk) }
  $real = Table-Text
  $tables = @(@('as it is', $real), @('gone', ''), @('naming a check that does not exist', ($real + "`n900 rig no-such-check`n")),
    @('with lines that cannot be read', ("%%% ???`n12`nrig b2`n-5 rig b2`n999999 rig b3`n" + $real + "`nabc rig y3`n")))
  foreach ($tb in $tables) {
    for ($n = 1; $n -le 6; $n++) {
      $where = 'with the seconds table ' + $tb[0] + ', ' + $n + ' part(s): '
      $seen = New-Object System.Collections.Hashtable ([StringComparer]::Ordinal)
      for ($k = 1; $k -le $n; $k++) {
        $mine = @(Part-Checks $k $n $tb[1])
        if ($mine.Count -eq 0 -and $size -ge $n) { [void]$bad.Add($where + 'part ' + $k + ' is empty') }
        foreach ($c in $mine) {
          if ($seen.ContainsKey($c.id)) { [void]$bad.Add($where + '"' + $c.id + '" is in part ' + $seen[$c.id] + ' and part ' + $k) }
          $seen[$c.id] = $k
        }
        if ($n -eq 1) {
          $a = (@($mine | ForEach-Object { $_.id }) -join "`n"); $b = (@($script:plan | ForEach-Object { $_.id }) -join "`n")
          if ($a -cne $b) { [void]$bad.Add($where + 'one part is not the full list in order') }
        }
      }
      foreach ($c in $script:plan) { if (-not $seen.ContainsKey($c.id)) { [void]$bad.Add($where + '"' + $c.id + '" is in no part') } }
      if ($seen.Count -ne $size) { [void]$bad.Add($where + $seen.Count + ' checks in the parts, ' + $size + ' in the full set') }
    }
  }
  $secs = ((Get-Date) - $t0).TotalSeconds
  $lines = (@($bad.ToArray() | ForEach-Object { 'FAIL  ' + $_ }) -join "`n")
  if ($bad.Count -eq 0) { Record 'self parts-exact' $true 0 $secs ($size.ToString() + ' checks, each in exactly one part, for 1 to 6 parts and 4 seconds tables') '' }
  else { Record 'self parts-exact' $false 1 $secs $bad[0] $lines }
}

# The self check for the joining script: one good set of parts passes, every bad one is refused for its own reason. The
# child does not get GitHub's own marks, because the joining script takes saved replies only away from GitHub.
function Check-JoinRefuses {
  $r = Run-Command 'powershell.exe' @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', (Join-Path $script:root 'tools\checks-join-test.ps1')) $JoinTestTimeoutSec @('GITHUB_ACTIONS', 'GITHUB_STEP_SUMMARY', 'GH_TOKEN')
  if ($r.timedOut) { Record 'self join-refuses' $false $r.code $r.secs 'timed out' $r.out; return }
  $last = Last-Line $r.out
  $whole = $last -match '^JOIN-TEST: ([0-9]+) of ([0-9]+) cases as wanted$' -and $Matches[1] -eq $Matches[2] -and [int]$Matches[1] -ge $JoinCases
  Record 'self join-refuses' ($r.code -eq 0 -and $whole) $r.code $r.secs $last $r.out
}

# The self check for the one more run, alone: made-up checks in a made-up tree, run by a copy of this script.
function Check-AgainAlone([string]$dir) {
  $r = Run-Command 'powershell.exe' @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', (Join-Path $script:root 'tools\checks-again-test.ps1'), '-Dir', $dir) $AgainTestTimeoutSec @('GITHUB_ACTIONS', 'GITHUB_STEP_SUMMARY', 'PRAXIS_PROVE_RED')
  if ($r.timedOut) { Record 'self again-alone' $false $r.code $r.secs 'timed out' $r.out; return }
  $last = Last-Line $r.out
  $whole = $last -match '^AGAIN-TEST: ([0-9]+) of ([0-9]+) cases as wanted$' -and $Matches[1] -eq $Matches[2] -and [int]$Matches[1] -ge $AgainCases
  Record 'self again-alone' ($r.code -eq 0 -and $whole) $r.code $r.secs $last $r.out
}

function Gh-Escape([string]$s) { return $s.Replace('%', '%25').Replace("`r", ' ').Replace("`n", ' ') }

function Stop-Now([string]$why) { Say ($script:word + ' could not finish: ' + $why); exit 2 }

$script:word = 'CHECKS:'
if ($List) { $script:word = 'LIST' }
if ($PSBoundParameters.ContainsKey('Part')) { $script:word = 'PART' }
try {
  $script:root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
  Set-Location -LiteralPath $script:root
  [Environment]::CurrentDirectory = $script:root

  # -Part k -Of n, or -List -Of n: whole numbers, 1 to n, and never together with -Only or each other.
  $isPart = $PSBoundParameters.ContainsKey('Part')
  $partK = 0; $partN = 0
  if ($isPart -or $List -or $PSBoundParameters.ContainsKey('Of')) {
    if (-not $isPart -and -not $List) { Stop-Now '-Of needs -Part or -List' }
    if ($isPart -and $List) { Stop-Now '-Part and -List do not go together' }
    if ($Only) { Stop-Now '-Only does not go with -Part or -List' }
    if ($Of -notmatch '^[1-9][0-9]?$') { Stop-Now ('-Of must be a whole number from 1 to 99; got "' + $Of + '"') }
    $partN = [int]$Of
    if ($isPart) {
      if ($Part -notmatch '^[1-9][0-9]?$' -or [int]$Part -gt $partN) { Stop-Now ('-Part must be a whole number from 1 to ' + $partN + '; got "' + $Part + '"') }
      $partK = [int]$Part
    }
  }

  # The plan: the full list, in the order it runs.
  $suites = Sorted-Names (Join-Path $script:root 'tools\rig\scenarios') '.js'
  $script:plan = New-Object System.Collections.ArrayList
  Add-Check 'guard one-motion-switch' 'guard' 'guard' ''
  Add-Check 'self parse-rejects-broken' 'self' 'self-parse' ''
  Add-Check 'self rig-missing-suite' 'self' 'self-rig' ''
  Add-Check 'self harness-crash-fails' 'self' 'self-crash' ''
  Add-Check 'self parts-exact' 'self' 'self-parts' ''
  Add-Check 'self join-refuses' 'self' 'self-join' ''
  Add-Check 'self again-alone' 'self' 'self-again' ''
  $targets = New-Object System.Collections.ArrayList
  if (Test-Path -LiteralPath (Join-Path $script:root 'sw.js') -PathType Leaf) { [void]$targets.Add('sw.js') }
  foreach ($n in (Sorted-Names (Join-Path $script:root 'js') '.js')) { [void]$targets.Add('js/' + $n) }
  foreach ($n in (Sorted-Names (Join-Path $script:root 'assets') '.js')) { [void]$targets.Add('assets/' + $n) }
  if ($targets.Count -eq 0) { Add-Check 'parse none found' 'parse' 'none' 'no served script was found' }
  foreach ($t in $targets) { Add-Check ('parse ' + $t) 'parse' 'parse' $t }
  foreach ($h in $Harnesses) { Add-Check ('harness ' + $h[0]) $h[0] 'harness' $h[1] }
  if ($suites.Count -eq 0) { Add-Check 'rig none found' 'rig none found' 'none' 'no suite was found in tools/rig/scenarios' }
  foreach ($n in $suites) { $suite = $n.Substring(0, $n.Length - 3); Add-Check ('rig ' + $suite) $suite 'rig' $suite }
  $ids = New-Object System.Collections.Hashtable ([StringComparer]::Ordinal)
  foreach ($c in $script:plan) { if ($ids.ContainsKey($c.id)) { Stop-Now ('two checks are named "' + $c.id + '"') }; $ids[$c.id] = 1 }

  $print = ''
  if ($partN -gt 0) { $print = Fingerprint $partN (Table-Text) }
  if ($List) {
    $map = Assign-Parts $partN (Table-Text)
    foreach ($c in $script:plan) { Say ('LIST ' + $map[$c.id] + ' ' + $c.id) }
    Say ('LIST-DONE of ' + $partN + ', full set ' + $script:plan.Count + ', fingerprint ' + $print)
    exit 0
  }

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

  # What this run runs: all of the plan, or the names asked for (and the guard, which takes no time), or one part.
  $todo = @($script:plan | Where-Object { $_.kind -eq 'guard' -or $_.id -eq 'rig none found' -or (Want $_.group) })
  if ($isPart) {
    $todo = @(Part-Checks $partK $partN (Table-Text))
    if ($todo.Count -eq 0) { Stop-Now ('part ' + $partK + ' of ' + $partN + ' has no check in it') }
    Say ('INFO part ' + $partK + ' of ' + $partN + ': ' + $todo.Count + ' of ' + $script:plan.Count + ' checks, fingerprint ' + $print + ': NOT the full run')
    # One uncounted Chrome start. Not a check: nothing is recorded and no count changes, whatever happens to it.
    $warm = 'did not start'
    try {
      $w = Run-Command 'powershell.exe' @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', (Join-Path $script:root 'tools\rig\run.ps1'), '-Suite', 'no-such-suite',
        '-Tree', $script:root, '-Label', 'first-start', '-Out', (Join-Path $logDir 'first-start.txt')) 120
      $ws = $w.secs.ToString('0.0', [Globalization.CultureInfo]::InvariantCulture)
      if ($w.code -eq 1 -and -not $w.timedOut) { $warm = 'worked, ' + $ws + ' s' } else { $warm = 'FAILED (exit ' + $w.code + ', ' + $ws + ' s)' }
    } catch { $warm = 'FAILED (' + $_.Exception.Message + ')' }
    Say ('INFO first Chrome start, not a check: ' + $warm + '; the checks below decide')
  }

  # One at a time, in the plan's order.
  function Run-Check($c) {
    switch ($c.kind) {
      'guard' { Check-OneMotionSwitch }
      # Self checks: each must see its check FAIL.
      'self-parse' {
        $broken = Join-Path $logDir 'broken.js'
        [IO.File]::WriteAllText($broken, 'var x = ;;; function {{{', (New-Object System.Text.UTF8Encoding($false)))
        Check-Cscript $c.id @('tools/parse-check', $broken) 1 'wanted exit 1'
      }
      'self-rig' { Check-Rig $c.id 'no-such-suite' 'none' (Join-Path $logDir 'rig-none.txt') 1 'wanted exit 1' }
      # a harness that dies part-way must be seen as dead: cscript exits 0 here, and the crash line must still be caught
      'self-crash' {
        $crashJs = Join-Path $logDir 'crash.js'
        [IO.File]::WriteAllText($crashJs, "WScript.Echo('before');`nvar a = null;`na.b();`nWScript.Echo('after');`n", (New-Object System.Text.UTF8Encoding($false)))
        $rc = Run-Command 'cscript.exe' @('//nologo', '//E:jscript', $crashJs) $CscriptTimeoutSec
        $seen = Cscript-Crash $rc.out
        Record $c.id ([bool]$seen) $rc.code $rc.secs ('cscript exit ' + $rc.code + ', crash seen: ' + ([bool]$seen)) $rc.out
      }
      'self-parts' { Check-PartsExact }
      'self-join' { Check-JoinRefuses }
      'self-again' { Check-AgainAlone (Join-Path $logDir 'again-alone') }
      # The parse check on a served script; a cscript harness; a rig suite.
      'parse' { Check-Cscript $c.id @('tools/parse-check', $c.arg) 0 '' }
      'harness' { Check-Cscript $c.id @($c.arg) 0 '' }
      'rig' { Check-Rig $c.id $c.arg $c.arg (Join-Path $logDir ('rig-' + $c.arg + '.txt')) 0 '' }
      'none' { Record $c.id $false 1 0 $c.arg '' }
      default { Stop-Now ('no way to run "' + $c.id + '"') }
    }
  }
  foreach ($c in $todo) { Run-Check $c }

  # One more run, alone (ruled 1 Jan 2027; the rule is at the top). The second run goes through Run-Check too, and its
  # record takes the place of the first.
  $down = @($script:results.ToArray() | Where-Object { -not $_.pass })
  if ($down.Count -gt $AloneMost) { Say ('INFO ' + $down.Count + ' checks failed, more than ' + $AloneMost + ': none is run again') }
  else {
    for ($i = 0; $i -lt $todo.Count; $i++) {
      $c = $todo[$i]
      if ($i -ge $script:results.Count -or $script:results[$i].id -cne $c.id) { break }   # the test below says so
      $one = $script:results[$i]
      if ($one.pass -or $one.late -or @('rig', 'harness') -notcontains $c.kind) { continue }
      Say ('INFO ' + $c.id + ' failed; once more, alone')
      if ($c.kind -eq 'rig') {
        # The same command writes the same log, and may end before it empties it: the first run's log is moved away.
        $log = Join-Path $logDir ('rig-' + $c.arg + '.txt')
        if (Test-Path -LiteralPath $log -PathType Leaf) { Move-Item -LiteralPath $log -Destination (Join-Path $logDir ('rig-' + $c.arg + '-first.txt')) }
      }
      $kept = $script:results
      $script:results = New-Object System.Collections.ArrayList
      Run-Check $c
      $made = $script:results
      $script:results = $kept
      if ($made.Count -ne 1 -or $made[0].id -cne $c.id) { Stop-Now ('the second run of "' + $c.id + '" made ' + $made.Count + ' records') }
      $two = $made[0]
      $firstLines = @(Fail-Lines $one.out)
      $both = New-Object System.Collections.ArrayList
      if (-not $two.pass) {
        # In the shape Fail-Lines keeps whole: a FAIL line, and lines set in by six.
        [void]$both.Add('FAIL  the first run:'); foreach ($ln in $firstLines) { [void]$both.Add('      ' + $ln) }
        [void]$both.Add('FAIL  the second run, alone:'); foreach ($ln in @(Fail-Lines $two.out)) { [void]$both.Add('      ' + $ln) }
      }
      $detail = 'failed twice'; if ($two.pass) { $detail = 'failed first, passed alone' }
      $script:results = New-Object System.Collections.ArrayList
      Record $c.id $two.pass $two.code ($one.took + $two.took) $detail ($both.ToArray() -join "`n")
      $made = $script:results
      $script:results = $kept
      $made[0].again = $two.pass
      $made[0].first = $firstLines
      $script:results[$i] = $made[0]
    }
  }
  # Every planned check reported once, in order, and nothing else did.
  $want = (@($todo | ForEach-Object { $_.id }) -join "`n"); $got = (@($script:results.ToArray() | ForEach-Object { $_.id }) -join "`n")
  if ($want -cne $got) { Stop-Now ('the checks that reported are not the checks that were planned (' + $script:results.Count + ' reported, ' + $todo.Count + ' planned)') }
  if ($env:PRAXIS_PROVE_RED -eq 'true') { Record 'prove-red' $false 1 0 'deliberate failure' 'PRAXIS_PROVE_RED is true: this check fails on purpose.' }

  # The summary.
  $total = $script:results.Count
  $failedIds = New-Object System.Collections.ArrayList
  foreach ($x in $script:results) { if (-not $x.pass) { [void]$failedIds.Add($x.id) } }
  $failed = $failedIds.Count
  $passed = $total - $failed
  $checksLine = 'CHECKS: ' + $passed + ' of ' + $total + ' passed, ' + $failed + ' failed'
  if ($onlyNames.Count -gt 0) { $checksLine = 'CHECKS (only ' + ($onlyNames.ToArray() -join ', ') + '; not the full run): ' + $passed + ' of ' + $total + ' passed, ' + $failed + ' failed' }
  if ($isPart) { $checksLine = 'PART ' + $partK + ' OF ' + $partN + ': ' + $passed + ' of ' + $total + ' passed, ' + $failed + ' failed (full set ' + $script:plan.Count + ', fingerprint ' + $print + '); NOT the full run' }
  $failedList = ($failedIds.ToArray() -join '; ')

  if ($script:ci) {
    # One error note per failed check, in the order they ran, its first failing lines first. GitHub keeps 10 error notes
    # a step (and 50 notes of every kind a job); the last of the 10 is the CHECKS line below, so 9 are for checks (a part
    # keeps the same 9, though its own line is a notice).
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
      if ($shown -eq $NoteChecks -and $failed -gt $NoteChecks) { [void]$body.Add('... and ' + ($failed - $NoteChecks) + ' more failed check(s) with no note of their own: see the ' + $(if ($isPart) { 'Praxis part' } else { 'CHECKS' }) + ' note') }
      Say ('::error title=' + (Gh-Prop ('FAIL ' + $x.id)) + '::' + (Gh-Data ($body.ToArray() -join "`n")))
    }
    # One warning note for each check that failed first and passed alone (never more than $AloneMost), held to the same limits.
    foreach ($x in $script:results) {
      if (-not $x.again) { continue }
      $text = $x.id + ': failed first, passed alone'
      $n = 0; $out = 0
      foreach ($ln in @($x.first)) {
        $ln = Scrub $ln
        if ($n -ge $NoteLines -or ($text.Length + $ln.Length + 1) -gt $NoteChars) { $out++; continue }
        $text += "`n" + $ln; $n++
      }
      if ($out -gt 0) { $text += "`n... and " + $out + ' more failing line(s), left out (GitHub keeps notes short)' }
      Say ('::warning title=Praxis again alone::' + (Gh-Data $text))
    }
    if ($isPart) {
      # A notice in both cases, so a part that fails many checks does not lose it to the 10-error limit. The joining
      # script (tools/checks-join.ps1) reads these two notes.
      $partNote = $checksLine; if ($failed -gt 0) { $partNote += ' -- failed: ' + $failedList }
      Say ('::notice title=Praxis part::' + (Gh-Escape $partNote))
      Say ('::notice title=Praxis seconds::' + (Gh-Escape (@($script:results.ToArray() | ForEach-Object { $_.id + '=' + $_.secs }) -join '; ')))
    }
    elseif ($failed -eq 0) { Say ('::notice title=Praxis checks::' + (Gh-Escape $checksLine)) }
    else { Say ('::error title=Praxis checks::' + (Gh-Escape ($checksLine + ' -- failed: ' + $failedList))) }
    Say ('::notice title=Praxis checks info::' + (Gh-Escape ('commit ' + $sha + ', ' + $version + ', sw.js ' + $eol + ', powershell ' + $psv + ', chrome ' + $chrome)))
    if ($env:GITHUB_STEP_SUMMARY) {
      $md = New-Object System.Text.StringBuilder
      [void]$md.Append('## ' + $checksLine + "`n`n| check | result | seconds | detail |`n|---|---|---|---|`n")
      foreach ($x in $script:results) {
        $res = 'FAIL'; if ($x.pass) { $res = 'PASS' }
        if ($x.again) { $res = 'PASS (failed first, passed alone)' }
        [void]$md.Append('| ' + $x.id + ' | ' + $res + ' | ' + $x.secs + ' | ' + ($x.detail.Replace('|', '\|')) + " |`n")
      }
      [IO.File]::AppendAllText($env:GITHUB_STEP_SUMMARY, (Scrub $md.ToString()),(New-Object System.Text.UTF8Encoding($false)))
    }
  }

  $alone = @($script:results.ToArray() | Where-Object { $_.again })
  if ($alone.Count -eq 0) { Say 'AGAIN ALONE: none' }
  else {
    Say ('AGAIN ALONE: ' + (@($alone | ForEach-Object { $_.id }) -join '; '))
    foreach ($x in $alone) {
      Say ('  ' + $x.id + ', its first run:')
      foreach ($ln in @($x.first)) { Say ('      ' + $ln) }
    }
  }
  Say $checksLine
  if ($failed -gt 0) { Say ('FAILED: ' + $failedList) }
  if ($isPart) { Say 'PART-DONE' } else { Say 'CHECKS-DONE' }
  if ($failed -gt 0) { exit 1 }
  exit 0
} catch {
  Say ($script:word + ' could not finish: ' + $_.Exception.Message)
  exit 2
}
