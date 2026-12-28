# CHECK SPEED 1 (27 Dec 2026) -- joins the four parts of a Checks run into the one answer.
#   powershell -NoProfile -ExecutionPolicy Bypass -File tools/checks-join.ps1
# GitHub's Checks run is four Windows jobs side by side, "part 1 of 4" to "part 4 of 4", each running its share of the
# checks (tools/checks.ps1 -Part k -Of 4), then a job named "checks" whose step "Run every check" is this script. It runs
# no check itself. It reads GitHub's own record of this run and passes ONLY when every check of the full set ran in some
# part and passed. tools/promote.ps1 and the workflow's already-green job read that job name and that step name as "every
# check ran and passed", and that stays true, because this script is success in no other case.
#
# It passes when ALL of this holds, and refuses otherwise, naming every reason it found:
#   - GitHub says the parts, taken together, succeeded (PART_RESULT, from the workflow);
#   - this is the run's first attempt: a run started again with the re-run button is refused, whatever its parts did;
#   - the record is whole, and its jobs named "part ..." are exactly part 1 to part 4 of 4, one of each, each of this run,
#     this commit and attempt 1, each completed with success, each with one step "Run this part's checks", a success;
#   - each part's public notes hold one "Praxis part" line for that part, with nothing failed and everything passed, and
#     one "Praxis seconds" line naming exactly the checks this job's own checkout puts in that part;
#   - the four agree, with each other and with this checkout, on the size and the fingerprint of the full set, and their
#     counts add up to it.
# A reply that cannot be read, a list GitHub counts longer than it shows, a part still shown as running, and steps or notes
# that are not there yet are read again every 15 s for up to 5 minutes. (A list with no row for one of the parts is refused
# at once: this job starts only after every part has ended.) Reading again never softens a no: a part once seen to have ended any way but success stays a
# refusal. When the time is up, what is still unread is a refusal too.
# It reads with the run's own token (GH_TOKEN) and nothing else. If it cannot read the record, it fails.
# Exit: 0 every check passed; 1 refused, or it could not finish. There is one "exit 0" in this file, at the end.
#
# -Saved <folder> reads saved replies instead of GitHub (tools/checks-join-test.ps1). It is refused on GitHub.
#   <folder>\1\jobs.json, <folder>\1\notes-<job id>.json are the first reading, <folder>\2 the second, and so on;
#   a reading with no folder of its own means the time is up. <folder>\list.txt, when there, stands in for this checkout's own list.
param([string]$Saved = '')

$Parts = 4          # how many parts there must be. The workflow's matrix must agree with it, or this refuses.
$PartStep = "Run this part's checks"
$WaitSeconds = 15
$WaitMinutes = 5

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$utf8 = New-Object System.Text.UTF8Encoding($false)
$ci = ($env:GITHUB_ACTIONS -eq 'true')
$allGood = $false
function Say([string]$s) { [Console]::Out.WriteLine($s); [Console]::Out.Flush() }
function Gh-Data([string]$s) { return $s.Replace('%', '%25').Replace("`r", '%0D').Replace("`n", '%0A') }

