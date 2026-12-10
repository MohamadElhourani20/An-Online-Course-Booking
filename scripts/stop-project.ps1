<#
  Stops ONLY this project's web servers and frees their ports:
    - the Laravel API   (ports 8000..8010)
    - the React site    (ports 4173 and 5173)
  A process is stopped only when it is php.exe / node.exe AND its command line contains this project's folder path.
  Other projects, any other node/php process, and ALL databases are left untouched.
  MariaDB is shared with other projects on this machine, so it is intentionally NOT stopped.

  -Notify   show a Windows notification when finished (used by the hidden desktop shortcut)
#>
param([switch]$Notify)

. (Join-Path $PSScriptRoot 'common.ps1')
Write-Log '== For Education - stopping project servers =='

$stopped = 0

# 1. by port (API range + site ports)
foreach ($port in ($ApiPorts + $SitePorts)) {
    foreach ($procId in (Get-ListenerPids $port)) {
        $proc = Get-ProcInfo $procId
        if (-not $proc) { continue }
        if (Stop-ProjectTree $procId) { $stopped++ }
        else { Write-Log "[skip] port $port is used by $($proc.Name) (PID $procId), which is not part of this project" }
    }
}

# 2. leftovers of this project that no longer listen (e.g. a half-started vite/php), never anything else
Get-CimInstance Win32_Process -Filter "Name='php.exe' OR Name='node.exe'" -ErrorAction SilentlyContinue |
    Where-Object { (Test-ProjectProcess $_) -and $_.CommandLine -match 'server\.php|vite[\\/]bin[\\/]vite\.js' } |
    ForEach-Object { if (Stop-ProjectTree $_.ProcessId) { $stopped++ } }

Clear-State
Start-Sleep -Milliseconds 800

$still = @(($ApiPorts + $SitePorts) | Where-Object { (Get-PortOwner $_) -eq 'project' })
if ($still.Count -gt 0) {
    Write-Log "[warning] project ports still busy: $($still -join ', ')"
    if ($Notify) { Show-Notification 'Website could not be fully stopped' "Ports still busy: $($still -join ', ')" 'Error' }
    exit 1
}

$db = if (Test-PortListening 3306) { 'MariaDB left running (shared with other projects).' } else { 'MariaDB is not running.' }
$msg = if ($stopped -gt 0) { "Website stopped ($stopped process(es)); ports released. $db" } else { "No website servers were running. $db" }
Write-Log $msg
if ($Notify) { Show-Notification 'Website stopped' $msg }
