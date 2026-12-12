# Persistent Hardware, Power Wattage, Wi-Fi, Earbuds & Bluetooth Telemetry Daemon
Add-Type -AssemblyName System.Runtime.WindowsRuntime
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Management

$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
})[0]

Function Await($WinRtTask, $ResultType) {
    if (-not $WinRtTask) { return $null }
    try {
        $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
        $netTask = $asTask.Invoke($null, @($WinRtTask))
        if ($netTask.Wait(800)) { return $netTask.Result }
        return $null
    } catch { return $null }
}

[Windows.Media.Devices.MediaDevice, Windows.Media, ContentType = WindowsRuntime] | Out-Null
[Windows.Devices.Enumeration.DeviceInformation, Windows.Devices.Enumeration, ContentType = WindowsRuntime] | Out-Null

$hwCSharp = @'
using System;
using System.Collections.Generic;
using System.Management;
using System.Runtime.InteropServices;
using System.Text;
using System.Windows.Forms;

public class DeviceTelemetryHelper {
    // --- POWER & WATTAGE ---
    public static void GetPowerInfo(out bool powerOnline, out bool charging, out int percent, out double chargeWatts, out double dischargeWatts, out double voltageV) {
        powerOnline = false;
        charging = false;
        percent = 100;
        chargeWatts = 0;
        dischargeWatts = 0;
        voltageV = 0;

        try {
            var ps = SystemInformation.PowerStatus;
            powerOnline = (ps.PowerLineStatus == PowerLineStatus.Online);
            charging = ((ps.BatteryChargeStatus & BatteryChargeStatus.Charging) != 0);
            if (ps.BatteryLifePercent <= 1.0f && ps.BatteryLifePercent >= 0f) {
                percent = (int)Math.Round(ps.BatteryLifePercent * 100.0);
            }
        } catch {}

        try {
            using (var searcher = new ManagementObjectSearcher("root\\wmi", "SELECT PowerOnline, Charging, ChargeRate, DischargeRate, Voltage FROM BatteryStatus WHERE Active = True")) {
                foreach (ManagementObject obj in searcher.Get()) {
                    bool wmiOnline = Convert.ToBoolean(obj["PowerOnline"]);
                    bool wmiCharging = Convert.ToBoolean(obj["Charging"]);
                    uint chargeMw = Convert.ToUInt32(obj["ChargeRate"]);
                    uint dischargeMw = Convert.ToUInt32(obj["DischargeRate"]);
                    uint mv = Convert.ToUInt32(obj["Voltage"]);

                    if (wmiOnline) powerOnline = true;
                    if (wmiCharging) charging = true;
                    chargeWatts = Math.Round(chargeMw / 1000.0, 1);
                    dischargeWatts = Math.Round(dischargeMw / 1000.0, 1);
                    voltageV = Math.Round(mv / 1000.0, 2);
                    break;
                }
            }
        } catch {}
    }

