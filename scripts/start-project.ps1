<#
  Starts the project locally. Safe to run any number of times (no duplicate servers).
    1. MariaDB (XAMPP)       - only if nothing listens on port 3306
    2. Laravel API (OPcache) - first free port in 8000..8010 (default http://127.0.0.1:8000)
    3. React site            - production build served by `vite preview` on 4173 (or 5173 if 4173 is taken)
  Then checks database -> API -> website, and opens the site in the default browser.

  Port safety: a port used by another program is never touched; the next free port is used instead.
  Nothing is built, migrated, seeded or deleted, except that frontend\dist is built once if it does not exist.

  -Notify     show Windows notifications (used by the hidden desktop shortcut)
  -NoBrowser  do not open the browser
#>
param([switch]$Notify, [switch]$NoBrowser)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'common.ps1')

$backend = Join-Path $Root 'backend'
$frontend = Join-Path $Root 'frontend'
$xampp = if ($env:XAMPP_DIR) { $env:XAMPP_DIR } else { 'C:\xampp' }

function Fail([string]$Message) {
    Write-Log "[error] $Message"
    if ($Notify) { Show-Notification 'Website could not start' $Message 'Error' }
    exit 1
}

# One launcher at a time (a double click while it is still starting does nothing).
$createdNew = $false
$mutex = New-Object System.Threading.Mutex($true, 'Global\ForEducationProjectStart', [ref]$createdNew)
if (-not $createdNew) {
    Write-Log 'Another start is already in progress - nothing to do.'
    if ($Notify) { Show-Notification 'Website is already starting' 'Please wait a few seconds.' }
    exit 0
}

try {
    Write-Log '== For Education - starting project =='

    # 1. Database ---------------------------------------------------------------------------------------------
    if (Test-PortListening 3306) {
        $dbProc = Get-ProcInfo (Get-ListenerPids 3306)[0]
        if ($dbProc.Name -notmatch 'mysqld|mariadbd') { Fail "Port 3306 is used by $($dbProc.Name), which is not MariaDB/MySQL." }
        Write-Log "[db]       $($dbProc.Name) already running on port 3306 (shared, left as is)"
    } else {
        $mysqld = Join-Path $xampp 'mysql\bin\mysqld.exe'
        $ini = Join-Path $xampp 'mysql\bin\my.ini'
        if (-not (Test-Path $mysqld)) { Fail "MariaDB not found at $mysqld (set XAMPP_DIR or start MySQL from XAMPP)." }
        Write-Log '[db]       starting MariaDB ...'
        Start-Process -FilePath $mysqld -ArgumentList "--defaults-file=`"$ini`"", '--standalone' -WindowStyle Hidden | Out-Null
        if (-not (Wait-Port 3306 40)) { Fail 'MariaDB did not start within 40 seconds.' }
    }

    # 2. Laravel API --------------------------------------------------------------------------------------------
    $apiPort = $null
    foreach ($p in $ApiPorts) { if ((Get-PortOwner $p) -eq 'project') { $apiPort = $p; break } }
    if ($apiPort) {
        Write-Log "[backend]  API already running on port $apiPort"
    } else {
        foreach ($p in $ApiPorts) { if ((Get-PortOwner $p) -eq 'free') { $apiPort = $p; break } }
        if (-not $apiPort) { Fail "No free port between $($ApiPorts[0]) and $($ApiPorts[-1]) for the API." }
        if ($apiPort -ne 8000) { Write-Log "[backend]  port 8000 is used by another program - using port $apiPort instead" }
        if (-not (Test-Path (Join-Path $backend 'vendor\autoload.php'))) { Fail "Run 'composer install' in backend\ first." }
        if (-not (Test-Path (Join-Path $backend '.env'))) { Fail 'backend\.env is missing.' }
        Write-Log "[backend]  starting Laravel API on port $apiPort ..."
        $serve = Join-Path $backend 'scripts\serve-dev.ps1'
        Start-Process powershell -ArgumentList '-NoProfile', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-File', "`"$serve`"", '-Port', $apiPort -WindowStyle Hidden | Out-Null
        if (-not (Wait-Port $apiPort 40)) { Fail "The API did not start on port $apiPort." }
    }

    # 3. React site (production build via vite preview) ---------------------------------------------------------
    $state = Read-State
    $sitePort = $null
    foreach ($p in $SitePorts) { if ((Get-PortOwner $p) -eq 'project') { $sitePort = $p; break } }

    # a running site that proxies to a different API port than the one in use must be restarted
    if ($sitePort -and $state -and $state.apiPort -and ([int]$state.apiPort -ne $apiPort)) {
        Write-Log "[frontend] site points to API port $($state.apiPort), expected $apiPort - restarting it"
        foreach ($procId in (Get-ListenerPids $sitePort)) { Stop-ProjectTree $procId | Out-Null }
        Start-Sleep -Seconds 1
        $sitePort = $null
    }

    if ($sitePort) {
        Write-Log "[frontend] site already running on port $sitePort"
    } else {
        foreach ($p in $SitePorts) { if ((Get-PortOwner $p) -eq 'free') { $sitePort = $p; break } }
        if (-not $sitePort) { Fail 'Ports 4173 and 5173 are both used by other programs.' }
        if ($sitePort -ne 4173) { Write-Log "[frontend] port 4173 is used by another program - using port $sitePort instead" }
        if (-not (Test-Path (Join-Path $frontend 'node_modules'))) { Fail "Run 'npm install' in frontend\ first." }
        if (-not (Test-Path (Join-Path $frontend 'dist\index.html'))) {
            Write-Log '[frontend] no production build found - building once ...'
            Push-Location $frontend
            try { & npm.cmd run build 2>&1 | Out-Null; if ($LASTEXITCODE -ne 0) { Fail 'npm run build failed.' } } finally { Pop-Location }
        }
        Write-Log "[frontend] starting site on port $sitePort ..."
        $node = (Get-Command node.exe -ErrorAction Stop).Source
        $vite = Join-Path $frontend 'node_modules\vite\bin\vite.js'
        $env:VITE_BACKEND_URL = "http://127.0.0.1:$apiPort"   # inherited by the child process only
        Start-Process -FilePath $node -ArgumentList "`"$vite`"", 'preview', '--port', $sitePort, '--strictPort' -WorkingDirectory $frontend -WindowStyle Hidden | Out-Null
        Remove-Item Env:\VITE_BACKEND_URL -ErrorAction SilentlyContinue
        if (-not (Wait-Port $sitePort 40)) { Fail "The site did not start on port $sitePort." }
    }
    Save-State $apiPort $sitePort

    # 4. Health checks: browser -> site proxy -> API -> database ---------------------------------------------------
    $siteUrl = "http://localhost:$sitePort"
    $apiUrl = "http://127.0.0.1:$apiPort"
    if (-not (Wait-Url "$apiUrl/api/stats" 60)) { Fail 'The API is not answering.' }
    if (-not (Wait-Url "$siteUrl/api/stats" 60)) { Fail 'The website cannot reach the API/database.' }
    Write-Log '[ok]       database -> API -> website are connected'
    Write-Log "  Website : $siteUrl"
    Write-Log "  API     : $apiUrl/api"
    Write-Log "  Admin   : $siteUrl/admin"

    if (-not $NoBrowser) { Start-Process $siteUrl }
    if ($Notify) { Show-Notification 'Website is running' "$siteUrl  -  opened in your browser." }
} finally {
    $mutex.ReleaseMutex() | Out-Null
    $mutex.Dispose()
}
