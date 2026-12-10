# Shared helpers for start-project.ps1 / stop-project.ps1 (dot-sourced; not meant to be run directly).

$script:Root = Split-Path -Parent $PSScriptRoot
$script:RunDir = Join-Path $script:Root '.run'
$script:StateFile = Join-Path $script:RunDir 'state.json'
$script:LogFile = Join-Path $script:RunDir 'launcher.log'

# Candidate ports. The SPA origin must be listed in backend\.env SANCTUM_STATEFUL_DOMAINS (4173 and 5173 are).
$script:ApiPorts = 8000..8010
$script:SitePorts = 4173, 5173

function Write-Log([string]$Message) {
    if (-not (Test-Path $script:RunDir)) { New-Item -ItemType Directory -Path $script:RunDir | Out-Null }
    Add-Content -Path $script:LogFile -Value ("{0:yyyy-MM-dd HH:mm:ss}  {1}" -f (Get-Date), $Message)
    Write-Host $Message
}

function Show-Notification([string]$Title, [string]$Message, [string]$Kind = 'Info') {
    # Windows balloon/toast notification; never blocks the caller for long and never throws.
    try {
        Add-Type -AssemblyName System.Windows.Forms, System.Drawing
        $icon = New-Object System.Windows.Forms.NotifyIcon
        $custom = if ($Kind -eq 'Error') { 'stop-red.ico' } elseif ($Title -match 'stopped') { 'stop-red.ico' } else { 'start-green.ico' }
        $path = Join-Path $PSScriptRoot "icons\$custom"
        $icon.Icon = [System.Drawing.SystemIcons]::Information
        try { if (Test-Path $path) { $icon.Icon = New-Object System.Drawing.Icon($path, 32, 32) } } catch { }
        $icon.Visible = $true
        $tip = if ($Kind -eq 'Error') { 'Error' } else { 'Info' }
        $icon.ShowBalloonTip(6000, $Title, $Message, $tip)
        Start-Sleep -Seconds 6
        $icon.Visible = $false
        $icon.Dispose()
    } catch { Write-Log "notification failed: $($_.Exception.Message)" }
}

function Get-ListenerPids([int]$Port) {
    @(Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue |
        Select-Object -ExpandProperty OwningProcess -Unique)
}

function Test-PortListening([int]$Port) { (Get-ListenerPids $Port).Count -gt 0 }

function Get-ProcInfo([int]$ProcessId) {
    Get-CimInstance Win32_Process -Filter "ProcessId=$ProcessId" -ErrorAction SilentlyContinue
}

# A process belongs to THIS project when it is php/node and its command line contains the project folder.
function Test-ProjectProcess($Proc) {
    [bool]($Proc -and ($Proc.Name -in @('php.exe', 'node.exe')) -and $Proc.CommandLine -and $Proc.CommandLine.Contains($script:Root))
}

# Returns: 'free' | 'project' | 'foreign' for a TCP port.
function Get-PortOwner([int]$Port) {
    $pids = Get-ListenerPids $Port
    if ($pids.Count -eq 0) { return 'free' }
    foreach ($p in $pids) { if (Test-ProjectProcess (Get-ProcInfo $p)) { return 'project' } }
    return 'foreign'
}

function Read-State {
    if (Test-Path $script:StateFile) { try { return Get-Content $script:StateFile -Raw | ConvertFrom-Json } catch { } }
    return $null
}

function Save-State($Api, $Site) {
    if (-not (Test-Path $script:RunDir)) { New-Item -ItemType Directory -Path $script:RunDir | Out-Null }
    @{ apiPort = $Api; sitePort = $Site; savedAt = (Get-Date).ToString('s') } | ConvertTo-Json | Set-Content $script:StateFile
}

function Clear-State { Remove-Item $script:StateFile -ErrorAction SilentlyContinue }

function Wait-Url([string]$Url, [int]$Seconds = 60) {
    $until = (Get-Date).AddSeconds($Seconds)
    while ((Get-Date) -lt $until) {
        try { if ((Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 5).StatusCode -lt 500) { return $true } } catch { }
        Start-Sleep -Milliseconds 700
    }
    return $false
}

function Wait-Port([int]$Port, [int]$Seconds = 30) {
    $until = (Get-Date).AddSeconds($Seconds)
    while ((Get-Date) -lt $until) { if (Test-PortListening $Port) { return $true }; Start-Sleep -Milliseconds 400 }
    return $false
}

# Stops one project process tree. Returns $true when something was stopped.
function Stop-ProjectTree([int]$ProcessId) {
    $proc = Get-ProcInfo $ProcessId
    if (-not (Test-ProjectProcess $proc)) { return $false }
    & taskkill.exe /PID $ProcessId /T /F 2>&1 | Out-Null
    Write-Log "stopped $($proc.Name) PID $ProcessId"
    return $true
}
