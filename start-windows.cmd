@echo off
setlocal
cd /d "%~dp0" || exit /b 1
where node >nul 2>nul || goto missing
where npm.cmd >nul 2>nul || goto missing
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 22 ? 0 : 1)" || goto missing
if not exist ".env" copy /-Y ".env.example" ".env" >nul
if not exist "dist\web.js" goto setup
if not exist "src\widgets\out\index.html" goto setup
if not exist "node_modules\@nitrostack\core" goto setup
goto launch
:setup
call npm.cmd run setup || goto failed
:launch
echo Open the local address printed below. Keep this window open.
call npm.cmd run web || goto failed
exit /b 0
:missing
echo Install Node.js 24 with npm and try again.
:failed
echo GapFinder could not start. See the error above.
pause
exit /b 1