    // --- NATIVE WIFI (wlanapi.dll) ---
    [DllImport("wlanapi.dll")]
    private static extern uint WlanOpenHandle(uint dwClientVersion, IntPtr pReserved, out uint pdwNegotiatedVersion, out IntPtr phClientHandle);
    [DllImport("wlanapi.dll")]
    private static extern uint WlanCloseHandle(IntPtr hClientHandle, IntPtr pReserved);
    [DllImport("wlanapi.dll")]
    private static extern uint WlanEnumInterfaces(IntPtr hClientHandle, IntPtr pReserved, out IntPtr ppInterfaceList);
    [DllImport("wlanapi.dll")]
    private static extern void WlanFreeMemory(IntPtr pMemory);
    [DllImport("wlanapi.dll")]
    private static extern uint WlanQueryInterface(IntPtr hClientHandle, ref Guid pInterfaceGuid, int OpCode, IntPtr pReserved, out int pdwDataSize, out IntPtr ppData, IntPtr pWlanOpcodeValueType);

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    private struct WLAN_INTERFACE_INFO {
        public Guid InterfaceGuid;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 256)]
        public string strInterfaceDescription;
        public int isState;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct DOT11_SSID {
        public uint uSSIDLength;
        [MarshalAs(UnmanagedType.ByValArray, SizeConst = 32)]
        public byte[] ucSSID;
    }

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    private struct WLAN_CONNECTION_ATTRIBUTES {
        public int isState;
        public int wlanConnectionMode;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 256)]
        public string strProfileName;
        public DOT11_SSID dot11Ssid;
        public int dot11BssType;
        [MarshalAs(UnmanagedType.ByValArray, SizeConst = 6)]
        public byte[] dot11Bssid;
        public int dot11PhyType;
        public uint uDot11PhyIndex;
        public uint wlanSignalQuality;
        public bool bSecurityEnabled;
        public int dot11AuthAlgorithm;
        public int dot11CipherAlgorithm;
    }

    public static void GetWifiInfo(out bool connected, out string ssid, out int signal, out string adapter) {
        connected = false;
        ssid = "";
        signal = 0;
        adapter = "";
        IntPtr client = IntPtr.Zero;
        IntPtr listPtr = IntPtr.Zero;
        try {
            uint ver = 0;
            if (WlanOpenHandle(2, IntPtr.Zero, out ver, out client) != 0) return;
            if (WlanEnumInterfaces(client, IntPtr.Zero, out listPtr) != 0) return;
            int count = Marshal.ReadInt32(listPtr);
            IntPtr itemPtr = new IntPtr(listPtr.ToInt64() + 8);
            int infoSize = Marshal.SizeOf(typeof(WLAN_INTERFACE_INFO));
            for (int i = 0; i < count; i++) {
                var info = (WLAN_INTERFACE_INFO)Marshal.PtrToStructure(itemPtr, typeof(WLAN_INTERFACE_INFO));
                if (info.isState == 1) {
                    connected = true;
                    adapter = info.strInterfaceDescription ?? "Wi-Fi";
                    int dataSize = 0;
                    IntPtr dataPtr = IntPtr.Zero;
                    Guid guid = info.InterfaceGuid;
                    if (WlanQueryInterface(client, ref guid, 7, IntPtr.Zero, out dataSize, out dataPtr, IntPtr.Zero) == 0 && dataPtr != IntPtr.Zero) {
                        try {
                            var conn = (WLAN_CONNECTION_ATTRIBUTES)Marshal.PtrToStructure(dataPtr, typeof(WLAN_CONNECTION_ATTRIBUTES));
                            int len = (int)Math.Min(32, conn.dot11Ssid.uSSIDLength);
                            ssid = Encoding.UTF8.GetString(conn.dot11Ssid.ucSSID, 0, len);
                            signal = (int)conn.wlanSignalQuality;
                        } finally {
                            WlanFreeMemory(dataPtr);
                        }
                    }
                    break;
                }
                itemPtr = new IntPtr(itemPtr.ToInt64() + infoSize);
            }
        } catch {
        } finally {
            if (listPtr != IntPtr.Zero) WlanFreeMemory(listPtr);
            if (client != IntPtr.Zero) WlanCloseHandle(client, IntPtr.Zero);
        }
    }

    // --- NATIVE BLUETOOTH (bthprops.cpl) ---
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    private struct BLUETOOTH_DEVICE_SEARCH_PARAMS {
        public int dwSize;
        public bool fReturnAuthenticated;
        public bool fReturnRemembered;
        public bool fReturnUnknown;
        public bool fReturnConnected;
        public bool fIssueInquiry;
        public byte cTimeoutMultiplier;
        public IntPtr hRadio;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct SYSTEMTIME {
        public short wYear, wMonth, wDayOfWeek, wDay, wHour, wMinute, wSecond, wMilliseconds;
    }

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    private struct BLUETOOTH_DEVICE_INFO {
        public int dwSize;
        public long Address;
        public uint ulClassofDevice;
        public bool fConnected;
        public bool fRemembered;
        public bool fAuthenticated;
        public SYSTEMTIME stLastSeen;
        public SYSTEMTIME stLastUsed;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 248)]
        public string szName;
    }

    [DllImport("bthprops.cpl", SetLastError = true)]
    private static extern IntPtr BluetoothFindFirstDevice(ref BLUETOOTH_DEVICE_SEARCH_PARAMS pbtsp, ref BLUETOOTH_DEVICE_INFO pbtdi);
    [DllImport("bthprops.cpl", SetLastError = true)]
    private static extern bool BluetoothFindNextDevice(IntPtr hFind, ref BLUETOOTH_DEVICE_INFO pbtdi);
    [DllImport("bthprops.cpl", SetLastError = true)]
    private static extern bool BluetoothFindDeviceClose(IntPtr hFind);

    public class BtDeviceEntry {
        public string name;
        public string addressHex;
        public bool connected;
        public bool isAudio;
        public string kind;
    }

    public static BtDeviceEntry[] GetConnectedBluetoothDevices() {
        var list = new List<BtDeviceEntry>();
        try {
            var sp = new BLUETOOTH_DEVICE_SEARCH_PARAMS();
            sp.dwSize = Marshal.SizeOf(typeof(BLUETOOTH_DEVICE_SEARCH_PARAMS));
            sp.fReturnAuthenticated = true;
            sp.fReturnRemembered = true;
            sp.fReturnConnected = true;
            sp.fReturnUnknown = false;
            sp.fIssueInquiry = false;

            var di = new BLUETOOTH_DEVICE_INFO();
            di.dwSize = Marshal.SizeOf(typeof(BLUETOOTH_DEVICE_INFO));

            IntPtr hFind = BluetoothFindFirstDevice(ref sp, ref di);
            if (hFind != IntPtr.Zero) {
                try {
                    do {
                        if (!di.fConnected) continue;
                        uint major = (di.ulClassofDevice >> 8) & 0x1F;
                        uint minor = (di.ulClassofDevice >> 2) & 0x3F;
                        string nameLower = (di.szName ?? "").ToLowerInvariant();
                        bool nameLooksAudio = nameLower.Contains("bud") || nameLower.Contains("pod") ||
                            nameLower.Contains("head") || nameLower.Contains("ear") || nameLower.Contains("tws") ||
                            nameLower.Contains("audio") || nameLower.Contains("speaker") || nameLower.Contains("sony") ||
                            nameLower.Contains("bose") || nameLower.Contains("jbl") || nameLower.Contains("beats") ||
                            nameLower.Contains("sound") || nameLower.Contains("boult") || nameLower.Contains("boat") ||
                            nameLower.Contains("oneplus") || nameLower.Contains("realme") || nameLower.Contains("nothing");

                        bool isAudio = (major == 4) || nameLooksAudio;
                        string kind = isAudio ? "earbuds" : (major == 2 ? "phone" : (major == 5 ? "peripheral" : "bluetooth"));

                        list.Add(new BtDeviceEntry {
                            name = string.IsNullOrWhiteSpace(di.szName) ? "Bluetooth Device" : di.szName.Trim(),
                            addressHex = di.Address.ToString("X12"),
                            connected = di.fConnected,
                            isAudio = isAudio,
                            kind = kind
                        });
                    } while (BluetoothFindNextDevice(hFind, ref di));
                } finally {
                    BluetoothFindDeviceClose(hFind);
                }
            }
        } catch {}
        return list.ToArray();
    }
}
'@

