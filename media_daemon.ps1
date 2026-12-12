# Persistent Media & SMTC Bridge Daemon for Windows Dynamic Island
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTaskGeneric = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { 
    $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' 
}[0]

Function Await($WinRtTask, $ResultType) {
    if (-not $WinRtTask) { return $null }
    try {
        $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
        $netTask = $asTask.Invoke($null, @($WinRtTask))
        if ($netTask.Wait(800)) {
            return $netTask.Result
        }
        return $null
    } catch {
        return $null
    }
}

[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media, ContentType = WindowsRuntime] | Out-Null
[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties, Windows.Media, ContentType = WindowsRuntime] | Out-Null
[Windows.Storage.Streams.IRandomAccessStreamWithContentType, Windows.Storage.Streams, ContentType = WindowsRuntime] | Out-Null

# Virtual key helper and Active Window tracker using user32.dll
$csharpHelper = @"
using System;
using System.Text;
using System.Runtime.InteropServices;
using System.Diagnostics;

public class WinHelper {
    [DllImport("user32.dll")]
    public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);
    public const int KEYEVENTF_EXTENDEDKEY = 0x1;
    public const int KEYEVENTF_KEYUP = 0x2;
    public const byte VK_MEDIA_NEXT_TRACK = 0xB0;
    public const byte VK_MEDIA_PREV_TRACK = 0xB1;
    public const byte VK_MEDIA_STOP = 0xB2;
    public const byte VK_MEDIA_PLAY_PAUSE = 0xB3;
    public const byte VK_VOLUME_MUTE = 0xAD;
    public const byte VK_VOLUME_DOWN = 0xAE;
    public const byte VK_VOLUME_UP = 0xAF;

    public static void SendMediaKey(byte vk) {
        keybd_event(vk, 0, KEYEVENTF_EXTENDEDKEY, UIntPtr.Zero);
        keybd_event(vk, 0, KEYEVENTF_EXTENDEDKEY | KEYEVENTF_KEYUP, UIntPtr.Zero);
    }

    [DllImport("user32.dll")]
    public static extern IntPtr GetForegroundWindow();

    [DllImport("user32.dll")]
    public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);

    [DllImport("user32.dll")]
    public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint processId);

    [DllImport("user32.dll")]
    public static extern int GetClassName(IntPtr hWnd, StringBuilder text, int count);

    public static string GetActiveProcessName() {
        try {
            IntPtr hwnd = GetForegroundWindow();
            if (hwnd == IntPtr.Zero) return "";
            uint pid = 0;
            GetWindowThreadProcessId(hwnd, out pid);
            if (pid == 0) return "";
            Process p = Process.GetProcessById((int)pid);
            return p != null ? p.ProcessName.ToLower() : "";
        } catch {
            return "";
        }
    }

    public static string GetActiveWindowTitle() {
        try {
            IntPtr hwnd = GetForegroundWindow();
            if (hwnd == IntPtr.Zero) return "";
            StringBuilder sb = new StringBuilder(512);
            GetWindowText(hwnd, sb, 512);
            return sb.ToString();
        } catch {
            return "";
        }
    }

    public static string GetActiveClassName() {
        try {
            IntPtr hwnd = GetForegroundWindow();
            if (hwnd == IntPtr.Zero) return "";
            StringBuilder sb = new StringBuilder(256);
            GetClassName(hwnd, sb, 256);
            return sb.ToString();
        } catch {
            return "";
        }
    }
}
"@
Add-Type -TypeDefinition $csharpHelper -Language CSharp

$asyncOp = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()
$manager = Await $asyncOp ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])

$script:lastThumbKey = ""
$script:cachedThumbDataUrl = ""

Function Get-BestMediaSession($mgr) {
    if (-not $mgr) { return $null }
    try {
        $curr = $mgr.GetCurrentSession()
        if ($curr) {
            $cInfo = $curr.GetPlaybackInfo()
            if ($cInfo -and $cInfo.PlaybackStatus.ToString() -eq "Playing") {
                return $curr
            }
        }
        # If current session isn't Playing, look across all sessions for an active Playing one (e.g. YouTube)
        $all = $mgr.GetSessions()
        foreach ($s in $all) {
            $sInfo = $s.GetPlaybackInfo()
            if ($sInfo -and $sInfo.PlaybackStatus.ToString() -eq "Playing") {
                return $s
            }
        }
        return $curr
    } catch {
        return $null
    }
}

