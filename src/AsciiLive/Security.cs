using System.Runtime.InteropServices;

// Windows-Funktionen nur aus System32 laden, nie aus dem Programm- oder Arbeitsordner
[assembly: DefaultDllImportSearchPaths(DllImportSearchPath.System32)]
