# PREVIEW-ADDRESS (28 Dec 2026) -- puts a build's STAGED files on the preview address, before Preston says "commit".
#   powershell -NoProfile -ExecutionPolicy Bypass -File tools/preview.ps1 -Worktree <build's folder> -Diff <build>-staged-diff.txt
# The diff file is the plain staged diff, written from Git Bash in the build's folder:  git diff --cached > <file>
# It makes one throwaway commit from the staged tree and pushes it to the branch "preview", which Netlify serves at
# https://preview--praxis-reading.netlify.app. That commit differs from the staged tree by two things only: the page
# /preview-stamp.html, and the version line of sw.js, which gains a hyphen and the first 8 characters of the diff's md5
# (so a phone sees every new preview as a new version). Its parent is the last preview commit; nothing is ever forced;
# "preview" is never merged. The build's own files, index and branch are only read: every run hashes them before and after.
# It REFUSES, and pushes nothing, when: the diff file is not the staged tree's diff (it says which of the two is stale); a
# file is added whose name looks like a secret, or that .gitignore would ignore (hooks/pre-commit does not run here); the
# address holds another branch's preview (-Replace allows it); or sw.js does not hold its version line exactly once.
# Which account may sign in (Preston, 24 and 28 Dec 2026): see $TestOnly. The staged tree is compared with main as GitHub has
# it now, so what the branch has already committed counts, and so does anything main has gained that this build lacks.
# -DryRun does everything but the push. -Trailer adds a last line to the commit message.
# Exit: 0 pushed (or, with -DryRun, it would push); 1 refused, nothing pushed; 2 it could not finish, or the build's files
# changed while it ran (its lines say whether the push landed).
param(
  [string]$Worktree = '',
  [string]$Diff = '',
  [switch]$Replace,
  [switch]$DryRun,
  [string]$Trailer = ''
)
$ErrorActionPreference = 'Stop'
$Site = 'https://preview--praxis-reading.netlify.app/'
$StampName = 'preview-stamp.html'
# TEST ACCOUNT ONLY when the change touches one of these (a name ending in / is a folder), or sw.js beyond its version line.
$TestOnly = @('js/', 'netlify/', 'vendor/', 'assets/marks.js', 'firestore.rules', 'index.html', 'netlify.toml')
$Secrets = @('.env*', '*.pem', '*.key', '*service-account*')
$VersionLine = "(?m)^var CACHE_VERSION = '(praxis-v[0-9]+\.[0-9]+)';$"
$AnyVersion = '(?m)^[ \t]*(var[ \t]+)?CACHE_VERSION[ \t]*=[^=]'
$TimeoutSec = 180
$utf8 = New-Object System.Text.UTF8Encoding($false)
$latin1 = [Text.Encoding]::GetEncoding(28591)     # one character per byte: sw.js goes through it unchanged
$script:tmp = ''
$script:pushTried = $false

function Say([string]$s) { [Console]::Out.WriteLine($s); [Console]::Out.Flush() }
function Tidy { if ($script:tmp -and (Test-Path -LiteralPath $script:tmp)) { try { Remove-Item -LiteralPath $script:tmp -Recurse -Force } catch {} } }
function Refuse([string]$why) { Say ('PREVIEW: failed -- ' + $why); Say 'PREVIEW: nothing was pushed.'; $same = Show-Build; Tidy; if ($same) { exit 1 }; exit 2 }
function Md5([byte[]]$b) { $m = [Security.Cryptography.MD5]::Create(); return ([BitConverter]::ToString($m.ComputeHash($b))).Replace('-', '').ToLower() }
function Html([string]$s) { return [Net.WebUtility]::HtmlEncode($s) }

