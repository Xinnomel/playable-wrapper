@echo off
setlocal
set "ROOT=%~dp0"
where node >nul 2>&1 || (
  echo Install Node.js before starting the private relay.
  pause
  exit /b 1
)
if not exist "%ROOT%test-state\server" mkdir "%ROOT%test-state\server" || exit /b 1
if not defined RELAY_COOP_SAVE set "RELAY_COOP_SAVE=%ROOT%test-state\server\checkpoint.json"
if not defined RELAY_COOP_HOST_TOKEN (
  if not exist "%ROOT%test-state\server\host-token" (
    node -e "console.log(require('node:crypto').randomBytes(24).toString('hex'))" > "%ROOT%test-state\server\host-token"
    if errorlevel 1 exit /b 1
  )
  set /p RELAY_COOP_HOST_TOKEN=<"%ROOT%test-state\server\host-token"
)
echo Enter this token when /coop host asks for it:
echo %RELAY_COOP_HOST_TOKEN%
node "%ROOT%relay\server.js" %*
pause
