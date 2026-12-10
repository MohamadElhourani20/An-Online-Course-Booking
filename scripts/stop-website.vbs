' Desktop shortcut target: runs stop-project.ps1 with NO visible window, then shows a "Website stopped" notification.
Set fso = CreateObject("Scripting.FileSystemObject")
root = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName))
cmd = "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File """ & root & "\scripts\stop-project.ps1"" -Notify"
CreateObject("WScript.Shell").Run cmd, 0, False