# One git command in the build's folder: @{ code; bytes; text; err }. Its output is kept as bytes (a diff's md5 is of bytes).
# It never reads the build's own index once $script:index is set, never asks for a password, and never writes to the
# index as a side effect (GIT_OPTIONAL_LOCKS=0). With $tree, git takes that folder for the build's files.
$script:index = ''
function Git([string[]]$a, [byte[]]$stdin = $null, [string]$tree = '') {
  $psi = New-Object System.Diagnostics.ProcessStartInfo
  $psi.FileName = 'git.exe'
  $psi.Arguments = (($a | ForEach-Object { '"' + $_.Replace('"', '\"') + '"' }) -join ' ')
  $psi.WorkingDirectory = $script:root
  $psi.UseShellExecute = $false; $psi.CreateNoWindow = $true
  $psi.RedirectStandardInput = $true; $psi.RedirectStandardOutput = $true; $psi.RedirectStandardError = $true
  foreach ($n in @('GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_EXTERNAL_DIFF')) { $psi.EnvironmentVariables.Remove($n) }
  $psi.EnvironmentVariables['GIT_OPTIONAL_LOCKS'] = '0'
  $psi.EnvironmentVariables['GIT_TERMINAL_PROMPT'] = '0'
  $psi.EnvironmentVariables['GCM_INTERACTIVE'] = 'never'
  if ($script:index) { $psi.EnvironmentVariables['GIT_INDEX_FILE'] = $script:index }
  if ($tree) { $psi.WorkingDirectory = $tree; $psi.EnvironmentVariables['GIT_DIR'] = $script:gitDir; $psi.EnvironmentVariables['GIT_WORK_TREE'] = $tree }
  $p = [System.Diagnostics.Process]::Start($psi)
  $buf = New-Object System.IO.MemoryStream
  $outTask = $p.StandardOutput.BaseStream.CopyToAsync($buf)
  $errTask = $p.StandardError.ReadToEndAsync()
  if ($stdin) { $p.StandardInput.BaseStream.Write($stdin, 0, $stdin.Length) }
  $p.StandardInput.Close()
  if (-not $p.WaitForExit($TimeoutSec * 1000)) { try { $p.Kill() } catch {}; throw ('git ' + $a[0] + ' did not finish in ' + $TimeoutSec + ' s') }
  $p.WaitForExit(); [void]$outTask.Wait(30000); [void]$errTask.Wait(30000)
  $bytes = $buf.ToArray()
  return @{ code = $p.ExitCode; bytes = $bytes; text = $utf8.GetString($bytes); err = $errTask.Result.Trim() }
}
# The same, for a command that must work: its text, or the run ends (exit 2).
function Need([string[]]$a) {
  $r = Git $a
  if ($r.code -ne 0) { throw ('git ' + $a[0] + ' failed (exit ' + $r.code + '): ' + $r.err) }
  return $r.text.Trim()
}
function Names([string]$z) { return @($z.Split([char]0) | Where-Object { $_ -ne '' }) }

# What the build's folder looks like: its branch and commit, its index file, and every file git would show. One line.
function Fingerprint {
  $script:index = ''
  $head = (Need @('rev-parse', 'HEAD', '--symbolic-full-name', 'HEAD')).Replace("`n", ' ')
  $list = New-Object System.Text.StringBuilder
  foreach ($n in (Names (Git @('ls-files', '-c', '-o', '--exclude-standard', '-z')).text)) {
    $f = Join-Path $script:root $n
    if (Test-Path -LiteralPath $f -PathType Leaf) { [void]$list.Append((Md5 ([IO.File]::ReadAllBytes($f))) + ' ' + $n + "`n") } else { [void]$list.Append('gone ' + $n + "`n") }
  }
  return ('branch ' + $head + ', index ' + (Md5 ([IO.File]::ReadAllBytes($script:realIndex))) + ', files ' + (Md5 ($utf8.GetBytes($list.ToString()))))
}

