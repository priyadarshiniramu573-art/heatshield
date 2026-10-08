Set WshShell = CreateObject("WScript.Shell")
' Run HeatShield backend as a hidden background process completely detached from Antigravity
WshShell.Run "cmd /c cd /d C:\Users\Priya\Desktop\heatshield\backend && python -m uvicorn main:app --host 0.0.0.0 --port 8000", 0, False
' Open the app in the default web browser after 2 seconds
WScript.Sleep 2000
WshShell.Run "http://localhost:8000"
