Option Explicit
Dim fso, shell, folder, logFile, cmd
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
folder = fso.GetParentFolderName(WScript.ScriptFullName)
logFile = folder & "\prelaunch-diagnostics.log"

Dim stream
Set stream = fso.OpenTextFile(logFile, 2, True)
stream.WriteLine "Amazon Image Prompt Agent prelaunch log"
stream.WriteLine "Folder: " & folder
stream.WriteLine "Time: " & Now
stream.WriteLine "Launcher: START-DASHBOARD.vbs"
stream.WriteLine "Command: cmd.exe /d /k call start-dashboard.cmd"
stream.Close

shell.CurrentDirectory = folder
cmd = "cmd.exe /d /k call start-dashboard.cmd"
shell.Run cmd, 1, False
