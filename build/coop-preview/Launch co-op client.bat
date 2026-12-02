@echo off
setlocal
set "ROOT=%~dp0"
set "SLOT=%~1"
if not defined SLOT set "SLOT=1"
if not "%SLOT%"=="1" if not "%SLOT%"=="2" (
  echo Choose client 1 or 2.
  exit /b 2
)
set "PORTABLE_EXECUTABLE_DIR=%ROOT%test-state\client-%SLOT%"
set "MODS=%PORTABLE_EXECUTABLE_DIR%\SaveData\mods"
if not exist "%MODS%\host" mkdir "%MODS%\host" || exit /b 1
copy /y "%ROOT%test-mods\*.js" "%MODS%\" >nul || exit /b 1
copy /y "%ROOT%test-mods\host\*.js" "%MODS%\host\" >nul || exit /b 1
start "" "%ROOT%wrapper\Sunny Bay Heroes.exe" --coop --no-update
