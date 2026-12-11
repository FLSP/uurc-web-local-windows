@echo off
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath $env:ComSpec -ArgumentList '/c npm run dev' -WorkingDirectory '%~dp0' -WindowStyle Hidden"