Function Get-ThumbnailDataUrl($thumbRef) {
    if (-not $thumbRef) { return "" }
    try {
        $streamOp = $thumbRef.OpenReadAsync()
        $winrtStream = Await $streamOp ([Windows.Storage.Streams.IRandomAccessStreamWithContentType])
        if (-not $winrtStream) { return "" }
        $size = [int]$winrtStream.Size
        if ($size -le 0 -or $size -gt 650000) {
            try { $winrtStream.Dispose() } catch {}
            return ""
        }
        $contentType = if ($winrtStream.ContentType -and $winrtStream.ContentType -like "image/*") { $winrtStream.ContentType } else { "image/png" }
        $netStream = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($winrtStream)
        $ms = New-Object System.IO.MemoryStream
        $netStream.CopyTo($ms)
        $bytes = $ms.ToArray()
        $ms.Dispose()
        $netStream.Dispose()
        try { $winrtStream.Dispose() } catch {}
        if ($bytes.Length -le 0) { return "" }
        return ("data:" + $contentType + ";base64," + [Convert]::ToBase64String($bytes))
    } catch {
        return ""
    }
}

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
[Console]::WriteLine("READY")

while ($true) {
    $line = [Console]::ReadLine()
    if ($null -eq $line -or $line -eq "exit") { break }
    
    $trimmed = $line.Trim()
    $parts = $trimmed -split ":", 2
    $action = $parts[0].ToLower()
    $param = if ($parts.Length -gt 1) { $parts[1] } else { $null }

    try {
        $session = Get-BestMediaSession $manager
        if (-not $session -and $manager) {
            try {
                $newOp = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()
                $manager = Await $newOp ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
                $session = Get-BestMediaSession $manager
            } catch {}
        }

        switch ($action) {
            "playpause" {
                $handled = $false
                if ($session) {
                    try {
                        $op = $session.TryTogglePlayPauseAsync()
                        $handled = [bool](Await $op ([bool]))
                    } catch {}
                }
                if (-not $handled) {
                    [WinHelper]::SendMediaKey([WinHelper]::VK_MEDIA_PLAY_PAUSE)
                }
            }
            "next" {
                $handled = $false
                if ($session) {
                    try {
                        $op = $session.TrySkipNextAsync()
                        $handled = [bool](Await $op ([bool]))
                    } catch {}
                }
                if (-not $handled) {
                    [WinHelper]::SendMediaKey([WinHelper]::VK_MEDIA_NEXT_TRACK)
                }
            }
            "prev" {
                $handled = $false
                if ($session) {
                    try {
                        $op = $session.TrySkipPreviousAsync()
                        $handled = [bool](Await $op ([bool]))
                    } catch {}
                }
                if (-not $handled) {
                    [WinHelper]::SendMediaKey([WinHelper]::VK_MEDIA_PREV_TRACK)
                }
            }
            "volup" {
                [WinHelper]::SendMediaKey([WinHelper]::VK_VOLUME_UP)
            }
            "voldown" {
                [WinHelper]::SendMediaKey([WinHelper]::VK_VOLUME_DOWN)
            }
            "mute" {
                [WinHelper]::SendMediaKey([WinHelper]::VK_VOLUME_MUTE)
            }
            "seek" {
                if ($session -and $param) {
                    try {
                        $secs = [double]$param
                        $tlNow = $session.GetTimelineProperties()
                        $baseTicks = if ($tlNow) { $tlNow.StartTime.Ticks } else { 0 }
                        $ticks = $baseTicks + [long]($secs * 10000000)
                        $seekOp = $session.TryChangePlaybackPositionAsync($ticks)
                        $null = Await $seekOp ([bool])
                    } catch {}
                }
            }
        }

        # Foreground window & Desktop detection
        $fgProc = [WinHelper]::GetActiveProcessName()
        $fgTitle = [WinHelper]::GetActiveWindowTitle()
        $fgClass = [WinHelper]::GetActiveClassName()

        # Desktop is active if explorer is focused with Progman/WorkerW/Taskbar class or title Program Manager, or if no window is focused
        $isDesktop = ($fgProc -eq "explorer" -and ($fgClass -eq "Progman" -or $fgClass -eq "WorkerW" -or $fgTitle -eq "Program Manager" -or $fgClass -eq "Shell_TrayWnd" -or $fgClass -eq "Shell_SecondaryTrayWnd")) -or ($fgProc -eq "") -or ($fgProc -like "*robo*island*")
        $isBrowser = [bool]($fgProc -match "(chrome|msedge|brave|firefox|opera|vivaldi|arc|zen|waterfox)")
        $isYouTube = [bool]($fgTitle -like "*YouTube*" -or $fgTitle -like "*youtube.com*")
        $isVideoApp = [bool]($fgProc -match "(vlc|potplayer|mpv|netflix|wmplayer|movies.*tv|kmplayer)")

        # Re-evaluate session state
        $session = Get-BestMediaSession $manager
        
        if ($session) {
            $propsAsync = $session.TryGetMediaPropertiesAsync()
            $props = Await $propsAsync ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
            $info = $session.GetPlaybackInfo()
            $timeline = $session.GetTimelineProperties()

            $titleStr = if ($props -and $props.Title) { $props.Title } else { "" }
            $artistStr = if ($props -and $props.Artist) { $props.Artist } else { "" }
            $srcStr = if ($session.SourceAppUserModelId) { $session.SourceAppUserModelId } else { "" }
            $trackKey = "$srcStr|$titleStr|$artistStr"

            # Extract Thumbnail once per track (retrying until non-empty!)
            $thumbPayload = "__KEEP__"
            if ($trackKey -ne $script:lastThumbKey) {
                $script:lastThumbKey = $trackKey
                $script:cachedThumbDataUrl = ""
                $thumbPayload = ""
            }
            if ($script:cachedThumbDataUrl -eq "" -and $props -and $props.Thumbnail) {
                $dataUrl = Get-ThumbnailDataUrl $props.Thumbnail
                if ($dataUrl -ne "") {
                    $script:cachedThumbDataUrl = $dataUrl
                    $thumbPayload = $dataUrl
                }
            }

            $dur = 0
            $pos = 0
            $timelineValid = $false
            if ($timeline) {
                $startSec = $timeline.StartTime.TotalSeconds
                $endSec = $timeline.EndTime.TotalSeconds
                $maxSeekSec = $timeline.MaxSeekTime.TotalSeconds

                if ($endSec -gt $startSec) {
                    $dur = [Math]::Round($endSec - $startSec, 1)
                } elseif ($maxSeekSec -gt $startSec) {
                    $dur = [Math]::Round($maxSeekSec - $startSec, 1)
                }

                $rawPos = [Math]::Max(0, $timeline.Position.TotalSeconds - $startSec)
                $hasValidUpdate = ($timeline.LastUpdatedTime -and $timeline.LastUpdatedTime.Year -gt 1900)
                $timelineValid = [bool]($dur -gt 0 -or $rawPos -gt 0 -or $hasValidUpdate)

                $pos = $rawPos
                if ($info -and $info.PlaybackStatus.ToString() -eq "Playing" -and $hasValidUpdate) {
                    try {
                        $elapsed = ([DateTimeOffset]::UtcNow - $timeline.LastUpdatedTime).TotalSeconds
                        if ($elapsed -gt 0 -and $elapsed -lt 86400) {
                            $pos += $elapsed
                        }
                    } catch {}
                }
                if ($dur -gt 0 -and $pos -gt $dur) {
                    $pos = $dur
                }
                $pos = [Math]::Round([Math]::Max(0, $pos), 1)
            }

            $res = @{
                success = $true
                title = $titleStr
                artist = $artistStr
                albumTitle = if ($props) { $props.AlbumTitle } else { "" }
                source = $srcStr
                status = if ($info) { $info.PlaybackStatus.ToString() } else { "Unknown" }
                position = $pos
                duration = $dur
                timelineValid = $timelineValid
                thumbnail = $thumbPayload
                trackKey = $trackKey
                fgProcess = $fgProc
                fgTitle = $fgTitle
                isDesktop = [bool]$isDesktop
                isBrowser = [bool]$isBrowser
                isYouTube = [bool]$isYouTube
                isVideoApp = [bool]$isVideoApp
            }
            [Console]::WriteLine(($res | ConvertTo-Json -Compress))
        } else {
            $script:lastThumbKey = ""
            $script:cachedThumbDataUrl = ""
            $res = @{
                success = $false
                message = "No active media session"
                status = "Stopped"
                thumbnail = ""
                fgProcess = $fgProc
                fgTitle = $fgTitle
                isDesktop = [bool]$isDesktop
                isBrowser = [bool]$isBrowser
                isYouTube = [bool]$isYouTube
                isVideoApp = [bool]$isVideoApp
            }
            [Console]::WriteLine(($res | ConvertTo-Json -Compress))
        }
    } catch {
        $res = @{
            success = $false
            error = $_.Exception.Message
        }
        [Console]::WriteLine(($res | ConvertTo-Json -Compress))
    }
}
