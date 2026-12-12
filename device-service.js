// Native Windows Hardware, Wattage, Wi-Fi, Earbuds & Bluetooth Telemetry Service
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const { app } = require('electron');
const EventEmitter = require('events');

class DeviceService extends EventEmitter {
    constructor() {
        super();
        this.psProcess = null;
        this.isReady = false;
        this.destroyed = false;
        this.hasBaseline = false;
        this.lastTelemetry = null;
        this.lastBtKeys = new Set();
        this.lastWifiState = null;
        this.lastPowerOnline = null;
        this.lastAudioName = '';
        this.recentEarbudTimestamp = 0;
        this.wattageFollowupTimers = [];

        this.initDaemon();
    }

    initDaemon() {
        let scriptPath = path.join(__dirname, 'device_daemon.ps1');

        if (scriptPath.includes('app.asar')) {
            try {
                const userData = app ? app.getPath('userData') : (process.env.APPDATA || __dirname);
                if (!fs.existsSync(userData)) {
                    fs.mkdirSync(userData, { recursive: true });
                }
                const destPath = path.join(userData, 'device_daemon.ps1');
                const content = fs.readFileSync(scriptPath, 'utf8');
                fs.writeFileSync(destPath, content, 'utf8');
                scriptPath = destPath;
            } catch (err) {
                scriptPath = scriptPath.replace('app.asar', 'app.asar.unpacked');
            }
        }

        this.psProcess = spawn('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', scriptPath]);
        if (this.psProcess.stdin) {
            this.psProcess.stdin.on('error', () => {});
        }

