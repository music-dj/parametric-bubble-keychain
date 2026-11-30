@echo off
cd /d "%~dp0"
if exist "node_modules\electron\dist\electron.exe" (
  "node_modules\electron\dist\electron.exe" "."
  exit /b
)
echo Run npm install in this folder first, then start this file again.
pause
