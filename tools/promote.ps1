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
# Read-only use (moves nothing, pushes nothing):
#   powershell -NoProfile -ExecutionPolicy Bypass -File tools/promote.ps1 -Commit <sha> -NoPush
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

# One GET on the public API. A rate limit hit waits for its reset (the unauthenticated limit is 60 an hour).
function Get-Json([string]$url) {
  for ($try = 0; $try -lt 6; $try++) {
    try {
      $r = Invoke-WebRequest -UseBasicParsing -Uri $url -Headers @{ 'User-Agent' = 'praxis-promote'; 'Accept' = 'application/vnd.github+json' } -TimeoutSec 30
      return ($utf8.GetString($r.RawContentStream.ToArray()) | ConvertFrom-Json)
    } catch {
      $resp = $_.Exception.Response
      if ($resp -and ([int]$resp.StatusCode -eq 403 -or [int]$resp.StatusCode -eq 429) -and $resp.Headers['X-RateLimit-Remaining'] -eq '0') {
        $reset = [int64]$resp.Headers['X-RateLimit-Reset']
        $wait = [Math]::Max(5, $reset - [DateTimeOffset]::UtcNow.ToUnixTimeSeconds() + 5)
        Say ((Stamp) + ' the GitHub API limit is used up; waiting ' + $wait + ' s for it to reset')
        Start-Sleep -Seconds ([Math]::Min($wait, 3700)); continue
      }
      if ($try -lt 5) { Start-Sleep -Seconds 10; continue }
      throw
    }
  }
}
function Git([string[]]$a) {
  # git writes progress and "remote:" lines to stderr. Under Windows PowerShell 5.1 with ErrorActionPreference Stop,
  # 2>&1 turns each such line into a terminating error, so the first real push died after it had pushed (1 Dec, the
  # TOOLING push). Here stderr is only text; the exit code alone says whether git failed.
  $ErrorActionPreference = 'Continue'
  $out = & git.exe @a 2>&1 | ForEach-Object { "$_" }
  return @{ code = $LASTEXITCODE; out = ($out -join "`n") }
}
# The Windows job of a run, when it ran every check and passed (its step "Run every check" concluded success).
function Real-Green($runId) {
  $jobs = Get-Json ($Api + '/actions/runs/' + $runId + '/jobs')
  foreach ($j in $jobs.jobs) {
    if ($j.name -eq 'checks' -and $j.conclusion -eq 'success') {
      foreach ($s in $j.steps) { if ($s.name -eq 'Run every check' -and $s.conclusion -eq 'success') { return $j } }
    }
  }
  return $null
}
# The error and notice notes of a job (anyone can read them): the CHECKS line, and on a red run the failing lines.
function Notes($jobId) {
  try { return @(Get-Json ($Api + '/check-runs/' + $jobId + '/annotations')) } catch { return @() }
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

  # wait for the run on this commit
  $t0 = Get-Date; $run = $null
  for (;;) {
    $q = $Api + '/actions/workflows/checks.yml/runs?head_sha=' + $sha + '&event=push&per_page=20'
    if ($Branch) { $q += '&branch=' + [Uri]::EscapeDataString($Branch) }
    $runs = @((Get-Json $q).workflow_runs | Where-Object { $_.head_sha -eq $sha })
    if ($runs.Count -gt 0) { $run = $runs[0] }   # newest first
    $mins = ((Get-Date) - $t0).TotalMinutes
    if (-not $run) {
      if ($mins -ge $AppearMinutes) { Refuse ('no Checks run appeared for ' + $sha.Substring(0, 7) + ' within ' + $AppearMinutes + ' minutes') }
      Say ((Stamp) + ' no run yet on ' + $sha.Substring(0, 7)); Start-Sleep -Seconds $PollSeconds; continue
    }
    if ($run.status -eq 'completed') { break }
    if ($mins -ge $FinishMinutes) { Refuse ('run #' + $run.run_number + ' (id ' + $run.id + ') is still ' + $run.status + ' after ' + $FinishMinutes + ' minutes') }
    Say ((Stamp) + ' run #' + $run.run_number + ' (id ' + $run.id + ') ' + $run.status)
    Start-Sleep -Seconds $PollSeconds
  }
  Say ('PROMOTE: run #' + $run.run_number + ' (id ' + $run.id + ', ' + $run.head_branch + ', ' + $run.event + ') ' + $run.status + ', conclusion ' + $run.conclusion)

  # its notes: the CHECKS line, and on a red run every failing line it carried
  $jobs = Get-Json ($Api + '/actions/runs/' + $run.id + '/jobs')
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
    $all = @((Get-Json ($Api + '/actions/workflows/checks.yml/runs?head_sha=' + $sha + '&event=push&status=success&per_page=50')).workflow_runs | Where-Object { $_.head_sha -eq $sha -and $_.id -ne $run.id })
    foreach ($r in $all) { if (Real-Green $r.id) { $real = $r; break } }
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
