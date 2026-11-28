@echo off
rem Downloads a web game's files into the "game" folder.
rem Usage:  fetch-game.bat "https://<host>/.../index.html"      (or double-click and paste the URL)
setlocal
where node >nul 2>nul || (echo Node.js is required. Get it from https://nodejs.org & exit /b 1)
if "%~1"=="" (
  set /p GAME_URL=Paste the URL of the game's index.html: 
  node "%~dp0fetch-game.js" "%GAME_URL%"
  pause
) else (
  node "%~dp0fetch-game.js" %*
)