# Prints the build's fingerprint from the start of the run and from now; true when they are the same. Every ending calls it.
$script:before = ''
function Show-Build {
  if (-not $script:before) { return $true }
  $after = Fingerprint
  Say ('BUILD BEFORE: ' + $script:before)
  Say ('BUILD AFTER:  ' + $after)
  if ($after -ceq $script:before) { Say 'BUILD UNCHANGED: yes'; return $true }
  Say 'BUILD UNCHANGED: NO -- its files, index or branch changed while this ran; look before you go on'
  return $false
}

# The files whose part of the diff differs between two diff texts.
function Diff-Parts([string]$text) {
  $h = @{}
  foreach ($part in [regex]::Split($text, '(?m)^(?=diff --git )')) { if ($part.StartsWith('diff --git ')) { $h[$part.Split("`n")[0].Substring(11).Trim()] = $part } }
  return $h
}
function Differing([string]$one, [string]$two) {
  $x = Diff-Parts $one; $y = Diff-Parts $two; $d = New-Object System.Collections.ArrayList
  foreach ($k in (@($x.Keys) + @($y.Keys) | Sort-Object -Unique)) { if ($x[$k] -cne $y[$k]) { [void]$d.Add($k) } }
  if ($d.Count -eq 0) { return 'the bytes around the diff (its encoding or line endings)' }
  return Short $d.ToArray()
}
function Short([string[]]$names) {
  if ($names.Count -le 6) { return ($names -join ', ') }
  return (($names[0..5] -join ', ') + ' and ' + ($names.Count - 6) + ' more')
}

# The remote's main and preview, as it has them now ('' when a branch is not there).
function Remote-Tips {
  $r = Git @('ls-remote', 'origin', 'refs/heads/main', 'refs/heads/preview')
  if ($r.code -ne 0) { throw ('GitHub could not be read: ' + $r.err) }
  $t = @{ main = ''; preview = '' }
  foreach ($ln in $r.text.Split("`n")) { if ($ln -match '^([0-9a-f]{40})\s+refs/heads/(main|preview)\s*$') { $t[$Matches[2]] = $Matches[1] } }
  return $t
}
# Makes a remote branch's commit readable here. It writes no ref: not origin/main, not FETCH_HEAD.
function Have-Commit([string]$sha, [string]$branch) {
  if ((Git @('cat-file', '-e', ($sha + '^{commit}'))).code -eq 0) { return }
  $f = Git @('fetch', '--quiet', '--refmap=', '--no-tags', '--no-write-fetch-head', 'origin', ('refs/heads/' + $branch))
  if ($f.code -ne 0) { throw ('the branch ' + $branch + ' could not be fetched: ' + $f.err) }
  if ((Git @('cat-file', '-e', ($sha + '^{commit}'))).code -ne 0) { throw ('the branch ' + $branch + ' moved while it was being read; run this again') }
}

