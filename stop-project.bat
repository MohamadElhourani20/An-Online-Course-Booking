@echo off
rem Stops only this project's web servers (API on 8000, site on 4173/5173). MariaDB and databases stay untouched.
title For Education - stop
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\stop-project.ps1"
echo.
pause
