@echo off
title Mirage Arena Fight Editor
where py >nul 2>nul && (py -3 "%~dp0editor.py" & goto end)
where python >nul 2>nul && (python "%~dp0editor.py" & goto end)
echo It needs Python 3.8 or later: https://www.python.org/downloads/
echo Install it with "Add python.exe to PATH" ticked, and open this again.
:end
if errorlevel 1 pause
