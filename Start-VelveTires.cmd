@echo off
setlocal
cd /d "%~dp0"
set "VELVETIRES_NODE="
if exist "%ProgramFiles%\nodejs\node.exe" set "VELVETIRES_NODE=%ProgramFiles%\nodejs\node.exe"
if not defined VELVETIRES_NODE for /f "delims=" %%N in ('"%SystemRoot%\System32\where.exe" node.exe 2^>nul') do if not defined VELVETIRES_NODE set "VELVETIRES_NODE=%%N"
if not defined VELVETIRES_NODE (
  echo VelveTires needs Node.js 22.12 or newer to serve its local game files.
  echo Install Node.js from https://nodejs.org/ and then reopen this launcher.
  pause
  exit /b 1
)
"%VELVETIRES_NODE%" server.mjs %*
if errorlevel 1 pause