# One reading of one address. $name is its file name in a saved reading.
function Read-Reply([string]$name, [string]$url, [int]$reading) {
  if ($Saved) { $text = [IO.File]::ReadAllText((Join-Path $Saved ($reading.ToString() + '\' + $name))) }
  else {
    $r = Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 30 -Headers @{ 'User-Agent' = 'praxis-checks-join'; 'Accept' = 'application/vnd.github+json'; 'Authorization' = ('Bearer ' + $env:GH_TOKEN) }
    $text = $utf8.GetString($r.RawContentStream.ToArray())
  }
  if ($text.Trim() -eq '') { throw 'the reply is empty' }
  return $text
}

# What this job's own checkout says the full set is: which check is in which part, how many, and the fingerprint.
function Own-List {
  $script = Join-Path (Split-Path -Parent $PSCommandPath) 'checks.ps1'
  $savedList = ''; if ($Saved) { $savedList = Join-Path $Saved 'list.txt' }
  if ($savedList -and (Test-Path -LiteralPath $savedList -PathType Leaf)) { $lines = [IO.File]::ReadAllLines($savedList) }
  else {
    $lines = @(& powershell.exe -NoProfile -ExecutionPolicy Bypass -File $script -List -Of $Parts)
    if ($LASTEXITCODE -ne 0) { throw ('tools/checks.ps1 -List -Of ' + $Parts + ' ended with exit ' + $LASTEXITCODE + ': ' + ($lines -join ' / ')) }
  }
  $own = @{ ids = @{}; size = 0; print = '' }
  for ($k = 1; $k -le $Parts; $k++) { $own.ids[$k] = New-Object System.Collections.ArrayList }
  $n = 0
  foreach ($ln in $lines) {
    if ($ln -cmatch '^LIST ([0-9]+) (.+)$') { [void]$own.ids[[int]$Matches[1]].Add($Matches[2]); $n++ }
    elseif ($ln -cmatch '^LIST-DONE of ([0-9]+), full set ([0-9]+), fingerprint ([0-9a-f]{16})$' -and [int]$Matches[1] -eq $Parts) { $own.size = [int]$Matches[2]; $own.print = $Matches[3] }
    else { throw ('a line of the list does not read: ' + $ln) }
  }
  if ($own.size -lt 1 -or $n -ne $own.size) { throw ('the list has ' + $n + ' checks and says ' + $own.size) }
  return $own
}

# One reading of the whole record. no = reasons that are final; wait = reasons another reading may clear;
# parts = what each part said of itself; seen = one line per part, for people.
function Read-Record([int]$reading, $own) {
  $no = New-Object System.Collections.ArrayList; $wait = New-Object System.Collections.ArrayList
  $said = @{}; $seen = New-Object System.Collections.ArrayList
  $out = @{ no = $no; wait = $wait; parts = $said; seen = $seen }
  try {
    $reply = (Read-Reply 'jobs.json' ($env:GITHUB_API_URL + '/repos/' + $env:GITHUB_REPOSITORY + '/actions/runs/' + $env:GITHUB_RUN_ID + '/jobs?per_page=100') $reading) | ConvertFrom-Json
    if ($null -eq $reply -or $null -eq $reply.PSObject.Properties['jobs'] -or $null -eq $reply.PSObject.Properties['total_count']) { throw 'the reply holds no list of jobs' }
  } catch { [void]$wait.Add('the list of this run''s jobs could not be read (' + $_.Exception.Message + ')'); return $out }
  $rows = @($reply.jobs | Where-Object { $null -ne $_ })
  if ([string]$reply.total_count -cne [string]$rows.Count) { [void]$wait.Add('GitHub counts ' + $reply.total_count + ' jobs in this run and listed ' + $rows.Count) }
  $partRows = @($rows | Where-Object { ([string]$_.name).Trim() -match '^part\b' })
  if ($partRows.Count -ne $Parts) { [void]$no.Add('this run has ' + $partRows.Count + ' part jobs, not ' + $Parts + ' (' + (@($partRows | ForEach-Object { $_.name }) -join ', ') + ')') }
  $names = @(1..$Parts | ForEach-Object { 'part ' + $_ + ' of ' + $Parts })
  foreach ($j in $partRows) { if ($names -cnotcontains [string]$j.name) { [void]$no.Add('"' + $j.name + '" is not one of the ' + $Parts + ' parts') } }
  for ($k = 1; $k -le $Parts; $k++) {
    $name = $names[$k - 1]
    $mine = @($partRows | Where-Object { [string]$_.name -ceq $name })
    if ($mine.Count -eq 0) { [void]$no.Add($name + ' is missing'); continue }
    if ($mine.Count -gt 1) { [void]$no.Add($name + ' is there ' + $mine.Count + ' times'); continue }
    $j = $mine[0]
    if ([string]$j.run_id -cne [string]$env:GITHUB_RUN_ID) { [void]$no.Add($name + ' belongs to run ' + $j.run_id + ', not to this run') }
    if ([string]$j.head_sha -cne [string]$env:GITHUB_SHA) { [void]$no.Add($name + ' ran on commit ' + $j.head_sha + ', not on this one') }
    if ([string]$j.run_attempt -cne '1') { [void]$no.Add($name + ' is from attempt ' + $j.run_attempt + ', not the first') }
    $ended = ([string]$j.status -ceq 'completed'); $good = $false; $stepSaid = 'not read'
    if (-not $ended) { [void]$wait.Add($name + ' has not finished (' + $j.status + ')') }
    elseif ([string]$j.conclusion -cne 'success') { [void]$no.Add($name + ' ended "' + $j.conclusion + '", not success') }
    else { $good = $true }
    $steps = @($j.steps | Where-Object { $null -ne $_ -and [string]$_.name -ceq $PartStep })
    if ($steps.Count -eq 1) { $stepSaid = [string]$steps[0].conclusion; if ([string]$steps[0].status -cne 'completed') { $stepSaid = [string]$steps[0].status } }
    if ($good) {
      if ($steps.Count -eq 0) { [void]$wait.Add($name + ' has 0 steps named "' + $PartStep + '", not 1') }
      elseif ($steps.Count -gt 1) { [void]$no.Add($name + ' has ' + $steps.Count + ' steps named "' + $PartStep + '", not 1') }
      elseif ([string]$steps[0].status -cne 'completed') { [void]$wait.Add($name + ': its step "' + $PartStep + '" still reads ' + $steps[0].status) }
      elseif ([string]$steps[0].conclusion -cne 'success') { [void]$no.Add($name + ': its step "' + $PartStep + '" ended "' + $steps[0].conclusion + '", not success') }
    }
    $head = $name + ' (job ' + $j.id + '): ' + $(if ($ended) { $j.conclusion } else { $j.status }) + ', its checks step ' + $stepSaid
    if (-not $ended) { [void]$seen.Add($head); continue }

    # what the part says of itself: its public notes
    try {
      if ([string]$j.id -notmatch '^[0-9]+$') { throw 'the job has no id' }
      $text = Read-Reply ('notes-' + $j.id + '.json') ($env:GITHUB_API_URL + '/repos/' + $env:GITHUB_REPOSITORY + '/check-runs/' + $j.id + '/annotations?per_page=100') $reading
      if ($text.TrimStart()[0] -ne '[') { throw 'the reply is not a list of notes' }
      $parsed = $text | ConvertFrom-Json
      $notes = @($parsed | Where-Object { $null -ne $_ })
    } catch { [void]$wait.Add($name + ': its notes could not be read (' + $_.Exception.Message + ')'); [void]$seen.Add($head + ', notes not read'); continue }
    $lineNotes = @($notes | Where-Object { [string]$_.title -ceq 'Praxis part' })
    $secNotes = @($notes | Where-Object { [string]$_.title -ceq 'Praxis seconds' })
    if ($lineNotes.Count -eq 0 -or $secNotes.Count -eq 0) { [void]$wait.Add($name + ': its notes "Praxis part" and "Praxis seconds" are not there (' + $lineNotes.Count + ' and ' + $secNotes.Count + ' of ' + $notes.Count + ' notes)'); [void]$seen.Add($head + ', no part line'); continue }
    if ($lineNotes.Count -gt 1 -or $secNotes.Count -gt 1) { [void]$no.Add($name + ': it has ' + $lineNotes.Count + ' "Praxis part" notes and ' + $secNotes.Count + ' "Praxis seconds" notes, not one of each') }
    $line = [string]$lineNotes[0].message
    [void]$seen.Add($head + ' | ' + $line + ' | its seconds note names ' + @([string]$secNotes[0].message -split '; ').Count + ' checks')
    if ($line -cnotmatch '^PART ([0-9]{1,6}) OF ([0-9]{1,6}): ([0-9]{1,6}) of ([0-9]{1,6}) passed, ([0-9]{1,6}) failed \(full set ([0-9]{1,6}), fingerprint ([0-9a-f]{16})\); NOT the full run( -- failed: .*)?$') { [void]$no.Add($name + ': its part line does not read: ' + $line); continue }
    $p = @{ k = [int]$Matches[1]; of = [int]$Matches[2]; passed = [int]$Matches[3]; count = [int]$Matches[4]; failed = [int]$Matches[5]; size = [int]$Matches[6]; print = $Matches[7]; tail = $Matches[8] }
    $said[$k] = $p
    if ($p.k -ne $k -or $p.of -ne $Parts) { [void]$no.Add($name + ': its part line says part ' + $p.k + ' of ' + $p.of) }
    if ($p.failed -ne 0 -or $p.tail) { [void]$no.Add($name + ': ' + $p.failed + ' of its checks failed' + $p.tail) }
    if ($p.count -lt 1 -or $p.passed -ne $p.count) { [void]$no.Add($name + ': ' + $p.passed + ' of its ' + $p.count + ' checks passed') }
    if ($p.size -ne $own.size) { [void]$no.Add($name + ': it says the full set is ' + $p.size + ' checks; this checkout has ' + $own.size) }
    if ($p.print -cne $own.print) { [void]$no.Add($name + ': its fingerprint is ' + $p.print + '; this checkout''s is ' + $own.print) }
    $ran = New-Object System.Collections.ArrayList
    foreach ($item in ([string]$secNotes[0].message -split '; ')) {
      if ($item -cmatch '^(.+)=[0-9]+\.[0-9]$') { [void]$ran.Add($Matches[1]) } else { [void]$no.Add($name + ': its seconds note does not read at "' + $item + '"') }
    }
    $a = [string[]]$ran.ToArray([string]); $b = [string[]]$own.ids[$k].ToArray([string])
    [Array]::Sort($a, [StringComparer]::Ordinal); [Array]::Sort($b, [StringComparer]::Ordinal)
    if (($a -join "`n") -cne ($b -join "`n")) {
      [void]$no.Add($name + ': the checks it names are not the checks of that part (not run: ' + (@($b | Where-Object { $a -cnotcontains $_ }) -join ', ') + '; not its own: ' + (@($a | Where-Object { $b -cnotcontains $_ }) -join ', ') + ')')
    }
    if ($ran.Count -ne $p.count) { [void]$no.Add($name + ': it counts ' + $p.count + ' checks and names ' + $ran.Count) }
  }
  if ($said.Count -eq $Parts) {
    $sum = 0; $sizes = @{}; $prints = @{}
    foreach ($k in @($said.Keys)) { $sum += $said[$k].count; $sizes[[string]$said[$k].size] = 1; $prints[$said[$k].print] = 1 }
    if ($sum -ne $own.size) { [void]$no.Add('the parts ran ' + $sum + ' checks; the full set is ' + $own.size) }
    if ($sizes.Count -ne 1) { [void]$no.Add('the parts do not agree on the size of the full set') }
    if ($prints.Count -ne 1) { [void]$no.Add('the parts do not agree on the fingerprint of the full set') }
  }
  return $out
}

$reasons = New-Object System.Collections.ArrayList
$record = $null
$own = $null
try {
  if ($Saved -and $ci) { throw 'saved replies are not taken on GitHub' }
  foreach ($v in @('GITHUB_API_URL', 'GITHUB_REPOSITORY', 'GITHUB_RUN_ID', 'GITHUB_SHA')) { if (-not [Environment]::GetEnvironmentVariable($v)) { throw ($v + ' is not set') } }
  if (-not $Saved -and -not $env:GH_TOKEN) { throw 'GH_TOKEN is not set: the record of this run cannot be read' }
  $final = New-Object System.Collections.ArrayList     # every final no, from any reading: none is ever taken back
  if ($env:GITHUB_RUN_ATTEMPT -cne '1') { [void]$final.Add('this is attempt ' + $env:GITHUB_RUN_ATTEMPT + ' of the run. A run started again is never taken as green: find the cause of the first attempt, then push a new commit') }
  if ($env:PART_RESULT -cne 'success') { [void]$final.Add('GitHub gives the parts together as "' + $env:PART_RESULT + '", not success') }
  $own = Own-List
  $until = (Get-Date).AddMinutes($WaitMinutes)
  for ($reading = 1; ; $reading++) {
    $record = Read-Record $reading $own
    foreach ($r in $record.no) { if (-not $final.Contains($r)) { [void]$final.Add($r) } }
    if ($record.wait.Count -eq 0) { break }
    if ($Saved) { if (-not (Test-Path -LiteralPath (Join-Path $Saved ([string]($reading + 1))) -PathType Container)) { break } }
    else {
      if ((Get-Date) -ge $until) { break }
      Say ((Get-Date -Format 'HH:mm:ss') + ' reading ' + $reading + ': ' + ($record.wait.ToArray() -join '; ') + '; reading again in ' + $WaitSeconds + ' s')
      Start-Sleep -Seconds $WaitSeconds
    }
  }
  foreach ($r in $final) { [void]$reasons.Add($r) }
  foreach ($r in $record.wait) { [void]$reasons.Add($r + ', and the time to read it again is up') }
  $allGood = ($reasons.Count -eq 0 -and $record.no.Count -eq 0 -and $record.parts.Count -eq $Parts)
} catch {
  $allGood = $false
  [void]$reasons.Add($_.Exception.Message)
}

# The answer. The CHECKS: line shows counts only when they are true of the whole set: all four parts reported and either
# everything passed or some check failed. Any other refusal reads "could not finish", so it never looks green.
$passed = 0; $count = 0; $failed = 0
if ($record) { foreach ($k in @($record.parts.Keys)) { $passed += $record.parts[$k].passed; $count += $record.parts[$k].count; $failed += $record.parts[$k].failed } }
if ($allGood -and ($passed -ne $own.size -or $count -ne $own.size -or $failed -ne 0)) { $allGood = $false; [void]$reasons.Add('the counts do not add up') }
if (-not $allGood -and $reasons.Count -eq 0) { [void]$reasons.Add('not every condition held') }
$checksLine = 'CHECKS: could not finish: '
if ($allGood) { $checksLine = 'CHECKS: ' + $passed + ' of ' + $count + ' passed, 0 failed' }
elseif ($failed -gt 0 -and $record.parts.Count -eq $Parts) { $checksLine = 'CHECKS: ' + $passed + ' of ' + $count + ' passed, ' + $failed + ' failed' }
else { $checksLine += $reasons[0] }

$seenText = ''
if ($record) { $seenText = ($record.seen.ToArray() -join "`n") }
if ($seenText) { Say ("The parts, as read from GitHub's record of run " + $env:GITHUB_RUN_ID + ':'); Say $seenText }
foreach ($r in $reasons) { Say ('REFUSED: ' + $r) }
if ($ci) {
  if ($seenText) { Say ('::notice title=Praxis parts as read::' + (Gh-Data $seenText)) }
  if ($allGood) { Say ('::notice title=Praxis checks::' + (Gh-Data $checksLine)) }
  else { Say ('::error title=Praxis checks::' + (Gh-Data ($checksLine + "`n" + (@($reasons.ToArray() | ForEach-Object { 'REFUSED: ' + $_ }) -join "`n")))) }
  if ($env:GITHUB_STEP_SUMMARY) {
    try { [IO.File]::AppendAllText($env:GITHUB_STEP_SUMMARY, ('## ' + $checksLine + "`n`n" + (@($reasons.ToArray() | ForEach-Object { '- REFUSED: ' + $_ }) -join "`n") + "`n`n" + $seenText.Replace("`n", "`n`n") + "`n"), $utf8) } catch {}
  }
}
Say $checksLine
Say 'CHECKS-DONE'
if ($allGood) { exit 0 }
exit 1
