using System;
using System.Diagnostics;

internal static class Program
{
    private static void Main()
    {
        Process.Start(new ProcessStartInfo
        {
            FileName = "cmd.exe",
            Arguments = "/k \"title WarmCode Updater && echo Updater working\"",
            UseShellExecute = true,
            WindowStyle = ProcessWindowStyle.Normal,
        });
    }
}
