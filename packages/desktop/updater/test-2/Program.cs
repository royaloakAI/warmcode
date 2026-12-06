using System.Diagnostics;

internal static class Program
{
    private static void Main()
    {
        Process.Start(new ProcessStartInfo
        {
            FileName = "cmd.exe",
            Arguments = "/k \"title WarmCode Updater Test 2 && echo Updater test 2\"",
            UseShellExecute = true,
            WindowStyle = ProcessWindowStyle.Normal,
        });
    }
}
