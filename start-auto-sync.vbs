Set WshShell = CreateObject("WScript.Shell")
WshShell.CurrentDirectory = "D:\NewYear2027"
WshShell.Run "node sync-db.js --watch", 0, False
