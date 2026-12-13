const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

app.whenReady().then(async () => {
    const win = new BrowserWindow({
        width: 590,
        height: 310,
        show: true,
        frame: false,
        backgroundColor: '#040507',
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        }
    });

    await win.loadFile(path.join(__dirname, 'index.html'));
    win.webContents.on('console-message', (e, level, msg, line, src) => {
        console.log('[Renderer]', level, msg, src, line);
    });
    await new Promise(r => setTimeout(r, 900));

    // Create sample soft gradient album thumbnail SVG data URI
    const sampleThumbSvg = `data:image/svg+xml;base64,${Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">
            <defs>
                <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#1e293b"/>
                    <stop offset="50%" stop-color="#475569"/>
                    <stop offset="100%" stop-color="#312e81"/>
                </linearGradient>
                <radialGradient id="s" cx="0.35" cy="0.35" r="0.65">
                    <stop offset="0%" stop-color="#93c5fd" stop-opacity="0.55"/>
                    <stop offset="100%" stop-color="#c4b5fd" stop-opacity="0"/>
                </radialGradient>
            </defs>
            <rect width="240" height="240" fill="url(#g)"/>
            <circle cx="90" cy="85" r="95" fill="url(#s)"/>
            <circle cx="120" cy="120" r="46" fill="rgba(10,11,14,0.45)" stroke="rgba(255,255,255,0.2)" stroke-width="2"/>
            <path d="M128 96v34c-2.2-1.3-4.8-2-7.5-2-8.3 0-15 6.7-15 15s6.7 15 15 15 15-6.7 15-15V109h14V96h-21.5z" fill="#f1f5f9"/>
        </svg>`
    ).toString('base64')}`;

    await win.webContents.executeJavaScript(`
        (() => {
            const style = document.createElement('style');
            style.textContent = \`
                * { transition: none !important; animation: none !important; pointer-events: none !important; }
                body {
                    background: #040507 !important;
                    display: flex !important;
                    justify-content: center !important;
                    align-items: center !important;
                    padding: 0 !important;
                    margin: 0 !important;
                    width: 100vw !important;
                    height: 100vh !important;
                }
                #island-container { margin: auto !important; }
            \`;
            document.head.appendChild(style);

            // Media + Album Thumbnail + Synced Lyrics
            document.getElementById('track-title').textContent = 'Blinding Lights';
            const lChip = document.getElementById('lyrics-track-chip');
            if (lChip) lChip.textContent = 'Blinding Lights';
            const lPlay = document.getElementById('btn-lyrics-playpause');
            if (lPlay) lPlay.textContent = 'Pause';
            document.getElementById('track-artist').textContent = 'The Weeknd • After Hours';
            document.getElementById('time-current').textContent = '1:18';
            document.getElementById('time-total').textContent = '3:20';
            document.getElementById('timeline-progress').style.width = '39%';
            const sBadge = document.getElementById('media-status-badge');
            if (sBadge) { sBadge.textContent = 'Playing'; sBadge.className = 'status-badge playing'; }
            const srcBadge = document.getElementById('media-source-badge');
            if (srcBadge) srcBadge.textContent = 'YouTube';

            const img = document.getElementById('media-thumb-img');
            img.src = '${sampleThumbSvg}';
            img.style.display = 'block';
            document.getElementById('vinyl-disc').style.display = 'none';

            const lBadge = document.getElementById('lyrics-status-badge');
            lBadge.textContent = 'Synced LRC';
            lBadge.className = 'lyrics-badge tag-sage';
            document.getElementById('lyrics-scroll-area').innerHTML = \`
                <div class="lyric-line synced-clickable past dist-1">I been tryna call, I been on my own for long enough</div>
                <div class="lyric-line synced-clickable active">I said, ooh, I'm blinded by the lights</div>
                <div class="lyric-line synced-clickable dist-1">No, I can't sleep until I feel your touch</div>
                <div class="lyric-line synced-clickable dist-2">I said, ooh, I'm drowning in the night</div>
            \`;

            // Header Telemetry (Charging Wattage + Wi-Fi/Earbuds with SVG micro-icons)
            document.getElementById('battery-pct').textContent = '87%';
            document.getElementById('battery-icon').innerHTML = '<svg viewBox="0 0 24 24" width="12" height="12"><path fill="currentColor" d="M11 21h-1l1-7H7.5c-.58 0-.57-.32-.38-.66.19-.34.05-.08.07-.12C8.48 10.94 10.42 7.54 13 3h1l-1 7h3.5c.49 0 .56.33.47.51l-.07.15C12.96 17.55 11 21 11 21z"/></svg>';
            document.getElementById('battery-indicator').className = 'header-battery-pill charging';
            const wChip = document.getElementById('battery-watts');
            wChip.textContent = '65.0W';
            wChip.style.display = 'inline';
            document.getElementById('hw-conn-icon').innerHTML = '<svg viewBox="0 0 24 24" width="12" height="12"><path fill="currentColor" d="M12 3a9 9 0 0 0-9 9v7c0 1.1.9 2 2 2h4v-8H5v-1c0-3.87 3.13-7 7-7s7 3.13 7 7v1h-4v8h4c1.1 0 2-.9 2-2v-7a9 9 0 0 0-9-9z"/></svg>';
            document.getElementById('hw-conn-label').textContent = 'GOBOULT Buds 90%';
            document.getElementById('hw-conn-pill').className = 'header-telemetry-pill earbuds-active';

            // Stats
            document.getElementById('cpu-percent').textContent = '12';
            document.getElementById('cpu-bar-fill').style.width = '12%';
            document.getElementById('ram-percent').textContent = '41';
            document.getElementById('ram-bar-fill').style.width = '41%';
            document.getElementById('ram-used').textContent = '6.6 GB';
            document.getElementById('ram-total').textContent = '16.0 GB';
            document.getElementById('power-wattage-badge').textContent = 'Charging 65.0W';
            document.getElementById('power-rate-text').textContent = 'Charge: 65.0 W';
            document.getElementById('wifi-stat-text').textContent = 'Wi-Fi: 88%';

            document.getElementById('disks-container').innerHTML = \`
                <div class="disk-row">
                    <div class="disk-info-header">
                        <span class="disk-name">Drive C: (NVMe SSD)</span>
                        <span class="disk-used-text">142.6 GB / 512.0 GB (28%)</span>
                    </div>
                    <div class="stat-bar-track"><div class="stat-bar-fill fill-sky" style="width: 28%;"></div></div>
                </div>
                <div class="disk-row" style="margin-top: 8px;">
                    <div class="disk-info-header">
                        <span class="disk-name">Drive D: (Data)</span>
                        <span class="disk-used-text">380.2 GB / 1024.0 GB (37%)</span>
                    </div>
                    <div class="stat-bar-track"><div class="stat-bar-fill fill-sage" style="width: 37%;"></div></div>
                </div>
            \`;

            // Apps
            document.getElementById('tab-apps-count').textContent = '4';
            document.getElementById('process-list').innerHTML = \`
                <div class="proc-item"><div class="proc-left"><div class="proc-dot"></div><span class="proc-name">chrome</span><span class="proc-pid">#8420</span></div><div class="proc-right"><span class="proc-mem">410 MB</span><button class="proc-kill-btn">End</button></div></div>
                <div class="proc-item"><div class="proc-left"><div class="proc-dot"></div><span class="proc-name">Spotify</span><span class="proc-pid">#12408</span></div><div class="proc-right"><span class="proc-mem">185 MB</span><button class="proc-kill-btn">End</button></div></div>
                <div class="proc-item"><div class="proc-left"><div class="proc-dot"></div><span class="proc-name">Code</span><span class="proc-pid">#19842</span></div><div class="proc-right"><span class="proc-mem">295 MB</span><button class="proc-kill-btn">End</button></div></div>
                <div class="proc-item"><div class="proc-left"><div class="proc-dot"></div><span class="proc-name">WindowsTerminal</span><span class="proc-pid">#6150</span></div><div class="proc-right"><span class="proc-mem">92 MB</span><button class="proc-kill-btn">End</button></div></div>
            \`;

            // Clipboard
            document.getElementById('clip-preview-text').textContent = 'https://github.com/muthumanikandanb2005-ux/Robo-Island';
            document.getElementById('clip-char-count').textContent = '52 chars';

            // Expand Island Container
            const c = document.getElementById('island-container');
            c.className = 'island expanded';
            c.style.width = '548px';
            c.style.height = '268px';
            document.getElementById('collapsed-view').style.display = 'none';
            const exp = document.getElementById('expanded-view');
            exp.style.display = 'flex';
            exp.style.opacity = '1';
            if (typeof largeEyes !== 'undefined') {
                largeEyes.resume();
                largeEyes.draw();
            }
        })();
    `);

    await new Promise(r => setTimeout(r, 600));

    const getBounds = async (selector) => {
        return await win.webContents.executeJavaScript(`
            (() => {
                const el = document.querySelector('${selector}');
                if (!el) return null;
                const r = el.getBoundingClientRect();
                return { x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height) };
            })()
        `);
    };

    const containerBounds = await getBounds('#island-container');
    const tabsToCapture = [
        { tabId: 'tab-media', file: 'screenshot-1-media.png' },
        { tabId: 'tab-lyrics', file: 'screenshot-7-lyrics.png' },
        { tabId: 'tab-stats', file: 'screenshot-2-stats.png' },
        { tabId: 'tab-apps', file: 'screenshot-3-apps.png' },
        { tabId: 'tab-robo', file: 'screenshot-4-robolab.png' },
        { tabId: 'tab-tools', file: 'screenshot-5-tools.png' }
    ];

    for (const item of tabsToCapture) {
        await win.webContents.executeJavaScript(`
            (() => {
                document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
                document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
                const btn = document.querySelector('.nav-tab[data-tab="${item.tabId}"]');
                const pnl = document.getElementById('${item.tabId}');
                if (btn) btn.classList.add('active');
                if (pnl) pnl.classList.add('active');
                if (btn) btn.click();
                document.getElementById('clip-preview-text').textContent = 'https://github.com/muthumanikandanb2005-ux/Robo-Island';
                document.getElementById('clip-char-count').textContent = '52 chars';
            })()
        `);
        await new Promise(r => setTimeout(r, 450));
        const img = await win.webContents.capturePage(containerBounds);
        fs.writeFileSync(path.join(__dirname, item.file), img.toPNG());
        console.log('Saved:', item.file);
    }

    // Also capture Collapsed Mini Eyes + Live Hardware Charging Pill for visual audit
    win.setSize(420, 140);
    await win.webContents.executeJavaScript(`
        (() => {
            const c = document.getElementById('island-container');
            c.className = 'island collapsed';
            c.style.width = '110px';
            c.style.height = '30px';
            c.style.background = '#0a0b0e';
            c.style.border = '1px solid rgba(255,255,255,0.12)';
            c.style.borderRadius = '9999px';
            document.getElementById('collapsed-view').style.display = 'flex';
            document.getElementById('activity-pill-view').style.display = 'none';
            document.getElementById('expanded-view').style.display = 'none';
        })();
    `);
    await new Promise(r => setTimeout(r, 400));
    const colBounds = await getBounds('#island-container');
    const colImg = await win.webContents.capturePage({
        x: Math.max(0, colBounds.x - 24),
        y: Math.max(0, colBounds.y - 16),
        width: colBounds.width + 48,
        height: colBounds.height + 32
    });
    fs.writeFileSync(path.join(__dirname, 'screenshot-6-collapsed.png'), colImg.toPNG());
    console.log('Saved: screenshot-6-collapsed.png');

    // Capture Charging Wattage Live Pill preview in artifact scratch/ui-review
    await win.webContents.executeJavaScript(`
        (() => {
            const c = document.getElementById('island-container');
            c.className = 'island activity-mode';
            c.style.width = '300px';
            c.style.height = '46px';
            c.style.padding = '0 12px';
            document.getElementById('collapsed-view').style.display = 'none';
            const act = document.getElementById('activity-pill-view');
            act.style.display = 'flex';
            document.getElementById('activity-visual').className = 'activity-visual type-charging';
            document.getElementById('activity-visual').innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M11 21h-1l1-7H7.5c-.58 0-.57-.32-.38-.66.19-.34.05-.08.07-.12C8.48 10.94 10.42 7.54 13 3h1l-1 7h3.5c.49 0 .56.33.47.51l-.07.15C12.96 17.55 11 21 11 21z"/></svg>';
            document.getElementById('activity-title').textContent = 'Fast Charging';
            document.getElementById('activity-subtitle').textContent = '65.0W • 87% Battery';
            document.getElementById('activity-metric-badge').className = 'activity-metric-badge badge-charging';
            document.getElementById('activity-metric-text').innerHTML = '<svg viewBox="0 0 24 24" width="12" height="12"><path fill="currentColor" d="M11 21h-1l1-7H7.5c-.58 0-.57-.32-.38-.66.19-.34.05-.08.07-.12C8.48 10.94 10.42 7.54 13 3h1l-1 7h3.5c.49 0 .56.33.47.51l-.07.15C12.96 17.55 11 21 11 21z"/></svg><span>65.0W</span>';
            document.getElementById('activity-metric-text').style.display = 'inline-flex';
            document.getElementById('activity-metric-text').style.alignItems = 'center';
            document.getElementById('activity-metric-text').style.gap = '4px';
            document.getElementById('activity-progress-fill').style.width = '87%';
        })();
    `);
    await new Promise(r => setTimeout(r, 350));
    const actBounds = await getBounds('#island-container');
    const actImg = await win.webContents.capturePage({
        x: Math.max(0, actBounds.x - 18),
        y: Math.max(0, actBounds.y - 14),
        width: actBounds.width + 36,
        height: actBounds.height + 28
    });
    const uiDir = path.join(__dirname, '.planning', 'ui-reviews');
    if (!fs.existsSync(uiDir)) fs.mkdirSync(uiDir, { recursive: true });
    fs.writeFileSync(path.join(uiDir, 'pill-charging-preview.png'), actImg.toPNG());
    console.log('Saved charging activity pill screenshot');

    app.quit();
});
