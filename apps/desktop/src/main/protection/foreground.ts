import type { ForegroundWindow } from "@pomodoro/core/blocking";
import { Effect, Schedule, Stream } from "effect";
import { ChildProcess } from "effect/process";

const script = `
Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public static class CompanionForeground {
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr window, out uint processId);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr window, StringBuilder text, int size);
}
"@
$last = ""
$lastId = -1
$name = ""
while ($true) {
  $window = [CompanionForeground]::GetForegroundWindow()
  $processId = 0
  [void][CompanionForeground]::GetWindowThreadProcessId($window, [ref]$processId)
  $title = New-Object System.Text.StringBuilder 512
  [void][CompanionForeground]::GetWindowText($window, $title, 512)
  if ($processId -ne $lastId) {
    $lastId = $processId
    $name = (Get-Process -Id $processId -ErrorAction SilentlyContinue).ProcessName
  }
  $line = "$name\`t$($title.ToString())"
  if ($line -ne $last) {
    [Console]::Out.WriteLine($line)
    [Console]::Out.Flush()
    $last = $line
  }
  Start-Sleep -Milliseconds 800
}
`;

const parseLine = (line: string): ForegroundWindow => {
  const [process = "", ...title] = line.split("\t");
  return { process, title: title.join("\t") };
};

export const foregroundWindows = Stream.unwrap(
  ChildProcess.make(
    "powershell.exe",
    [
      "-NoProfile",
      "-NonInteractive",
      "-ExecutionPolicy",
      "Bypass",
      "-EncodedCommand",
      Buffer.from(script, "utf16le").toString("base64"),
    ],
    { windowsHide: true, stdin: "ignore", stdout: "pipe", stderr: "ignore" },
  ).pipe(Effect.map((child) => child.stdout)),
).pipe(
  Stream.decodeText,
  Stream.splitLines,
  Stream.map(parseLine),
  Stream.retry(Schedule.exponential("1 second").pipe(Schedule.upTo({ times: 5 }))),
);
