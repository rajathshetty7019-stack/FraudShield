@echo off
title FraudShield Frontend
cd /d "%~dp0"
call venv\Scripts\activate.bat
start "" http://127.0.0.1:5500/index.html
python -m http.server 5500 --bind 127.0.0.1 --directory frontend
pause