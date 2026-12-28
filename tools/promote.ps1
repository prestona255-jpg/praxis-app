# TOOLING (1 Dec 2026) -- the push step. Preston's word "push" runs this, and nothing else moves main.
#   powershell -NoProfile -ExecutionPolicy Bypass -File tools/promote.ps1 -Branch build/<name>
# 1. pushes the local branch build/<name> to GitHub (no force);
# 2. waits for the Checks run on that exact commit (GitHub's public API; no sign-in, no stored login is read);
# 3. moves main to that same commit with  git push origin <sha>:refs/heads/main  (no force) -- ONLY when the run is green.
# It STOPS and leaves main untouched when: the run is red; the run was cancelled (or ended any way but success); no run
# appears within -AppearMinutes; the run has not finished within -FinishMinutes; or main has moved (origin's main is not
# an ancestor of the commit, so landing it would not be a fast-forward; git would refuse it anyway, and this says so
# first). "Green" means the Windows job "checks" itself ran every check and passed, on this run or, when this run
# skipped it as already green, on an earlier push run of the same commit.
# PUSH-SCRIPT FIX (2 Dec 2026, Issues #45), after the FIX ROUND A push:
# - A GitHub read that times out or fails is tried again every 15 s, inside the same two time limits (a run must appear
#   within -AppearMinutes, and finish within -FinishMinutes, both counted from the start of the wait). The script gives
#   up only when a limit is reached, and says which one. (It used to give up on a read after six tries.)
# - GitHub's run list filtered by commit can miss a run that exists (3294b31: run #21 was never listed there). When it
#   shows no run, the script reads the Checks workflow's whole recent list and matches the run itself: the same commit,
#   a push, the same branch. The earlier-green lookup does the same. What counts as green is unchanged.
# Read-only use (moves nothing, pushes nothing):
#   powershell -NoProfile -ExecutionPolicy Bypass -File tools/promote.ps1 -Commit <sha> -NoPush
#   (add -Branch build/<name> to match the run on that branch only)
# -NoPush skips step 1 and step 3: it reads the run and says whether it WOULD promote, and why not.
# Exit: 0 main is on the commit (moved now, or already there; with -NoPush: it would promote); 1 refused, main untouched;
# 2 the script could not finish (main untouched).
param(
  [string]$Branch = '',
  [string]$Commit = '',
  [switch]$NoPush,
  [int]$AppearMinutes = 10,
  [int]$FinishMinutes = 75,
  [int]$PollSeconds = 60,
  [string]$Repo = 'prestona255-jpg/praxis-app'
)
$ErrorActionPreference = 'Stop'
$Api = 'https://api.github.com/repos/' + $Repo
$utf8 = New-Object System.Text.UTF8Encoding($false)
function Say([string]$s) { [Console]::Out.WriteLine($s); [Console]::Out.Flush() }
function Stamp { return (Get-Date -Format 'HH:mm:ss') }
function Refuse([string]$why) { Say ('PROMOTE: REFUSED -- ' + $why); Say 'PROMOTE: main untouched.'; exit 1 }

