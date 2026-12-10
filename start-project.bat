@echo off
rem One-click start for the For Education project (database check + Laravel API + React site + browser).
rem Needs: XAMPP MariaDB in C:\xampp (or set XAMPP_DIR), PHP, Node.js in PATH. Nothing is reset or deleted.
title For Education - start
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start-project.ps1" %*
if errorlevel 1 (
  echo.
  echo Start failed - see the message above.
  pause
  exit /b 1
)
echo Servers keep running in the background. Use stop-project.bat to stop them.
ping -n 9 127.0.0.1 >nul
