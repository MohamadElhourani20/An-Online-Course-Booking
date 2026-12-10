<#
.SYNOPSIS
  Starts the Laravel API with PHP's built-in web server and OPcache enabled (development only).

.DESCRIPTION
  Plain `php artisan serve` on Windows/XAMPP runs without OPcache (it is disabled in the default php.ini), so every
  request re-parses hundreds of framework files. Measured on the reference machine (docs/PERFORMANCE_INVESTIGATION.md):
  GET /api/stats ~0.35 s -> ~0.07 s with OPcache. This script enables OPcache with command-line flags only; it does
  NOT modify php.ini.

  Usage:  .\scripts\serve-dev.ps1 [-Port 8000] [-HostName 127.0.0.1]
#>
param(
    [int]$Port = 8000,
    [string]$HostName = '127.0.0.1'
)

$backend = Split-Path -Parent $PSScriptRoot
$public = Join-Path $backend 'public'
$router = Join-Path $backend 'vendor\laravel\framework\src\Illuminate\Foundation\resources\server.php'

if (-not (Test-Path $router)) { throw "vendor/ not found - run 'composer install' first." }

Set-Location $public   # the router script expects the public directory as working directory

& php `
    -d zend_extension=opcache `
    -d opcache.enable=1 `
    -d opcache.enable_cli=1 `
    -d opcache.memory_consumption=128 `
    -d opcache.max_accelerated_files=10000 `
    -d opcache.validate_timestamps=1 `
    -d opcache.revalidate_freq=2 `
    -d realpath_cache_size=4096K `
    -d realpath_cache_ttl=600 `
    -S "${HostName}:${Port}" -t . $router
