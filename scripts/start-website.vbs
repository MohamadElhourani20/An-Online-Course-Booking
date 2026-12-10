' Desktop shortcut target: runs start-project.ps1 with NO visible window (window style 0), then shows a notification.
Set fso = CreateObject("Scripting.FileSystemObject")
root = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName))
cmd = "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File """ & root & "\scripts\start-project.ps1"" -Notify"
CreateObject("WScript.Shell").Run cmd, 0, False
