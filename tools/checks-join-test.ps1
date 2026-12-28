# CHECK SPEED 1 (27 Dec 2026) -- proves tools/checks-join.ps1 on saved replies. tools/checks.ps1 runs it as the self check
# "self join-refuses"; by hand:
#   powershell -NoProfile -ExecutionPolicy Bypass -File tools/checks-join-test.ps1 [-Join <another copy of the script>]
# It writes a record of a run in the shape GitHub gives it (the fields are those of run #68, 26 Dec 2026), with four
# green parts taken from this tree's own list, then one copy for each way a set of parts can be wrong. Each copy goes to
# the real script in a process of its own. The good ones must exit 0 with the one CHECKS: line. Each bad one must exit 1,
# must not print a green line, and must name ITS OWN reason, so a refusal for some other cause does not count.
# Files go to a new folder under %TEMP%. Exit: 0 every case as wanted; 1 one was not; 2 it could not finish.
param([string]$Join = '')
$ErrorActionPreference = 'Stop'
$utf8 = New-Object System.Text.UTF8Encoding($false)
function Say([string]$s) { [Console]::Out.WriteLine($s); [Console]::Out.Flush() }

try {
  $tools = Split-Path -Parent $MyInvocation.MyCommand.Path
  if (-not $Join) { $Join = Join-Path $tools 'checks-join.ps1' }
  $base = Join-Path $env:TEMP ('praxis-join-test-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
  [void](New-Item -ItemType Directory -Path $base)
  $sha = 'a1b2c3d4e5f60718293a4b5c6d7e8f9012345678'; $runId = '51900000001'

  $lines = @(& powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $tools 'checks.ps1') -List -Of 4)
  if ($LASTEXITCODE -ne 0) { throw 'the list of parts could not be read' }
  $ids = @{ 1 = @(); 2 = @(); 3 = @(); 4 = @() }; $size = 0; $print = ''
  foreach ($ln in $lines) {
    if ($ln -cmatch '^LIST ([1-4]) (.+)$') { $ids[[int]$Matches[1]] += $Matches[2] }
    elseif ($ln -cmatch '^LIST-DONE of 4, full set ([0-9]+), fingerprint ([0-9a-f]{16})$') { $size = [int]$Matches[1]; $print = $Matches[2] }
  }

  function Job([int]$id, [string]$name, [string]$stepName) {
    return @{ id = 160700000000 + $id; run_id = [int64]$runId; workflow_name = 'Checks'; run_attempt = 1; head_sha = $sha; status = 'completed'; conclusion = 'success'; name = $name
      steps = @(@{ name = 'Set up job'; status = 'completed'; conclusion = 'success'; number = 1 }, @{ name = 'Checkout'; status = 'completed'; conclusion = 'success'; number = 3 },
        @{ name = $stepName; status = 'completed'; conclusion = 'success'; number = 4 }, @{ name = 'Complete job'; status = 'completed'; conclusion = 'success'; number = 9 }) }
  }
  function Part-Line([int]$k, [int]$of, [int]$passed, [int]$count, [int]$failed, [int]$full, [string]$mark) {
    return ('PART ' + $k + ' OF ' + $of + ': ' + $passed + ' of ' + $count + ' passed, ' + $failed + ' failed (full set ' + $full + ', fingerprint ' + $mark + '); NOT the full run')
  }
  function Note([string]$title, [string]$message) { return @{ path = '.github'; start_line = 90; end_line = 90; annotation_level = 'notice'; title = $title; message = $message; raw_details = '' } }
  function Part-Notes([int]$k) {
    $c = $ids[$k].Count
    return @((Note 'Praxis checks info' 'commit a1b2c3d'), (Note 'Praxis seconds' ((@($ids[$k] | ForEach-Object { $_ + '=1.5' })) -join '; ')), (Note 'Praxis part' (Part-Line $k 4 $c $c 0 $size $print)))
  }
  # A whole good record: jobs[0] already-green, jobs[1..4] the parts, jobs[5] the joining job, still running.
  function Good {
    $jobs = @((Job 0 'already-green' 'Look for a real green run on this commit'))
    for ($k = 1; $k -le 4; $k++) { $jobs += (Job $k ('part ' + $k + ' of 4') "Run this part's checks") }
    $last = Job 9 'checks' 'Run every check'; $last.status = 'in_progress'; $last.conclusion = $null; $jobs += $last
    return @{ jobs = $jobs; notes = @{ 1 = (Part-Notes 1); 2 = (Part-Notes 2); 3 = (Part-Notes 3); 4 = (Part-Notes 4) }; total = -1; raw = @{}; env = @{} }
  }
  function Save($rec, [string]$dir) {
    [void](New-Item -ItemType Directory -Path $dir)
    $total = $rec.total; if ($total -lt 0) { $total = $rec.jobs.Count }
    [IO.File]::WriteAllText((Join-Path $dir 'jobs.json'), (ConvertTo-Json @{ total_count = $total; jobs = @($rec.jobs) } -Depth 6 -Compress), $utf8)
    foreach ($k in @($rec.notes.Keys)) { [IO.File]::WriteAllText((Join-Path $dir ('notes-' + (160700000000 + $k) + '.json')), (ConvertTo-Json @($rec.notes[$k]) -Depth 4 -Compress), $utf8) }
    foreach ($name in @($rec.raw.Keys)) { if ($null -eq $rec.raw[$name]) { Remove-Item -LiteralPath (Join-Path $dir $name) } else { [IO.File]::WriteAllText((Join-Path $dir $name), $rec.raw[$name], $utf8) } }
  }
  function Set-Line($rec, [int]$k, [string]$line) { $rec.notes[$k][2].message = $line }

  $c1 = $ids[1].Count; $c2 = $ids[2].Count; $c3 = $ids[3].Count
  $green = 'CHECKS: ' + $size + ' of ' + $size + ' passed, 0 failed'
  # each case: its name, what is wanted ('' = green, else the words its refusal must hold), and what is changed.
  # $a is the first reading; $b, when a case uses it, the second.
  $cases = @(
    @('four green parts', '', { param($a) }),
    @('green parts whose notes come on the second reading', '', { param($a, $b) $a.notes[2] = @(); $b.use = $true }),
    @('a part still running, finished on the second reading', '', { param($a, $b) $a.jobs[3].status = 'in_progress'; $a.jobs[3].conclusion = $null; $b.use = $true }),
    @('a part whose steps come on the second reading', '', { param($a, $b) $a.jobs[2].steps = @(); $b.use = $true }),
    @('a job list cut short, whole on the second reading', '', { param($a, $b) $a.total = 7; $b.use = $true }),
    @('one part red', 'part 2 of 4 ended "failure", not success', { param($a) $a.jobs[2].conclusion = 'failure'; $a.jobs[2].steps[2].conclusion = 'failure'; Set-Line $a 2 ((Part-Line 2 4 ($c2 - 1) $c2 1 $size $print) + ' -- failed: x'); $a.env['PART_RESULT'] = 'failure' }),
    @('one part red, green on the second reading', 'part 2 of 4 ended "failure", not success', { param($a, $b) $a.jobs[2].conclusion = 'failure'; $a.jobs[3].status = 'in_progress'; $b.use = $true }),
    @('one part missing', 'part 3 of 4 is missing', { param($a) $a.jobs = @($a.jobs | Where-Object { $_.name -ne 'part 3 of 4' }) }),
    @('one part skipped', 'part 4 of 4 ended "skipped", not success', { param($a) $a.jobs[4].conclusion = 'skipped'; $a.jobs[4].steps = @() }),
    @('one part cancelled', 'part 1 of 4 ended "cancelled", not success', { param($a) $a.jobs[1].conclusion = 'cancelled' }),
    @('one part still running', 'part 3 of 4 has not finished (in_progress)', { param($a) $a.jobs[3].status = 'in_progress'; $a.jobs[3].conclusion = $null }),
    @('a fifth part', 'this run has 5 part jobs, not 4', { param($a) $a.jobs += (Job 7 'part 5 of 5' "Run this part's checks") }),
    @('a doubled part', 'part 2 of 4 is there 2 times', { param($a) $a.jobs += (Job 7 'part 2 of 4' "Run this part's checks") }),
    @('a part under another name', '"part 4 of 5" is not one of the 4 parts', { param($a) $a.jobs[4].name = 'part 4 of 5' }),
    @('a part whose checks step failed', 'part 2 of 4: its step "Run this part''s checks" ended "failure"', { param($a) $a.jobs[2].steps[2].conclusion = 'failure' }),
    @('a part whose checks step was skipped', 'part 2 of 4: its step "Run this part''s checks" ended "skipped"', { param($a) $a.jobs[2].steps[2].conclusion = 'skipped' }),
    @('a part with no checks step', 'part 2 of 4 has 0 steps named', { param($a) $a.jobs[2].steps = @($a.jobs[2].steps[0]) }),
    @('a part whose checks step never reads as finished', 'part 2 of 4: its step "Run this part''s checks" still reads in_progress', { param($a) $a.jobs[2].steps[2].status = 'in_progress' }),
    @('a part with two checks steps', 'part 2 of 4 has 2 steps named', { param($a) $a.jobs[2].steps += $a.jobs[2].steps[2] }),
    @('counts that do not add up', ('the parts ran ' + ($size - 1) + ' checks; the full set is ' + $size), { param($a) Set-Line $a 1 (Part-Line 1 4 ($c1 - 1) ($c1 - 1) 0 $size $print) }),
    @('a part that ran a check less and says so', ('not run: ' + $ids[1][0]), { param($a) $a.notes[1][1].message = ((@($ids[1] | Select-Object -Skip 1 | ForEach-Object { $_ + '=1.5' })) -join '; ') }),
    @('a part that names a check of another part', ('not its own: ' + $ids[2][0]), { param($a) $a.notes[1][1].message += '; ' + $ids[2][0] + '=1.0' }),
    @('fingerprints that differ', 'the parts do not agree on the fingerprint', { param($a) Set-Line $a 3 (Part-Line 3 4 $c3 $c3 0 $size '0000000000000000') }),
    @('sizes that differ', 'the parts do not agree on the size', { param($a) Set-Line $a 3 (Part-Line 3 4 $c3 $c3 0 ($size + 1) $print) }),
    @('one wrong fingerprint in all four parts', ('this checkout''s is ' + $print), { param($a) for ($k = 1; $k -le 4; $k++) { $c = $ids[$k].Count; Set-Line $a $k (Part-Line $k 4 $c $c 0 $size '0000000000000000') } }),
    @('one wrong size in all four parts', ('this checkout has ' + $size), { param($a) for ($k = 1; $k -le 4; $k++) { $c = $ids[$k].Count; Set-Line $a $k (Part-Line $k 4 $c $c 0 ($size + 1) $print) } }),
    @('two counts wrong that cancel out', ('part 1 of 4: it counts ' + ($c1 + 1) + ' checks and names ' + $c1), { param($a) Set-Line $a 1 (Part-Line 1 4 ($c1 + 1) ($c1 + 1) 0 $size $print); Set-Line $a 2 (Part-Line 2 4 ($c2 - 1) ($c2 - 1) 0 $size $print) }),
    @('a part line of five parts', 'part 3 of 4: its part line says part 3 of 5', { param($a) Set-Line $a 3 (Part-Line 3 5 $c3 $c3 0 $size $print) }),
    @('a part line that names a failed check and counts none', 'part 3 of 4: 0 of its checks failed -- failed: rig x', { param($a) Set-Line $a 3 ((Part-Line 3 4 $c3 $c3 0 $size $print) + ' -- failed: rig x') }),
    @('a part that passed fewer than it ran and counts no failure', ('part 3 of 4: ' + ($c3 - 1) + ' of its ' + $c3 + ' checks passed'), { param($a) Set-Line $a 3 (Part-Line 3 4 ($c3 - 1) $c3 0 $size $print) }),
    @('a green part with a failed check', 'part 3 of 4: 1 of its checks failed', { param($a) Set-Line $a 3 (Part-Line 3 4 ($c3 - 1) $c3 1 $size $print) }),
    @('a part that ran nothing', 'part 3 of 4: 0 of its 0 checks passed', { param($a) Set-Line $a 3 (Part-Line 3 4 0 0 0 $size $print) }),
    @('a part line from another part', 'part 3 of 4: its part line says part 1 of 4', { param($a) $a.notes[3][2] = $a.notes[1][2] }),
    @('a part line that does not read', 'part 3 of 4: its part line does not read', { param($a) Set-Line $a 3 $green }),
    @('two part lines in one part', 'part 3 of 4: it has 2 "Praxis part" notes', { param($a) $a.notes[3] += $a.notes[3][2] }),
    @('two seconds notes in one part', 'and 2 "Praxis seconds" notes, not one of each', { param($a) $a.notes[3] += $a.notes[3][1] }),
    @('a part with no seconds note', 'are not there (1 and 0 of 2 notes)', { param($a) $a.notes[3] = @($a.notes[3][0], $a.notes[3][2]) }),
    @('a seconds note that does not read', 'part 3 of 4: its seconds note does not read at "??"', { param($a) $a.notes[3][1].message += '; ??' }),
    @('a part with no notes', 'part 3 of 4: its notes "Praxis part" and "Praxis seconds" are not there', { param($a) $a.raw['notes-160700000003.json'] = '[]' }),
    @('notes that cannot be read', 'part 3 of 4: its notes could not be read', { param($a) $a.raw['notes-160700000003.json'] = '{"message":"Resource not accessible by integration"}' }),
    @('notes that do not answer', 'part 3 of 4: its notes could not be read', { param($a) $a.raw['notes-160700000003.json'] = $null }),
    @('an empty job list reply', 'the list of this run''s jobs could not be read', { param($a) $a.raw['jobs.json'] = '' }),
    @('a job list that is not JSON', 'the list of this run''s jobs could not be read', { param($a) $a.raw['jobs.json'] = '<html>502</html>' }),
    @('a job list of nothing', 'this run has 0 part jobs, not 4', { param($a) $a.raw['jobs.json'] = '{"total_count":0,"jobs":[]}' }),
    @('a job list that is one bare job', 'the list of this run''s jobs could not be read', { param($a) $a.raw['jobs.json'] = '[]' }),
    @('a job list cut short', 'GitHub counts 7 jobs in this run and listed 6', { param($a) $a.total = 7 }),
    @('a part of another run', 'part 1 of 4 belongs to run 5', { param($a) $a.jobs[1].run_id = 5 }),
    @('a part on another commit', 'part 1 of 4 ran on commit beef', { param($a) $a.jobs[1].head_sha = 'beef' }),
    @('a run started again', 'this is attempt 2 of the run', { param($a) $a.env['GITHUB_RUN_ATTEMPT'] = '2' }),
    @('a part from a later attempt', 'part 1 of 4 is from attempt 2', { param($a) $a.jobs[1].run_attempt = 2 }),
    @('GitHub gives the parts as failed', 'GitHub gives the parts together as "failure"', { param($a) $a.env['PART_RESULT'] = 'failure' }),
    @('GitHub gives the parts as skipped', 'GitHub gives the parts together as "skipped"', { param($a) $a.env['PART_RESULT'] = 'skipped' }),
    @('saved replies on GitHub itself', 'saved replies are not taken on GitHub', { param($a) $a.env['GITHUB_ACTIONS'] = 'true' })
  )

  $asWanted = 0; $n = 0
  foreach ($case in $cases) {
    $n++
    $a = Good; $b = Good
    & $case[2] $a $b
    $dir = Join-Path $base ([string]$n)
    [void](New-Item -ItemType Directory -Path $dir)
    Save $a (Join-Path $dir '1')
    if ($b.ContainsKey('use')) { Save $b (Join-Path $dir '2') }
    # The script asks this tree for its own list, as on GitHub, in the first case; after that it gets the same list saved.
    if ($n -gt 1) { [IO.File]::WriteAllLines((Join-Path $dir 'list.txt'), [string[]]$lines, $utf8) }
    $vars = @{ GITHUB_API_URL = 'https://saved.invalid'; GITHUB_REPOSITORY = 'saved/saved'; GITHUB_RUN_ID = $runId; GITHUB_SHA = $sha; GITHUB_RUN_ATTEMPT = '1'; PART_RESULT = 'success'; GH_TOKEN = ''; GITHUB_ACTIONS = ''; GITHUB_STEP_SUMMARY = '' }
    foreach ($v in @($a.env.Keys)) { $vars[$v] = $a.env[$v] }
    foreach ($v in @($vars.Keys)) { [Environment]::SetEnvironmentVariable($v, $vars[$v], 'Process') }
    $out = @(& powershell.exe -NoProfile -ExecutionPolicy Bypass -File $Join -Saved $dir)
    $code = $LASTEXITCODE
    $text = $out -join "`n"
    $refusals = (@($out | Where-Object { $_ -clike 'REFUSED: *' }) -join "`n")
    $isGreen = ($out -ccontains $green)
    $anyGreen = $text -cmatch '(?m)^(::notice title=Praxis checks::)?CHECKS: [0-9]+ of [0-9]+ passed, 0 failed'
    if ($case[1] -eq '') { $ok = ($code -eq 0 -and $isGreen -and $refusals -eq '') }
    else { $ok = ($code -eq 1 -and -not $anyGreen -and $refusals.Contains($case[1])) }
    if ($ok) { $asWanted++; Say ('  ok    ' + $case[0] + ' -> exit ' + $code + $(if ($case[1]) { ', "' + $case[1] + '"' } else { ', green' })) }
    else {
      Say ('  FAIL  ' + $case[0] + ' -> exit ' + $code + '; wanted ' + $(if ($case[1]) { 'exit 1 with "' + $case[1] + '"' } else { 'exit 0 and "' + $green + '"' }))
      foreach ($ln in $out) { Say ('        ' + $ln) }
    }
  }
  Say ('JOIN-TEST: ' + $asWanted + ' of ' + $n + ' cases as wanted')
  if ($asWanted -eq $n -and $n -gt 0) { exit 0 }
  exit 1
} catch {
  Say ('JOIN-TEST could not finish: ' + $_.Exception.Message)
  exit 2
}