try {
  if (-not $Worktree -or -not $Diff) { Say 'PREVIEW: failed -- usage: preview.ps1 -Worktree <the build''s folder> -Diff <its staged-diff file> [-Replace] [-DryRun]'; exit 2 }
  if (-not (Test-Path -LiteralPath $Worktree -PathType Container)) { Refuse ('no folder ' + $Worktree) }
  if (-not (Test-Path -LiteralPath $Diff -PathType Leaf)) { Refuse ('no staged-diff file ' + $Diff) }
  $script:root = (Resolve-Path -LiteralPath $Worktree).ProviderPath
  $fileBytes = [IO.File]::ReadAllBytes((Resolve-Path -LiteralPath $Diff).ProviderPath)
  $script:root = (Need @('rev-parse', '--show-toplevel')).Replace('/', '\')
  $script:gitDir = (Need @('rev-parse', '--absolute-git-dir')).Replace('/', '\')
  $script:realIndex = Join-Path $script:gitDir 'index'
  $script:before = Fingerprint
  $branch = (Git @('symbolic-ref', '-q', '--short', 'HEAD')).text.Trim()
  if ($branch -notmatch '^build/[A-Za-z0-9._/-]+$') { Refuse ('the folder must be on a build branch, build/<name>; it is on "' + $branch + '"') }

  # From here every git command reads a COPY of the index (writing a tree can itself touch the index file).
  $script:tmp = Join-Path $env:TEMP ('praxis-preview-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
  [void](New-Item -ItemType Directory -Path $script:tmp)
  $copy = Join-Path $script:tmp 'index'
  [IO.File]::Copy($script:realIndex, $copy)
  $script:index = $copy
  $head = Need @('rev-parse', 'HEAD')
  $staged = Need @('write-tree')

  # 1. The diff file is the staged tree's diff, byte for byte.
  $d = Git @('diff', '--cached')
  if ($d.code -ne 0) { throw ('git diff failed: ' + $d.err) }
  if ($d.bytes.Length -eq 0) { Refuse 'nothing is staged' }
  $md5 = Md5 $d.bytes
  $fileMd5 = ''; if ($fileBytes.Length -gt 0) { $fileMd5 = Md5 $fileBytes }
  if ($fileMd5 -ne $md5) {
    $fileText = $utf8.GetString($fileBytes)
    $sizes = ' (file ' + $fileBytes.Length + ' bytes, md5 ' + $fileMd5 + '; staged ' + $d.bytes.Length + ' bytes, md5 ' + $md5 + ')'
    $w = Git @('diff', 'HEAD')
    if ($fileMd5 -and (Md5 $w.bytes) -eq $fileMd5) { Refuse ('the STAGED FILES are stale: the diff file matches the files on disk, which have changes that are not staged: ' + (Differing $fileText $d.text) + $sizes) }
    Refuse ('the DIFF FILE is stale: it is not what is staged now. Differs at: ' + (Differing $fileText $d.text) + $sizes + '. Write it again from Git Bash: git diff --cached > <file>')
  }
  $tag = $md5.Substring(0, 8)

  # What differs from main as GitHub has it now.
  $tips = Remote-Tips
  if (-not $tips.main) { throw 'origin has no main' }
  Have-Commit $tips.main 'main'
  $mb = Git @('merge-base', $head, $tips.main)
  if ($mb.code -ne 0) { Refuse 'this branch shares no commit with main' }
  $base = $mb.text.Trim()
  $changed = Names (Need @('diff', '--name-only', '--no-renames', '-z', $tips.main, $staged))
  $added = Names (Need @('diff', '--name-only', '--no-renames', '--diff-filter=A', '-z', $tips.main, $staged))

  # 2. No added file that looks like a secret, or that .gitignore would ignore.
  foreach ($n in $added) {
    foreach ($seg in $n.Split('/')) { foreach ($s in $Secrets) { if ($seg -like $s) { Refuse ('an added file looks like a secret: ' + $n + ' (' + $s + ')') } } }
  }
  if ($added.Count -gt 0) {
    # Asked in a folder that holds only the STAGED .gitignore files, so an edit that is not staged cannot open the gate. The
    # first name is a dummy: on a UTF-8 console .NET puts a byte-order mark before the first name, and it would not match.
    $rules = Join-Path $script:tmp 'rules'; [void](New-Item -ItemType Directory -Path $rules)
    foreach ($n in (Names (Need @('ls-files', '-c', '-z', '--', '.gitignore', '**/.gitignore')))) {
      $f = Join-Path $rules $n; [void](New-Item -ItemType Directory -Force -Path (Split-Path -Parent $f))
      [IO.File]::WriteAllBytes($f, (Git @('cat-file', 'blob', ($staged + ':' + $n))).bytes)
    }
    $ig = Git @('check-ignore', '--no-index', '-z', '--stdin') ($utf8.GetBytes((@('first-name') + $added + @('')) -join [string][char]0)) $rules
    if ($ig.code -eq 0) { Refuse ('an added file is one .gitignore ignores: ' + (Short (Names $ig.text))) }
    if ($ig.code -ne 1) { throw ('git check-ignore failed: ' + $ig.err) }
  }
  if ((Git @('cat-file', '-e', ($staged + ':' + $StampName))).code -eq 0) { Refuse ('the build itself holds ' + $StampName + '; that page belongs to a preview only') }

  # 3. Not over another branch's preview, unless told to. The last stamp names its branch.
  if ($tips.preview) {
    Have-Commit $tips.preview 'preview'
    $last = Git @('cat-file', 'blob', ($tips.preview + ':' + $StampName))
    $who = 'a preview whose stamp names no branch'
    if ($last.text -match '<meta name="preview-branch" content="([^"]+)">') { $who = $Matches[1] }
    if ($who -cne $branch) {
      if (-not $Replace) { Refuse ('the address now shows ' + $who + ', not ' + $branch + '. If that preview is done with, run this again with -Replace') }
      Say ('PREVIEW: replacing ' + $who + ' (-Replace)')
    }
  }

  # 4. The version line, exactly once, and its suffix. Only the deployed copy changes.
  $sw = Git @('cat-file', 'blob', ($staged + ':sw.js'))
  if ($sw.code -ne 0) { Refuse 'the staged tree has no sw.js' }
  $swText = $latin1.GetString($sw.bytes)
  $hits = [regex]::Matches($swText, $VersionLine); $any = [regex]::Matches($swText, $AnyVersion)
  if ($hits.Count -ne 1 -or $any.Count -ne 1) { Refuse ('the version line of sw.js must be there exactly once; it matches ' + $hits.Count + ' time(s), and CACHE_VERSION is set ' + $any.Count + ' time(s)') }
  $version = $hits[0].Groups[1].Value + '-' + $tag
  $swNew = $swText.Substring(0, $hits[0].Index) + "var CACHE_VERSION = '" + $version + "';" + $swText.Substring($hits[0].Index + $hits[0].Length)

  # Which account.
  $why = New-Object System.Collections.ArrayList
  foreach ($n in $changed) {
    foreach ($t in $TestOnly) { if ($n -eq $t -or ($t.EndsWith('/') -and $n.StartsWith($t, [StringComparison]::OrdinalIgnoreCase))) { [void]$why.Add($n); break } }
    if ($n -eq 'sw.js') {
      $old = Git @('cat-file', 'blob', ($tips.main + ':sw.js'))
      if ($old.code -ne 0 -or [regex]::Replace($latin1.GetString($old.bytes), $VersionLine, 'V') -cne [regex]::Replace($swText, $VersionLine, 'V')) { [void]$why.Add('sw.js (more than its version line)') }
    }
  }
  if ($why.Count -gt 0) { $account = 'TEST ACCOUNT ONLY'; $because = 'decided by: ' + (Short $why.ToArray()) }
  else { $account = 'MAIN ACCOUNT ALLOWED'; $because = 'none of the ' + $changed.Count + ' file(s) that differ from main is on the test-account list' }

  # 5. The stamp page, and the commit. Its parent is the last preview commit.
  $when = [TimeZoneInfo]::ConvertTimeBySystemTimeZoneId([DateTime]::UtcNow, 'UTC', 'Central Standard Time').ToString('ddd d MMM yyyy, h:mm tt', [Globalization.CultureInfo]::InvariantCulture)
  $rows = @('Branch: ' + $branch, 'Based on commit: ' + $head, 'Version: ' + $version, 'Made: ' + $when + ' US Central', 'Staged diff md5: ' + $md5)
  $page = '<!DOCTYPE html>' + "`n" + '<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><meta name="preview-branch" content="' + (Html $branch) + '"><title>Preview stamp</title></head>' + "`n"
  $page += '<body style="font:18px/1.5 sans-serif;margin:24px;overflow-wrap:anywhere">' + "`n" + '<h1>PREVIEW</h1>' + "`n"
  foreach ($r in $rows) { $page += '<p>' + (Html $r) + '</p>' + "`n" }
  $page += '<p><strong>' + $account + '</strong><br>' + (Html $because) + '</p>' + "`n" + '<p>Deep reads are off on previews.</p>' + "`n" + '</body></html>' + "`n"
  $swFile = Join-Path $script:tmp 'sw.js'; $stampFile = Join-Path $script:tmp $StampName; $msgFile = Join-Path $script:tmp 'message.txt'
  [IO.File]::WriteAllBytes($swFile, $latin1.GetBytes($swNew))
  [IO.File]::WriteAllText($stampFile, $page, $utf8)
  $msg = 'PREVIEW ' + $branch + ' ' + [char]0x2014 + ' ' + $version + ' (throwaway, never merged)' + "`n"
  if ($Trailer) { $msg += "`n" + $Trailer + "`n" }
  [IO.File]::WriteAllText($msgFile, $msg, $utf8)
  $swBlob = Need @('hash-object', '-w', '--no-filters', $swFile)
  $stampBlob = Need @('hash-object', '-w', '--no-filters', $stampFile)
  [void](Need @('read-tree', $staged))
  [void](Need @('update-index', '--add', '--cacheinfo', ('100644,' + $swBlob + ',sw.js'), '--cacheinfo', ('100644,' + $stampBlob + ',' + $StampName)))
  $tree = Need @('write-tree')
  $two = @(Names (Need @('diff', '--name-only', '--no-renames', '-z', $staged, $tree)) | Sort-Object)
  if (($two -join ' ') -cne ($StampName + ' sw.js')) { throw ('the deployed copy differs from the staged tree by more than the stamp and sw.js: ' + ($two -join ' ')) }
  $args1 = @('commit-tree', $tree, '-F', $msgFile); if ($tips.preview) { $args1 += @('-p', $tips.preview) }
  $commit = Need $args1

  # 8. The build is as it was; checked before the push, and again after it.
  if ((Fingerprint) -cne $script:before) { Refuse 'the build changed while this ran' }
  if ($DryRun) { $state = 'DRY RUN: ' + $commit + ' NOT pushed' }
  else {
    $script:pushTried = $true
    $pushErr = ''
    try { $p = Git @('push', 'origin', ($commit + ':refs/heads/preview')); if ($p.code -ne 0) { $pushErr = $p.err } } catch { $pushErr = $_.Exception.Message }
    $now = (Remote-Tips).preview
    if ($now -ne $commit) {
      $was = 'nothing'; if ($now) { $was = $now.Substring(0, 7) }
      Say ('PREVIEW: failed -- the push did not land; the branch preview reads ' + $was + '. git said: ' + $pushErr)
      $same = Show-Build; Tidy; if ($same) { exit 1 }; exit 2
    }
    $state = 'pushed ' + $commit + ', not opened by Claude Code'
  }
  $same = Show-Build
  if ($tips.preview) { Say ('PARENT: ' + $tips.preview) } else { Say 'PARENT: none (the first preview)' }
  if ($base -ne $tips.main) { Say ('NOTE: main has moved since this build left it (' + $base.Substring(0, 7) + ' -> ' + $tips.main.Substring(0, 7) + ')') }
  Say ''
  Say ('PREVIEW ADDRESS: ' + $Site + '  (' + $state + ')')
  Say ('STAMP:   ' + $Site + $StampName + '?d=' + $md5)
  Say ('VERSION ON THE PHONE: ' + $version + '   ACCOUNT: ' + $account + ' (' + $because + ')')
  Tidy
  if ($same) { exit 0 }
  exit 2
} catch {
  Say ('PREVIEW: failed -- could not finish: ' + $_.Exception.Message)
  if ($script:pushTried) { Say 'PREVIEW: the push had been tried; read the branch preview before you run this again.' } else { Say 'PREVIEW: nothing was pushed.' }
  try { [void](Show-Build) } catch { Say ('PREVIEW: the build could not be hashed again: ' + $_.Exception.Message) }
  Tidy
  exit 2
}