Add-Type -TypeDefinition $hwCSharp -ReferencedAssemblies @("System.Management", "System.Windows.Forms")

$script:lastAudioRenderId = ""
$script:lastAudioDeviceName = "Speakers"
$script:btBatteryCache = @{}

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
[Console]::WriteLine("READY")

while ($true) {
    $line = [Console]::ReadLine()
    if ($null -eq $line -or $line -eq "exit") { break }

    try {
        $pOnline = $false; $pCharging = $false; $pPct = 100
        $pChargeW = 0.0; $pDischargeW = 0.0; $pVolt = 0.0
        [DeviceTelemetryHelper]::GetPowerInfo([ref]$pOnline, [ref]$pCharging, [ref]$pPct, [ref]$pChargeW, [ref]$pDischargeW, [ref]$pVolt)

        $wConn = $false; $wSsid = ""; $wSignal = 0; $wAdapter = ""
        [DeviceTelemetryHelper]::GetWifiInfo([ref]$wConn, [ref]$wSsid, [ref]$wSignal, [ref]$wAdapter)

        $btConnected = [DeviceTelemetryHelper]::GetConnectedBluetoothDevices()
        $btList = @()
        foreach ($d in $btConnected) {
            $battPct = -1
            if ($btBatteryCache.ContainsKey($d.addressHex) -and $btBatteryCache[$d.addressHex].ts -gt ([DateTime]::UtcNow.AddSeconds(-20))) {
                $battPct = $btBatteryCache[$d.addressHex].val
            } else {
                try {
                    $pnpMatches = Get-PnpDevice -Class Bluetooth -ErrorAction SilentlyContinue | Where-Object { $_.InstanceId -like ("*" + $d.addressHex + "*") } | Select-Object -First 2
                    foreach ($pm in $pnpMatches) {
                        $prop = Get-PnpDeviceProperty -InstanceId $pm.InstanceId -KeyName '{104EA319-6EE2-4701-BD47-8DDBF425BBE5} 2' -ErrorAction SilentlyContinue
                        if ($prop -and $null -ne $prop.Data) {
                            $battPct = [int]$prop.Data
                            break
                        }
                    }
                } catch {}
                $btBatteryCache[$d.addressHex] = @{ val = $battPct; ts = [DateTime]::UtcNow }
            }

            $btList += @{
                name = $d.name
                address = $d.addressHex
                isAudio = $d.isAudio
                kind = $d.kind
                battery = $battPct
            }
        }

        # Monitor Default Audio Render Output (detects wired or wireless earbuds switch!)
        try {
            $renderId = [Windows.Media.Devices.MediaDevice]::GetDefaultAudioRenderId([Windows.Media.Devices.AudioDeviceRole]::Default)
            if ($renderId -and $renderId -ne $script:lastAudioRenderId) {
                $script:lastAudioRenderId = $renderId
                $op = [Windows.Devices.Enumeration.DeviceInformation]::CreateFromIdAsync($renderId)
                $devInfo = Await $op ([Windows.Devices.Enumeration.DeviceInformation])
                if ($devInfo -and $devInfo.Name) {
                    $script:lastAudioDeviceName = $devInfo.Name
                }
            }
        } catch {}

        $audioLower = ($script:lastAudioDeviceName + "").ToLower()
        $isAudioHeadsetActive = [bool]($audioLower -match "headphone|earphone|earbud|buds|airpods|headset|usb audio|hands-free")

        $payload = @{
            power = @{
                online = $pOnline
                charging = $pCharging
                percent = $pPct
                chargeWatts = $pChargeW
                dischargeWatts = $pDischargeW
                voltageV = $pVolt
            }
            wifi = @{
                connected = $wConn
                ssid = $wSsid
                signal = $wSignal
                adapter = $wAdapter
            }
            bluetooth = $btList
            audioOutput = @{
                name = $script:lastAudioDeviceName
                isHeadset = $isAudioHeadsetActive
            }
        }

        [Console]::WriteLine(($payload | ConvertTo-Json -Compress -Depth 5))
    } catch {
        [Console]::WriteLine((@{ error = $_.Exception.Message } | ConvertTo-Json -Compress))
    }
}