        let buffer = '';
        this.psProcess.stdout.on('data', (chunk) => {
            buffer += chunk.toString();
            const lines = buffer.split(/\r?\n/);
            buffer = lines.pop();

            for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed) continue;
                if (trimmed === 'READY') {
                    this.isReady = true;
                    this.requestTelemetry();
                } else if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
                    try {
                        const data = JSON.parse(trimmed);
                        if (!data.error) {
                            this.processTelemetry(data);
                        }
                    } catch (e) {}
                }
            }
        });

        this.psProcess.stderr.on('data', (err) => {
            console.error('[DeviceDaemon Err]', err.toString());
        });

        this.psProcess.on('exit', () => {
            this.isReady = false;
            if (!this.destroyed) {
                setTimeout(() => this.initDaemon(), 3000);
            }
        });

        this.pollTimer = setInterval(() => {
            if (this.isReady) {
                this.requestTelemetry();
            }
        }, 1200);
    }

    requestTelemetry() {
        if (this.psProcess && this.psProcess.stdin && !this.psProcess.stdin.destroyed) {
            try {
                this.psProcess.stdin.write('poll\n');
            } catch (e) {}
        }
    }

    normalizeBtList(btRaw) {
        if (!btRaw) return [];
        if (Array.isArray(btRaw)) return btRaw;
        if (typeof btRaw === 'object' && btRaw.name) return [btRaw];
        return [];
    }

    processTelemetry(data) {
        const power = data.power || {};
        const wifi = data.wifi || {};
        const btList = this.normalizeBtList(data.bluetooth);
        const audio = data.audioOutput || {};

        data.bluetooth = btList;
        this.lastTelemetry = data;
        this.emit('telemetry', data);

        // Build current BT set
        const currentBtMap = new Map();
        for (const dev of btList) {
            const key = dev.address || dev.name;
            currentBtMap.set(key, dev);
        }

        // First boot poll sets clean baseline without popping spurious connection banners
        if (!this.hasBaseline) {
            this.hasBaseline = true;
            this.lastPowerOnline = Boolean(power.online);
            this.lastWifiState = { connected: Boolean(wifi.connected), ssid: wifi.ssid || '' };
            this.lastAudioName = audio.name || '';
            this.lastBtKeys = new Set(currentBtMap.keys());
            return;
        }

        // 1. CHARGER PLUGGED / UNPLUGGED
        const isOnlineNow = Boolean(power.online);
        if (isOnlineNow !== this.lastPowerOnline) {
            this.lastPowerOnline = isOnlineNow;
            this.clearWattageFollowups();

            if (isOnlineNow) {
                this.emit('hardware-event', {
                    type: 'charging',
                    state: 'connected',
                    title: power.chargeWatts > 25 ? 'Fast Charging' : 'Charger Connected',
                    subtitle: power.chargeWatts > 0 ? `${power.chargeWatts}W • ${power.percent}%` : `AC Connected • ${power.percent}%`,
                    watts: power.chargeWatts || 0,
                    percent: power.percent || 0
                });

                // Laptop EC often ramps ChargeRate over 1-3 seconds after plug-in -> stream live wattage updates!
                [1000, 2200, 3500].forEach(delay => {
                    const t = setTimeout(() => {
                        this.requestTelemetry();
                        setTimeout(() => {
                            if (this.lastTelemetry && this.lastTelemetry.power && this.lastTelemetry.power.online) {
                                this.emit('hardware-event', {
                                    type: 'charging-update',
                                    state: 'connected',
                                    title: this.lastTelemetry.power.chargeWatts > 25 ? 'Fast Charging' : 'Charging Active',
                                    subtitle: this.lastTelemetry.power.chargeWatts > 0
                                        ? `${this.lastTelemetry.power.chargeWatts}W • ${this.lastTelemetry.power.percent}%`
                                        : `AC Connected • ${this.lastTelemetry.power.percent}%`,
                                    watts: this.lastTelemetry.power.chargeWatts || 0,
                                    percent: this.lastTelemetry.power.percent || 0
                                });
                            }
                        }, 180);
                    }, delay);
                    this.wattageFollowupTimers.push(t);
                });
            } else {
                this.emit('hardware-event', {
                    type: 'charging',
                    state: 'disconnected',
                    title: 'On Battery Power',
                    subtitle: `${power.percent || 0}% Remaining`,
                    watts: power.dischargeWatts || 0,
                    percent: power.percent || 0
                });
            }
        }

        // 2. WI-FI STATE CHANGES
        const wifiConnected = Boolean(wifi.connected);
        const wifiSsid = wifi.ssid || '';
        if (wifiConnected !== this.lastWifiState.connected || (wifiConnected && wifiSsid !== this.lastWifiState.ssid)) {
            const prevSsid = this.lastWifiState.ssid;
            this.lastWifiState = { connected: wifiConnected, ssid: wifiSsid };

            if (wifiConnected) {
                this.emit('hardware-event', {
                    type: 'wifi',
                    state: 'connected',
                    title: 'Wi-Fi Connected',
                    subtitle: `${wifiSsid || 'Wireless Network'} • ${wifi.signal || 0}%`,
                    ssid: wifiSsid,
                    signal: wifi.signal || 0
                });
            } else {
                this.emit('hardware-event', {
                    type: 'wifi',
                    state: 'disconnected',
                    title: 'Wi-Fi Disconnected',
                    subtitle: prevSsid ? `Left ${prevSsid}` : 'No network connection',
                    ssid: prevSsid
                });
            }
        }

        // 3. BLUETOOTH & BT EARBUDS CONNECTIONS
        for (const [key, dev] of currentBtMap.entries()) {
            if (!this.lastBtKeys.has(key)) {
                const isEarbuds = Boolean(dev.isAudio);
                if (isEarbuds) {
                    this.recentEarbudTimestamp = Date.now();
                }
                this.emit('hardware-event', {
                    type: isEarbuds ? 'earbuds' : 'bluetooth',
                    state: 'connected',
                    title: isEarbuds ? 'Earbuds Connected' : 'Bluetooth Connected',
                    subtitle: dev.battery >= 0 ? `${dev.name} • ${dev.battery}%` : dev.name,
                    deviceName: dev.name,
                    battery: dev.battery >= 0 ? dev.battery : null,
                    kind: dev.kind
                });
            }
        }
        this.lastBtKeys = new Set(currentBtMap.keys());

        // 4. WIRED / AUDIO OUTPUT SWITCH (Earbuds / Headphones via jack/USB)
        const currentAudioName = audio.name || '';
        if (currentAudioName && currentAudioName !== this.lastAudioName) {
            this.lastAudioName = currentAudioName;
            const justFiredBtEarbuds = (Date.now() - this.recentEarbudTimestamp) < 4500;
            if (audio.isHeadset && !justFiredBtEarbuds) {
                const cleanName = currentAudioName.replace(/\s*\(Realtek.*\)$/i, '').trim() || 'Headphones';
                this.emit('hardware-event', {
                    type: 'earbuds',
                    state: 'connected',
                    title: 'Audio Connected',
                    subtitle: cleanName,
                    deviceName: cleanName,
                    battery: null,
                    kind: 'wired-audio'
                });
            }
        }
    }

    clearWattageFollowups() {
        for (const t of this.wattageFollowupTimers) {
            clearTimeout(t);
        }
        this.wattageFollowupTimers = [];
    }

    destroy() {
        this.destroyed = true;
        this.clearWattageFollowups();
        if (this.pollTimer) clearInterval(this.pollTimer);
        if (this.psProcess) {
            try {
                this.psProcess.stdin.write('exit\n');
                this.psProcess.kill();
            } catch (e) {}
        }
    }
}

module.exports = new DeviceService();
