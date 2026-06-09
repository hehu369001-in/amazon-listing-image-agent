@echo off
setlocal
cd /d "%~dp0"
title Amazon Image Prompt Agent Dashboard

set "PROJECT_DIR=%~dp0"
set "LOG_FILE=%PROJECT_DIR%startup-diagnostics.log"
set "BUNDLED_NODE=%PROJECT_DIR%runtime\node"
set "NODE_EXE="
set "NPM_CMD="

> "%LOG_FILE%" echo Amazon Image Prompt Agent startup log
>> "%LOG_FILE%" echo Project folder: %PROJECT_DIR%
>> "%LOG_FILE%" echo Started at: %DATE% %TIME%
>> "%LOG_FILE%" echo.

echo ========================================
echo Amazon Image Prompt Agent MVP
echo ========================================
echo This window stays open for diagnostics.
echo Startup log: %LOG_FILE%
echo.

if not exist "package.json" (
  echo [ERROR] package.json was not found.
  >> "%LOG_FILE%" echo [ERROR] package.json was not found.
  echo Please run this file from the project root folder.
  echo Current folder: %cd%
  goto fail
)

if exist "%BUNDLED_NODE%\node.exe" if exist "%BUNDLED_NODE%\npm.cmd" (
  set "NODE_EXE=%BUNDLED_NODE%\node.exe"
  set "NPM_CMD=%BUNDLED_NODE%\npm.cmd"
  set "PATH=%BUNDLED_NODE%;%PATH%"
  echo Runtime: bundled Node.js
  >> "%LOG_FILE%" echo Runtime: bundled Node.js
) else (
  where node >nul 2>nul
  if errorlevel 1 (
    echo [ERROR] Node.js was not found.
    >> "%LOG_FILE%" echo [ERROR] Node.js was not found and bundled runtime is missing.
    echo Bundled runtime is missing: runtime\node\node.exe
    goto fail
  )

  where npm.cmd >nul 2>nul
  if errorlevel 1 (
    echo [ERROR] npm.cmd was not found.
    >> "%LOG_FILE%" echo [ERROR] npm.cmd was not found.
    goto fail
  )

  set "NODE_EXE=node"
  set "NPM_CMD=npm.cmd"
  echo Runtime: system Node.js
  >> "%LOG_FILE%" echo Runtime: system Node.js
)

echo.
echo [1/3] Node.js version:
"%NODE_EXE%" --version
"%NODE_EXE%" --version >> "%LOG_FILE%" 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js failed to run.
  >> "%LOG_FILE%" echo [ERROR] Node.js failed to run.
  goto fail
)
echo.

if not exist "node_modules" (
  echo [2/3] node_modules not found. Installing project dependencies...
  echo This step needs internet access and may take several minutes.
  >> "%LOG_FILE%" echo [INFO] node_modules not found. Running npm ci.
  call "%NPM_CMD%" ci >> "%LOG_FILE%" 2>&1
  if errorlevel 1 (
    echo.
    echo [ERROR] Dependency installation failed.
    echo See startup-diagnostics.log in this folder.
    >> "%LOG_FILE%" echo [ERROR] Dependency installation failed.
    goto fail
  )
) else (
  echo [2/3] node_modules found. Skipping dependency installation.
  >> "%LOG_FILE%" echo [INFO] node_modules found. Skipping dependency installation.
)

echo.
echo [3/3] Starting dashboard...
echo Local URL: http://localhost:3001
echo Network URL will be shown below if available.
echo.
echo Keep this window open while using the dashboard.
echo Close this window to stop the dashboard service.
echo.
>> "%LOG_FILE%" echo [INFO] Starting dashboard.

start "" cmd /c "timeout /t 5 >nul && start http://localhost:3001"
call "%NPM_CMD%" run dashboard
set "EXIT_CODE=%ERRORLEVEL%"
>> "%LOG_FILE%" echo Dashboard process exited at: %DATE% %TIME% with code %EXIT_CODE%.

echo.
echo Dashboard process exited with code %EXIT_CODE%.
echo Startup log: %LOG_FILE%
goto end

:fail
echo.
echo Startup failed. This window is intentionally left open.
echo Please send startup-diagnostics.log to the maintainer if you need help.
echo Startup log: %LOG_FILE%
>> "%LOG_FILE%" echo [ERROR] Startup failed at: %DATE% %TIME%

:end
echo.
echo Press any key to close this window.
pause >nul