# One GET on the public API, one try: the parsed answer, or an exception.
function Read-Once([string]$url) {
  $r = Invoke-WebRequest -UseBasicParsing -Uri $url -Headers @{ 'User-Agent' = 'praxis-promote'; 'Accept' = 'application/vnd.github+json' } -TimeoutSec 30
  return ($utf8.GetString($r.RawContentStream.ToArray()) | ConvertFrom-Json)
}
# One GET on the public API, tried until it answers or the time limit $until passes ($limit names that limit). A read
# that times out or fails is tried again every 15 s; a used-up rate limit (the unauthenticated limit is 60 an hour)
# waits for its reset. Past the limit it refuses, naming the limit and GitHub's last answer. Nothing here can make a
# run green: a failed read only ever delays, and in the end refuses.
function Get-Json([string]$url, [datetime]$until, [string]$limit) {
  for (;;) {
    $pause = 15
    try { return (Read-Once $url) }
    catch {
      $last = $_.Exception.Message
      $resp = $_.Exception.Response
      if ($resp -and ([int]$resp.StatusCode -eq 403 -or [int]$resp.StatusCode -eq 429) -and $resp.Headers['X-RateLimit-Remaining'] -eq '0') {
        $reset = [int64]$resp.Headers['X-RateLimit-Reset']
        $pause = [Math]::Max(5, $reset - [DateTimeOffset]::UtcNow.ToUnixTimeSeconds() + 5)
        $last = 'the GitHub API limit is used up; it resets in ' + $pause + ' s'
      }
    }
    $left = [Math]::Floor(($until - (Get-Date)).TotalSeconds)
    if ($left -le 0) { Refuse ('the ' + $limit + ' was reached while GitHub did not answer a read (last: ' + $last + ')') }
    $pause = [Math]::Max(1, [Math]::Min($pause, $left))
    Say ((Stamp) + ' a GitHub read failed (' + $last + '); trying again in ' + $pause + ' s, inside the ' + $limit)
    Start-Sleep -Seconds $pause
  }
}
function Git([string[]]$a) {
  # git writes progress and "remote:" lines to stderr. Under Windows PowerShell 5.1 with ErrorActionPreference Stop,
  # 2>&1 turns each such line into a terminating error, so the first real push died after it had pushed (1 Dec, the
  # TOOLING push). Here stderr is only text; the exit code alone says whether git failed. A stderr line arrives as an
  # error record: its text is the record's message ("$_" printed an empty one as "System.Management.Automation.
  # RemoteException", the stray line of the FIX ROUND A push).
  $ErrorActionPreference = 'Continue'
  $out = & git.exe @a 2>&1 | ForEach-Object { if ($_ -is [System.Management.Automation.ErrorRecord]) { $_.Exception.Message } else { "$_" } }
  return @{ code = $LASTEXITCODE; out = ($out -join "`n") }
}
# The Windows job of a run, when it ran every check and passed (its step "Run every check" concluded success).
function Real-Green($runId) {
  $jobs = Get-Json ($Api + '/actions/runs/' + $runId + '/jobs') $finishBy $FinishLimit
  foreach ($j in $jobs.jobs) {
    if ($j.name -eq 'checks' -and $j.conclusion -eq 'success') {
      foreach ($s in $j.steps) { if ($s.name -eq 'Run every check' -and $s.conclusion -eq 'success') { return $j } }
    }
  }
  return $null
}
# The error and notice notes of a job (anyone can read them): the CHECKS line, and on a red run the failing lines.
# Notes only inform; a read that fails three times is skipped, as before.
function Notes($jobId) {
  for ($try = 0; $try -lt 3; $try++) {
    try { return @(Read-Once ($Api + '/check-runs/' + $jobId + '/annotations')) } catch { if ($try -lt 2) { Start-Sleep -Seconds 10 } }
  }
  return @()
}
# A run of the Checks workflow for this commit: the same commit, a push, and (when -Branch is given) the same branch.
function Is-Ours($r) {
  return ($r.head_sha -eq $sha -and $r.event -eq 'push' -and (-not $Branch -or $r.head_branch -eq $Branch))
}
# The newest run of this commit. First GitHub's list filtered by commit; when that shows none, the workflow's whole
# recent list (the newest 100 runs), matched here by Is-Ours. Newest first in both.
function Find-Run {
  $q = $Api + '/actions/workflows/checks.yml/runs?head_sha=' + $sha + '&event=push&per_page=20'
  if ($Branch) { $q += '&branch=' + [Uri]::EscapeDataString($Branch) }
  $runs = @((Get-Json $q $appearBy $AppearLimit).workflow_runs | Where-Object { Is-Ours $_ })
  if ($runs.Count -gt 0) { return $runs[0] }
  $runs = @((Get-Json ($Api + '/actions/workflows/checks.yml/runs?per_page=100') $appearBy $AppearLimit).workflow_runs | Where-Object { Is-Ours $_ })
  if ($runs.Count -gt 0) {
    Say ((Stamp) + ' the list filtered by commit shows no run; the workflow''s full list has run #' + $runs[0].run_number + ' (id ' + $runs[0].id + ', ' + $runs[0].head_branch + ', ' + $runs[0].event + ') on ' + $sha.Substring(0, 7))
    return $runs[0]
  }
  return $null
}

