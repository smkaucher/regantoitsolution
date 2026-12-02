# Builds the zip to upload to the live server:  powershell -File scripts\make-zip.ps1
# Output: ..\regantoitsolution-upload.zip (next to the project folder, never inside it).
# Run `npm run build` first if you changed anything in resources/js or the CSS.
#
# Left out on purpose: .env (the server keeps its own), node_modules, .git, public/storage (the link),
# public/hot, logs, sessions and cached views, and the route/config caches (so a stale cache on the server can
# never hide your change). INCLUDED: storage/app/public, i.e. every photo and video uploaded on this computer.
# Uploaded files have random names, so they are only ever added to the server, never replace a live upload.
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$zipPath = Join-Path (Split-Path $root -Parent) 'regantoitsolution-upload.zip'
if (-not (Test-Path (Join-Path $root 'public\build\manifest.json'))) { throw 'public\build is missing. Run: npm run build' }
if (Test-Path $zipPath) { Remove-Item $zipPath -Force }

$skip = @(
    '^\.git(/|$)', '^\.serena(/|$)', '^regantoitsolution-upload\.zip$', '^node_modules(/|$)', '^\.env($|\.)', '^public/storage(/|$)', '^public/hot$',
    '^storage/logs/', '^storage/framework/(cache|sessions|views|testing)/', '^storage/app/private/',
    '^bootstrap/cache/(routes|config|events|services|packages).*\.php$', '^\.idea/', '^\.vscode/', '^PLAN\.md$', 'Thumbs\.db$', '\.DS_Store$'
)
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::Open($zipPath, 'Create')
$count = 0
try {
    # walk the folders ourselves so node_modules / .git are never entered (a recursive Get-ChildItem would crawl them)
    $walk = {
        param($dir)
        foreach ($item in Get-ChildItem -LiteralPath $dir -Force) {
            if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { continue }
            $rel = $item.FullName.Substring($root.Length + 1).Replace('\', '/')
            if ($item.PSIsContainer) {
                if ($rel -in 'node_modules', '.git', '.serena', 'public/storage', '.idea', '.vscode') { continue }
                & $walk $item.FullName
                continue
            }
            $skipIt = $false
            foreach ($p in $skip) { if ($rel -match $p) { $skipIt = $true; break } }
            if ($skipIt) { continue }
            [void][System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $item.FullName, $rel, 'Optimal')
            $script:count++
        }
    }
    & $walk $root
    # empty folders the app needs to write into
    foreach ($d in 'storage/logs/', 'storage/framework/cache/data/', 'storage/framework/sessions/', 'storage/framework/views/', 'bootstrap/cache/') {
        [void]$zip.CreateEntry($d)
    }
} finally { $zip.Dispose() }
'{0} files -> {1} ({2:N1} MB)' -f $count, $zipPath, ((Get-Item $zipPath).Length / 1MB)
