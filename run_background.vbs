Set Fso = CreateObject("Scripting.FileSystemObject")
Set WshShell = CreateObject("WScript.Shell")
BaseDir = Fso.GetParentFolderName(WScript.ScriptFullName)
BackendDir = Fso.BuildPath(BaseDir, "backend")

' Run HeatShield backend as a hidden background process using dynamic path
WshShell.CurrentDirectory = BackendDir
WshShell.Run "python -m uvicorn main:app --host 0.0.0.0 --port 8000", 0, False

' Open the app in the default web browser after 3 seconds
WScript.Sleep 3000
WshShell.Run "http://localhost:8000"