try {
  if (-not $Branch -and -not $Commit) { Say 'usage: promote.ps1 -Branch build/<name>   or   promote.ps1 -Commit <sha> -NoPush'; exit 2 }
  if ($Branch -and $Branch -notmatch '^build/[A-Za-z0-9._/-]+$') { Say ('PROMOTE: -Branch must be build/<name>; got "' + $Branch + '"'); exit 2 }
  if (-not $NoPush -and -not $Branch) { Say 'PROMOTE: moving main needs -Branch (the commit goes to GitHub on its build branch first)'; exit 2 }
  $ref = $Commit; if (-not $ref) { $ref = $Branch }
  $g = Git @('rev-parse', '--verify', ($ref + '^{commit}'))
  if ($g.code -ne 0) { Say ('PROMOTE: no commit "' + $ref + '" here'); exit 2 }
  $sha = $g.out.Trim()
  Say ('PROMOTE: commit ' + $sha + $(if ($Branch) { ' on ' + $Branch } else { '' }) + $(if ($NoPush) { ' (read-only: -NoPush)' } else { '' }))

  # main must not have moved: origin's main an ancestor of the commit (or the commit itself)
  function Main-Check {
    $f = Git @('fetch', '--quiet', 'origin', 'main')
    if ($f.code -ne 0) { Say ('PROMOTE: could not read origin main: ' + $f.out); exit 2 }
    $m = (Git @('rev-parse', 'FETCH_HEAD')).out.Trim()
    if ($m -eq $sha) { return 'there' }
    $a = Git @('merge-base', '--is-ancestor', $m, $sha)
    if ($a.code -ne 0) { return ('moved: origin main is ' + $m.Substring(0, 7) + ', which is not an ancestor of ' + $sha.Substring(0, 7) + ' (landing it would not be a fast-forward; rebase the build on main and push the branch again)') }
    return ('ok: origin main ' + $m.Substring(0, 7) + ' -> ' + $sha.Substring(0, 7) + ' is a fast-forward')
  }
  $mc = Main-Check
  Say ('PROMOTE: main ' + $mc)
  if ($mc -like 'moved*' -and -not $NoPush) { Refuse ('main has ' + $mc) }

  if (-not $NoPush) {
    $p = Git @('push', 'origin', ($sha + ':refs/heads/' + $Branch))
    Say $p.out
    if ($p.code -ne 0) { Refuse ('the push of ' + $Branch + ' failed (exit ' + $p.code + ')') }
    Say ((Stamp) + ' pushed ' + $Branch + ' at ' + $sha.Substring(0, 7))
  }

  # wait for the run on this commit; both limits count from here
  $t0 = Get-Date
  $appearBy = $t0.AddMinutes($AppearMinutes); $AppearLimit = 'run-appears limit (' + $AppearMinutes + ' minutes)'
  $finishBy = $t0.AddMinutes($FinishMinutes); $FinishLimit = 'run-finishes limit (' + $FinishMinutes + ' minutes)'
  $run = $null
  for (;;) {
    $run = Find-Run
    if ($run) { break }
    if ((Get-Date) -ge $appearBy) { Refuse ('no Checks run appeared for ' + $sha.Substring(0, 7) + ': the ' + $AppearLimit + ' was reached') }
    Say ((Stamp) + ' no run yet on ' + $sha.Substring(0, 7)); Start-Sleep -Seconds $PollSeconds
  }
  # then follow that run, read by its id, until it finishes
  for (;;) {
    if ($run.status -eq 'completed') { break }
    if ((Get-Date) -ge $finishBy) { Refuse ('run #' + $run.run_number + ' (id ' + $run.id + ') is still ' + $run.status + ': the ' + $FinishLimit + ' was reached') }
    Say ((Stamp) + ' run #' + $run.run_number + ' (id ' + $run.id + ') ' + $run.status)
    Start-Sleep -Seconds $PollSeconds
    $run = Get-Json ($Api + '/actions/runs/' + $run.id) $finishBy $FinishLimit
    if (-not (Is-Ours $run)) { Refuse ('run id ' + $run.id + ' no longer reads as a push run of ' + $sha.Substring(0, 7)) }
  }
  Say ('PROMOTE: run #' + $run.run_number + ' (id ' + $run.id + ', ' + $run.head_branch + ', ' + $run.event + ') ' + $run.status + ', conclusion ' + $run.conclusion)

  # its notes: the CHECKS line, and on a red run every failing line it carried
  $jobs = Get-Json ($Api + '/actions/runs/' + $run.id + '/jobs') $finishBy $FinishLimit
  foreach ($j in $jobs.jobs) {
    foreach ($n in (Notes $j.id)) {
      if ($n.title -or $n.message) { Say ('  [' + $j.name + ' ' + $n.annotation_level + '] ' + $(if ($n.title) { $n.title + ': ' } else { '' }) + ($n.message -replace "`n", "`n      ")) }
    }
  }

  if ($run.conclusion -eq 'failure') { Refuse ('run #' + $run.run_number + ' is RED (conclusion failure)') }
  if ($run.conclusion -eq 'cancelled') { Refuse ('run #' + $run.run_number + ' was CANCELLED: nothing was proved') }
  if ($run.conclusion -ne 'success') { Refuse ('run #' + $run.run_number + ' ended "' + $run.conclusion + '", not success') }
  $real = Real-Green $run.id
  if ($real) { Say ('PROMOTE: green -- run #' + $run.run_number + ' ran every check and passed') }
  else {
    # the run skipped its Windows job as already green: that must be true of an earlier push run of this commit
    # (any branch, as before). The list filtered by commit first; when no real green run is there, the whole list.
    $all = @((Get-Json ($Api + '/actions/workflows/checks.yml/runs?head_sha=' + $sha + '&event=push&status=success&per_page=50') $finishBy $FinishLimit).workflow_runs | Where-Object { $_.head_sha -eq $sha -and $_.id -ne $run.id })
    $seen = @{}
    foreach ($r in $all) { $seen[[string]$r.id] = 1; if (Real-Green $r.id) { $real = $r; break } }
    if (-not $real) {
      $all = @((Get-Json ($Api + '/actions/workflows/checks.yml/runs?per_page=100') $finishBy $FinishLimit).workflow_runs | Where-Object { $_.head_sha -eq $sha -and $_.event -eq 'push' -and $_.conclusion -eq 'success' -and $_.id -ne $run.id -and -not $seen.ContainsKey([string]$_.id) })
      foreach ($r in $all) { if (Real-Green $r.id) { $real = $r; break } }
    }
    if (-not $real) { Refuse ('run #' + $run.run_number + ' is "success" but its Windows job did not run every check, and no earlier run of this commit did') }
    Say ('PROMOTE: green -- run #' + $run.run_number + ' skipped the Windows job; run #' + $real.run_number + ' (id ' + $real.id + ') ran every check on this commit and passed')
  }

  if ($NoPush) {
    if ($mc -like 'moved*') { Refuse ('main has ' + $mc) }
    Say ('PROMOTE: would promote ' + $sha.Substring(0, 7) + ' (read-only: nothing pushed, main untouched)'); exit 0
  }

  # main once more, right before moving it (it may have moved during the wait); the push itself is not forced
  $mc = Main-Check
  if ($mc -eq 'there') { Say ('PROMOTE: main is already ' + $sha.Substring(0, 7)); exit 0 }
  if ($mc -like 'moved*') { Refuse ('main has ' + $mc) }
  $p = Git @('push', 'origin', ($sha + ':refs/heads/main'))
  Say $p.out
  if ($p.code -ne 0) { Refuse ('git refused to move main (exit ' + $p.code + '); nothing was forced') }
  $now = (Git @('ls-remote', 'origin', 'refs/heads/main')).out.Split("`t")[0].Trim()
  if ($now -ne $sha) { Say ('PROMOTE: main reads ' + $now + ' after the push, not ' + $sha); exit 2 }
  Say ('PROMOTE: DONE -- main is ' + $sha + ' (run #' + $run.run_number + ' green). Netlify builds main from here.')
  exit 0
} catch {
  Say ('PROMOTE: could not finish: ' + $_.Exception.Message)
  Say 'PROMOTE: main untouched.'
  exit 2
}
