<#
  Creates the two desktop shortcuts (and the green / red icons they use):
    "Start Website"  - green icon, starts MariaDB (if needed), the API and the site, opens the browser
    "Stop Website"   - red icon, stops this project's servers only
  Both run without any console window. Re-running this script just refreshes the shortcuts.
#>
Add-Type -AssemblyName System.Drawing

$iconDir = Join-Path $PSScriptRoot 'icons'
New-Item -ItemType Directory -Force -Path $iconDir | Out-Null

function New-IconBitmap([int]$Size, [string]$Kind, [System.Drawing.Color]$Fill) {
    $bmp = New-Object System.Drawing.Bitmap($Size, $Size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = 'AntiAlias'
    $g.Clear([System.Drawing.Color]::Transparent)
    $pad = [Math]::Max(1, [int]($Size * 0.04))
    $g.FillEllipse((New-Object System.Drawing.SolidBrush($Fill)), $pad, $pad, $Size - 2 * $pad, $Size - 2 * $pad)
    $white = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
    if ($Kind -eq 'play') {
        $pts = @(
            (New-Object System.Drawing.PointF([single]($Size * 0.38), [single]($Size * 0.28))),
            (New-Object System.Drawing.PointF([single]($Size * 0.38), [single]($Size * 0.72))),
            (New-Object System.Drawing.PointF([single]($Size * 0.76), [single]($Size * 0.50)))
        )
        $g.FillPolygon($white, $pts)
    } else {
        $s = $Size * 0.34
        $g.FillRectangle($white, [single](($Size - $s) / 2), [single](($Size - $s) / 2), [single]$s, [single]$s)
    }
    $g.Dispose()
    return $bmp
}

# 32-bit BMP (DIB) payload of an .ico entry: BITMAPINFOHEADER + bottom-up BGRA pixels + empty AND mask.
function Get-IconDib([System.Drawing.Bitmap]$Bmp) {
    $size = $Bmp.Width
    $ms = New-Object System.IO.MemoryStream
    $w = New-Object System.IO.BinaryWriter($ms)
    $w.Write([uint32]40); $w.Write([int32]$size); $w.Write([int32]($size * 2))
    $w.Write([uint16]1); $w.Write([uint16]32); $w.Write([uint32]0)
    $w.Write([uint32]($size * $size * 4)); $w.Write([int32]0); $w.Write([int32]0); $w.Write([uint32]0); $w.Write([uint32]0)
    for ($y = $size - 1; $y -ge 0; $y--) {
        for ($x = 0; $x -lt $size; $x++) {
            $c = $Bmp.GetPixel($x, $y)
            $w.Write([byte]$c.B); $w.Write([byte]$c.G); $w.Write([byte]$c.R); $w.Write([byte]$c.A)
        }
    }
    $maskRow = [int]([Math]::Ceiling($size / 32.0) * 4)
    $w.Write((New-Object byte[] ($maskRow * $size)))
    $w.Flush()
    return , $ms.ToArray()
}

# Writes a multi-size .ico: BMP entries for 16..128 px (readable by every Windows component and by .NET's
# System.Drawing.Icon) and one PNG entry for 256 px.
function Save-Icon([string]$Path, [string]$Kind, [System.Drawing.Color]$Fill) {
    $sizes = 16, 24, 32, 48, 64, 128, 256
    $entries = foreach ($s in $sizes) {
        $bmp = New-IconBitmap $s $Kind $Fill
        if ($s -ge 256) {
            $ms = New-Object System.IO.MemoryStream
            $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
            $data = $ms.ToArray()
        } else {
            $data = Get-IconDib $bmp
        }
        $bmp.Dispose()
        , $data
    }
    $out = New-Object System.IO.MemoryStream
    $w = New-Object System.IO.BinaryWriter($out)
    $w.Write([uint16]0); $w.Write([uint16]1); $w.Write([uint16]$sizes.Count)
    $offset = 6 + 16 * $sizes.Count
    for ($i = 0; $i -lt $sizes.Count; $i++) {
        $dim = if ($sizes[$i] -ge 256) { 0 } else { $sizes[$i] }
        $w.Write([byte]$dim); $w.Write([byte]$dim); $w.Write([byte]0); $w.Write([byte]0)
        $w.Write([uint16]1); $w.Write([uint16]32)
        $w.Write([uint32]$entries[$i].Length); $w.Write([uint32]$offset)
        $offset += $entries[$i].Length
    }
    foreach ($e in $entries) { $w.Write($e) }
    $w.Flush()
    [System.IO.File]::WriteAllBytes($Path, $out.ToArray())
}

$green = [System.Drawing.Color]::FromArgb(255, 34, 160, 70)
$red = [System.Drawing.Color]::FromArgb(255, 211, 47, 47)
Save-Icon (Join-Path $iconDir 'start-green.ico') 'play' $green
Save-Icon (Join-Path $iconDir 'stop-red.ico') 'stop' $red

$desktop = [Environment]::GetFolderPath('Desktop')
$shell = New-Object -ComObject WScript.Shell
$wscript = Join-Path $env:WINDIR 'System32\wscript.exe'
$root = Split-Path -Parent $PSScriptRoot

function New-Shortcut([string]$Name, [string]$Vbs, [string]$Icon, [string]$Description) {
    $lnk = $shell.CreateShortcut((Join-Path $desktop "$Name.lnk"))
    $lnk.TargetPath = $wscript
    $lnk.Arguments = "`"$(Join-Path $PSScriptRoot $Vbs)`""
    $lnk.WorkingDirectory = $root
    $lnk.IconLocation = "$(Join-Path $iconDir $Icon),0"
    $lnk.WindowStyle = 7   # minimised; wscript itself shows nothing anyway
    $lnk.Description = $Description
    $lnk.Save()
    Write-Host "created: $(Join-Path $desktop "$Name.lnk")"
}

New-Shortcut 'Start Website' 'start-website.vbs' 'start-green.ico' 'Start the For Education website (MariaDB, API, site) and open it in the browser'
New-Shortcut 'Stop Website' 'stop-website.vbs' 'stop-red.ico' 'Stop the For Education website servers (databases are left running)'
