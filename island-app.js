// Robo Island - Soft Luxury Controller (Media, Album Art, Synced Lyrics & Live Hardware Animations)
const { ipcRenderer, clipboard } = require('electron');

// DOM Elements
const islandContainer = document.getElementById('island-container');
const collapsedView = document.getElementById('collapsed-view');
const expandedView = document.getElementById('expanded-view');

// Mini & Activity Pill DOM
const miniCanvas = document.getElementById('mini-eyes-canvas');
const miniAudioDot = document.getElementById('mini-audio-dot');
const activityPillView = document.getElementById('activity-pill-view');
const activityVisual = document.getElementById('activity-visual');
const activityTitle = document.getElementById('activity-title');
const activitySubtitle = document.getElementById('activity-subtitle');
const activityMetricBadge = document.getElementById('activity-metric-badge');
const activityMetricText = document.getElementById('activity-metric-text');
const activityProgressFill = document.getElementById('activity-progress-fill');

// Expanded Hardware Banner & Telemetry Header DOM
const expandedHwBanner = document.getElementById('expanded-hw-banner');
const expandedHwIcon = document.getElementById('expanded-hw-icon');
const expandedHwTitle = document.getElementById('expanded-hw-title');
const expandedHwSub = document.getElementById('expanded-hw-sub');
const expandedHwPill = document.getElementById('expanded-hw-pill');
const hwConnPill = document.getElementById('hw-conn-pill');
const hwConnIcon = document.getElementById('hw-conn-icon');
const hwConnLabel = document.getElementById('hw-conn-label');

// Header DOM
const largeCanvas = document.getElementById('large-eyes-canvas');
const roboAvatarWrapper = document.querySelector('.robo-avatar-wrapper');
const roboMoodTag = document.getElementById('robo-mood-tag');
const batteryIndicator = document.getElementById('battery-indicator');
const batteryIcon = document.getElementById('battery-icon');
const batteryPct = document.getElementById('battery-pct');
const batteryWatts = document.getElementById('battery-watts');
const btnPin = document.getElementById('btn-pin');
const btnCollapse = document.getElementById('btn-collapse');

// Media & Lyrics DOM
const mediaThumbImg = document.getElementById('media-thumb-img');
const vinylDisc = document.getElementById('vinyl-disc');
const mediaWaveCanvas = document.getElementById('media-wave-canvas');
const mediaSourceBadge = document.getElementById('media-source-badge');
const mediaStatusBadge = document.getElementById('media-status-badge');
const btnGotoLyrics = document.getElementById('btn-goto-lyrics');
const btnBackToMusic = document.getElementById('btn-back-to-music');
const btnLyricsPlayPause = document.getElementById('btn-lyrics-playpause');
const lyricsTrackChip = document.getElementById('lyrics-track-chip');
const trackTitle = document.getElementById('track-title');
const trackArtist = document.getElementById('track-artist');
const timeCurrent = document.getElementById('time-current');
const timeTotal = document.getElementById('time-total');
const timelineProgress = document.getElementById('timeline-progress');
const timelineClickableArea = document.getElementById('timeline-clickable-area');
const timelineTooltip = document.getElementById('timeline-tooltip');
const btnPrev = document.getElementById('btn-prev');
const btnPlayPause = document.getElementById('btn-playpause');
const btnNext = document.getElementById('btn-next');
const playIcon = document.getElementById('play-icon');
const pauseIcon = document.getElementById('pause-icon');
const btnMute = document.getElementById('btn-mute');
const btnVolDown = document.getElementById('btn-voldown');
const btnVolUp = document.getElementById('btn-volup');
const lyricsStatusBadge = document.getElementById('lyrics-status-badge');
const lyricsScrollArea = document.getElementById('lyrics-scroll-area');
const btnSyncMinus = document.getElementById('btn-sync-minus');
const btnSyncPlus = document.getElementById('btn-sync-plus');
const syncOffsetLabel = document.getElementById('sync-offset-label');

// Stats DOM
const ramPercent = document.getElementById('ram-percent');
const ramBarFill = document.getElementById('ram-bar-fill');
const ramUsed = document.getElementById('ram-used');
const ramTotal = document.getElementById('ram-total');
const ramStatusBadge = document.getElementById('ram-status-badge');
const btnTrimMem = document.getElementById('btn-trim-mem');
const cpuPercent = document.getElementById('cpu-percent');
const cpuBarFill = document.getElementById('cpu-bar-fill');
const powerWattageBadge = document.getElementById('power-wattage-badge');
const powerRateText = document.getElementById('power-rate-text');
const wifiStatText = document.getElementById('wifi-stat-text');
const disksContainer = document.getElementById('disks-container');

// Apps DOM
const tabAppsCount = document.getElementById('tab-apps-count');
const processList = document.getElementById('process-list');
const btnOpenTaskmgr = document.getElementById('btn-open-taskmgr');

// Robo Lab DOM
const moodBtns = document.querySelectorAll('.mood-btn');
const colorSwatches = document.querySelectorAll('.color-swatch');
const simPillBtns = document.querySelectorAll('.sim-pill-btn');
const chkHwAlerts = document.getElementById('chk-hw-alerts');
const chkRainbowMode = document.getElementById('chk-rainbow-mode');
const chkFollowMouse = document.getElementById('chk-follow-mouse');
const chkAutoHideVideo = document.getElementById('chk-autohide-video');
const chkAutoHideIdle = document.getElementById('chk-autohide-idle');
const chkHoverPeek = document.getElementById('chk-hover-peek');
const chkSoundFx = document.getElementById('chk-sound-fx');

// Tools & Clipboard DOM
const toolSnip = document.getElementById('tool-snip');
const toolTaskmgr = document.getElementById('tool-taskmgr');
const toolCalc = document.getElementById('tool-calc');
const toolNotepad = document.getElementById('tool-notepad');
const toolTerminal = document.getElementById('tool-terminal');
const toolSound = document.getElementById('tool-sound');
const toolSettings = document.getElementById('tool-settings');
const toolLock = document.getElementById('tool-lock');
const toolHide = document.getElementById('tool-hide');
const islandToast = document.getElementById('island-toast');
const clipPreviewText = document.getElementById('clip-preview-text');
const clipCharCount = document.getElementById('clip-char-count');
const btnClipRefresh = document.getElementById('btn-clip-refresh');
const btnClipCopy = document.getElementById('btn-clip-copy');
const btnClipClear = document.getElementById('btn-clip-clear');

// Navigation Tabs
const navTabs = document.querySelectorAll('.nav-tab');
const tabPanels = document.querySelectorAll('.tab-panel');

// Internal State
let isExpanded = false;
let isPinned = false;
let currentMediaState = null;
let anchorPlayPosition = 0;
let anchorTimestamp = performance.now();
let lastReportedPos = -1;
let hasLivePosition = false;
let localDuration = 0;
let isPlaying = false;
let isScrubbing = false;
let seekCooldown = 0;
let lastMediaKey = '';
let activeArtworkSrc = '';
let nativeThumbSrc = '';
let fallbackThumbSrc = '';
let waveAnimFrameId = null;

// Lyrics State
let currentLyricsData = null;
let timedLyricsCache = [];
let activeLyricIndex = -1;
let lyricsSyncOffset = 0;

// Hardware Banner Timer
let expandedBannerTimer = null;

// ==========================================
// 1. INITIALIZE ROBO EYES (SOFT PALETTE)
// ==========================================
const miniEyes = new RoboEyes(miniCanvas, {
    mini: true,
    primaryColor: '#93c5fd',
    accentColor: '#f1f5f9'
});

const largeEyes = new RoboEyes(largeCanvas, {
    mini: false,
    primaryColor: '#93c5fd',
    accentColor: '#f1f5f9'
});

largeEyes.pause();

roboAvatarWrapper.addEventListener('click', () => {
    largeEyes.triggerWink();
    miniEyes.triggerWink();
    playFuturisticChime('wink');
    roboMoodTag.textContent = 'Winking';
    setTimeout(() => {
        roboMoodTag.textContent = 'Active • Online';
    }, 1200);
});

let canTrackMouse = true;
chkFollowMouse.addEventListener('change', (e) => {
    canTrackMouse = e.target.checked;
    largeEyes.trackMouse = canTrackMouse;
    miniEyes.trackMouse = canTrackMouse;
    ipcRenderer.send('toggle-cursor-tracking', canTrackMouse);
});

ipcRenderer.on('global-cursor-move', (event, data) => {
    if (!canTrackMouse || !data) return;
    miniEyes.lookAt(data.relX, data.relY);
    if (isExpanded) largeEyes.lookAt(data.relX, data.relY);
});

window.addEventListener('mousemove', (e) => {
    if (!canTrackMouse) return;
    const width = window.innerWidth || 1;
    const height = window.innerHeight || 1;
    const relX = (e.clientX / width) * 2 - 1;
    const relY = (e.clientY / height) * 2 - 1;
    miniEyes.lookAt(relX, relY);
    if (isExpanded) largeEyes.lookAt(relX, relY);
});

// ==========================================
// 2. EXPAND / COLLAPSE / ACTIVITY PILL MORPH
// ==========================================
collapsedView.addEventListener('click', () => expandIsland());

collapsedView.addEventListener('dblclick', (e) => {
    e.stopPropagation();
    ipcRenderer.send('media-action', { action: 'playpause' });
    miniEyes.triggerWink();
});

collapsedView.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    e.stopPropagation();
    ipcRenderer.send('show-mini-context-menu');
});

activityPillView.addEventListener('click', () => expandIsland());

btnCollapse.addEventListener('click', (e) => {
    e.stopPropagation();
    collapseIsland();
});

btnPin.addEventListener('click', (e) => {
    e.stopPropagation();
    isPinned = !isPinned;
    btnPin.classList.toggle('active', isPinned);
    ipcRenderer.send('toggle-pin', isPinned);
});

function expandIsland() {
    isExpanded = true;
    islandContainer.classList.remove('collapsed', 'activity-mode');
    islandContainer.classList.add('expanded');
    if (activityPillView) activityPillView.style.display = 'none';
    miniEyes.pause();
    largeEyes.resume();
    if (isPlaying) startAudioWave();
    syncActiveLyricLine(getCurrentPlayPosition(), true);
    ipcRenderer.send('expand-island');
}

function collapseIsland() {
    isExpanded = false;
    islandContainer.classList.remove('expanded', 'activity-mode');
    islandContainer.classList.add('collapsed');
    if (activityPillView) activityPillView.style.display = 'none';
    miniEyes.resume();
    largeEyes.pause();
    stopAudioWave();
    ipcRenderer.send('collapse-island');
}

ipcRenderer.on('island-state-changed', (event, payload) => {
    if (!payload) return;
    const { expanded, pinned } = payload;
    isExpanded = expanded;
    isPinned = pinned;
    btnPin.classList.toggle('active', pinned);
    if (expanded) {
        islandContainer.classList.remove('collapsed', 'activity-mode');
        islandContainer.classList.add('expanded');
        if (activityPillView) activityPillView.style.display = 'none';
        miniEyes.pause();
        largeEyes.resume();
        if (isPlaying) startAudioWave();
        syncActiveLyricLine(getCurrentPlayPosition(), true);
    } else {
        islandContainer.classList.remove('expanded');
        if (!islandContainer.classList.contains('activity-mode')) {
            islandContainer.classList.add('collapsed');
        }
        miniEyes.resume();
        largeEyes.pause();
        stopAudioWave();
    }
});

// ==========================================
// 3. TAB NAVIGATION
// ==========================================
function switchToTab(targetId) {
    if (!targetId) return;
    navTabs.forEach(t => t.classList.toggle('active', t.dataset.tab === targetId));
    tabPanels.forEach(p => p.classList.toggle('active', p.id === targetId));
    if (targetId === 'tab-lyrics' || targetId === 'tab-media') {
        syncActiveLyricLine(getCurrentPlayPosition(), true);
    }
    if (targetId === 'tab-tools') updateClipboardPreview();
    ipcRenderer.send('tab-changed', targetId);
}

navTabs.forEach(tab => {
    tab.addEventListener('click', () => switchToTab(tab.dataset.tab));
});

if (btnGotoLyrics) {
    btnGotoLyrics.addEventListener('click', (e) => {
        e.stopPropagation();
        switchToTab('tab-lyrics');
    });
}

if (btnBackToMusic) {
    btnBackToMusic.addEventListener('click', (e) => {
        e.stopPropagation();
        switchToTab('tab-media');
    });
}

if (btnLyricsPlayPause) {
    btnLyricsPlayPause.addEventListener('click', (e) => {
        e.stopPropagation();
        btnPlayPause.click();
    });
}

// ==========================================
// 4. HARDWARE ANIMATION PILLS (CHARGING WATTAGE / WIFI / EARBUDS / BT)
// ==========================================
function getHardwareSvg(type) {
    if (type === 'charging' || type === 'charging-update') {
        return `<svg class="anim-bolt" viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M11 21h-1l1-7H7.5c-.58 0-.57-.32-.38-.66.19-.34.05-.08.07-.12C8.48 10.94 10.42 7.54 13 3h1l-1 7h3.5c.49 0 .56.33.47.51l-.07.15C12.96 17.55 11 21 11 21z"/></svg>`;
    }
    if (type === 'wifi') {
        return `<svg viewBox="0 0 24 24" width="18" height="18">
            <path class="wifi-arc a3" fill="currentColor" d="M1 9l2 2c4.97-4.97 13.03-4.97 18 0l2-2C16.93 2.93 7.08 2.93 1 9z"/>
            <path class="wifi-arc a2" fill="currentColor" d="M5 13l2 2c2.76-2.76 7.24-2.76 10 0l2-2c-3.87-3.87-10.13-3.87-14 0z"/>
            <path class="wifi-arc a1" fill="currentColor" d="M9 17l3 3 3-3c-1.65-1.66-4.34-1.66-6 0z"/>
        </svg>`;
    }
    if (type === 'earbuds') {
        return `<svg class="anim-earbud" viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M12 3a9 9 0 0 0-9 9v7c0 1.1.9 2 2 2h4v-8H5v-1c0-3.87 3.13-7 7-7s7 3.13 7 7v1h-4v8h4c1.1 0 2-.9 2-2v-7a9 9 0 0 0-9-9z"/></svg>`;
    }
    return `<svg viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M17.71 7.71L12 2h-1v7.59L6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 11 14.41V22h1l5.71-5.71-4.3-4.29 4.3-4.29zM13 5.83l1.88 1.88L13 9.59V5.83zm1.88 10.46L13 18.17v-3.76l1.88 1.88z"/></svg>`;
}

const SVG_ICONS = {
    bolt: `<svg viewBox="0 0 24 24" width="12" height="12"><path fill="currentColor" d="M11 21h-1l1-7H7.5c-.58 0-.57-.32-.38-.66.19-.34.05-.08.07-.12C8.48 10.94 10.42 7.54 13 3h1l-1 7h3.5c.49 0 .56.33.47.51l-.07.15C12.96 17.55 11 21 11 21z"/></svg>`,
    battery: `<svg viewBox="0 0 24 24" width="12" height="12"><path fill="currentColor" d="M16 4h-2V2h-4v2H8C6.9 4 6 4.9 6 6v14c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2z"/></svg>`,
    wifi: `<svg viewBox="0 0 24 24" width="12" height="12"><path fill="currentColor" d="M1 9l2 2c4.97-4.97 13.03-4.97 18 0l2-2C16.93 2.93 7.08 2.93 1 9zm8 8l3 3 3-3c-1.65-1.66-4.34-1.66-6 0zm-4-4l2 2c2.76-2.76 7.24-2.76 10 0l2-2C15.14 9.14 8.87 9.14 5 13z"/></svg>`,
    earbuds: `<svg viewBox="0 0 24 24" width="12" height="12"><path fill="currentColor" d="M12 3a9 9 0 0 0-9 9v7c0 1.1.9 2 2 2h4v-8H5v-1c0-3.87 3.13-7 7-7s7 3.13 7 7v1h-4v8h4c1.1 0 2-.9 2-2v-7a9 9 0 0 0-9-9z"/></svg>`,
    bluetooth: `<svg viewBox="0 0 24 24" width="12" height="12"><path fill="currentColor" d="M17.71 7.71L12 2h-1v7.59L6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 11 14.41V22h1l5.71-5.71-4.3-4.29 4.3-4.29zM13 5.83l1.88 1.88L13 9.59V5.83zm1.88 10.46L13 18.17v-3.76l1.88 1.88z"/></svg>`
};

function getMetricBadgeForEvent(ev) {
    if (ev.type === 'charging' || ev.type === 'charging-update') {
        if (ev.state === 'disconnected') return `${ev.percent ?? '--'}%`;
        return ev.watts > 0 ? `${SVG_ICONS.bolt}<span>${ev.watts}W</span>` : `AC • ${ev.percent ?? '--'}%`;
    }
    if (ev.type === 'wifi') {
        return ev.state === 'connected' ? `${ev.signal ?? 0}%` : 'Offline';
    }
    if (ev.type === 'earbuds') {
        return ev.battery !== null && ev.battery !== undefined ? `${SVG_ICONS.earbuds}<span>${ev.battery}%</span>` : 'Audio';
    }
    return ev.state === 'connected' ? 'Paired' : 'Off';
}

function getTypeClass(evType) {
    if (evType === 'charging' || evType === 'charging-update') return 'charging';
    if (evType === 'wifi') return 'wifi';
    if (evType === 'earbuds') return 'earbuds';
    return 'bluetooth';
}

ipcRenderer.on('activity-pill-state', (event, state) => {
    if (!state) return;
    if (state.active && state.event && !isExpanded) {
        const ev = state.event;
        const tClass = getTypeClass(ev.type);
        const isUpdate = (ev.type === 'charging-update');

        islandContainer.classList.remove('collapsed', 'expanded');
        islandContainer.classList.add('activity-mode');
        activityPillView.style.display = 'flex';

        if (!isUpdate) {
            activityVisual.className = `activity-visual type-${tClass}`;
            activityVisual.innerHTML = getHardwareSvg(ev.type);
            playFuturisticChime(tClass === 'charging' ? 'save' : 'wink');
        }

        activityTitle.textContent = ev.title || 'Connected';
        activitySubtitle.textContent = ev.subtitle || '';
        activityMetricBadge.className = `activity-metric-badge badge-${tClass}`;
        activityMetricText.innerHTML = getMetricBadgeForEvent(ev);
        activityMetricText.style.display = 'inline-flex';
        activityMetricText.style.alignItems = 'center';
        activityMetricText.style.gap = '4px';

        let barPct = 100;
        if (typeof ev.percent === 'number') barPct = ev.percent;
        else if (typeof ev.signal === 'number') barPct = ev.signal;
        else if (typeof ev.battery === 'number') barPct = ev.battery;
        if (activityProgressFill) {
            activityProgressFill.style.width = `${Math.max(8, Math.min(100, barPct))}%`;
        }
    } else if (!state.active && !isExpanded) {
        islandContainer.classList.remove('activity-mode');
        islandContainer.classList.add('collapsed');
        activityPillView.style.display = 'none';
        miniEyes.resume();
    }
});

ipcRenderer.on('hardware-event', (event, ev) => {
    if (!ev) return;
    if (isExpanded && expandedHwBanner) {
        const tClass = getTypeClass(ev.type);
        expandedHwIcon.innerHTML = getHardwareSvg(ev.type);
        expandedHwIcon.className = `expanded-hw-icon type-${tClass}`;
        expandedHwTitle.textContent = ev.title || 'Device Update';
        expandedHwSub.textContent = ev.subtitle || '';
        expandedHwPill.innerHTML = getMetricBadgeForEvent(ev);
        expandedHwPill.style.display = 'inline-flex';
        expandedHwPill.style.alignItems = 'center';
        expandedHwPill.style.gap = '3px';
        expandedHwBanner.style.display = 'flex';

        if (ev.type !== 'charging-update') {
            playFuturisticChime(tClass === 'charging' ? 'save' : 'wink');
        }
        if (expandedBannerTimer) clearTimeout(expandedBannerTimer);
        expandedBannerTimer = setTimeout(() => {
            expandedHwBanner.style.display = 'none';
        }, 3800);
    }
});

ipcRenderer.on('device-telemetry', (event, data) => {
    if (!data) return;
    const p = data.power || {};
    const w = data.wifi || {};
    const bt = Array.isArray(data.bluetooth) ? data.bluetooth : [];
    const audio = data.audioOutput || {};

    // Header Battery & Wattage Telemetry inside the Island
    if (typeof p.percent === 'number') {
        if (batteryPct) batteryPct.textContent = `${p.percent}%`;
        if (batteryIcon) batteryIcon.innerHTML = p.online ? SVG_ICONS.bolt : SVG_ICONS.battery;
        if (batteryIndicator) {
            batteryIndicator.className = 'header-battery-pill' + (p.online ? ' charging' : (p.percent <= 20 ? ' low' : ''));
        }
        if (batteryWatts) {
            if (p.online && p.chargeWatts > 0) {
                batteryWatts.textContent = `${p.chargeWatts}W`;
                batteryWatts.style.display = 'inline';
            } else if (!p.online && p.dischargeWatts > 0) {
                batteryWatts.textContent = `${p.dischargeWatts}W`;
                batteryWatts.style.display = 'inline';
            } else if (p.online) {
                batteryWatts.textContent = 'AC';
                batteryWatts.style.display = 'inline';
            } else {
                batteryWatts.style.display = 'none';
            }
        }
    }

    // Header Connectivity Telemetry Pill (Prioritize connected earbuds, else Wi-Fi)
    const connectedAudioBt = bt.find(d => d.isAudio);
    if (hwConnPill && hwConnIcon && hwConnLabel) {
        if (connectedAudioBt || audio.isHeadset) {
            hwConnPill.className = 'header-telemetry-pill earbuds-active';
            hwConnIcon.innerHTML = SVG_ICONS.earbuds;
            const label = connectedAudioBt ? connectedAudioBt.name : (audio.name || 'Earbuds');
            hwConnLabel.textContent = connectedAudioBt && connectedAudioBt.battery >= 0
                ? `${label} ${connectedAudioBt.battery}%`
                : label.replace(/\s*\(Realtek.*\)$/i, '');
        } else if (w.connected) {
            hwConnPill.className = 'header-telemetry-pill';
            hwConnIcon.innerHTML = SVG_ICONS.wifi;
            hwConnLabel.textContent = w.ssid || 'Wi-Fi';
        } else if (bt.length > 0) {
            hwConnPill.className = 'header-telemetry-pill earbuds-active';
            hwConnIcon.innerHTML = SVG_ICONS.bluetooth;
            hwConnLabel.textContent = bt[0].name;
        } else {
            hwConnPill.className = 'header-telemetry-pill';
            hwConnIcon.textContent = '○';
            hwConnLabel.textContent = 'Offline';
        }
    }

    // Stats Tab Power & Wi-Fi Readout
    if (powerWattageBadge) {
        if (p.online) {
            powerWattageBadge.textContent = p.chargeWatts > 0 ? `Charging ${p.chargeWatts}W` : 'AC Power';
            powerWattageBadge.className = 'badge-tag tag-sage';
        } else {
            powerWattageBadge.textContent = `Battery ${p.percent ?? '--'}%`;
            powerWattageBadge.className = 'badge-tag tag-sky';
        }
    }
    if (powerRateText) {
        if (p.online) {
            powerRateText.textContent = p.chargeWatts > 0 ? `Charge: ${p.chargeWatts} W` : 'AC Connected';
        } else {
            powerRateText.textContent = p.dischargeWatts > 0 ? `Draw: ${p.dischargeWatts} W` : 'Battery Mode';
        }
    }
    if (wifiStatText) {
        wifiStatText.textContent = w.connected ? `Wi-Fi: ${w.signal || 0}%` : 'Wi-Fi: Off';
    }
});

// ==========================================
// 5. MEDIA, YOUTUBE THUMBNAIL, ANCHORED TIMELINE & LIVE LYRICS
// ==========================================
function formatTime(seconds) {
    if (!seconds || isNaN(seconds) || seconds <= 0) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
}

function getCurrentPlayPosition() {
    if (isScrubbing) return anchorPlayPosition;
    if (!isPlaying) return anchorPlayPosition;
    const elapsed = (performance.now() - anchorTimestamp) / 1000;
    const pos = anchorPlayPosition + Math.max(0, elapsed);
    return localDuration > 0 ? Math.min(localDuration, pos) : pos;
}

function updateArtworkDisplay(src) {
    const clean = src || '';
    if (clean === activeArtworkSrc) return;
    activeArtworkSrc = clean;

    if (clean) {
        mediaThumbImg.onload = () => {
            mediaThumbImg.style.display = 'block';
            vinylDisc.style.display = 'none';
        };
        mediaThumbImg.onerror = () => {
            mediaThumbImg.style.display = 'none';
            vinylDisc.style.display = 'flex';
        };
        mediaThumbImg.src = clean;
    } else {
        mediaThumbImg.style.display = 'none';
        vinylDisc.style.display = 'flex';
    }
}

function updateProgressDisplay() {
    const currentPos = getCurrentPlayPosition();
    timeCurrent.textContent = formatTime(currentPos);

    if (localDuration > 0) {
        timeTotal.textContent = formatTime(localDuration);
        const percent = Math.min(100, Math.max(0, (currentPos / localDuration) * 100));
        timelineProgress.classList.remove('streaming-pulse');
        timelineProgress.style.width = `${percent}%`;
    } else if (isPlaying) {
        timeTotal.textContent = '--:--';
        timelineProgress.classList.add('streaming-pulse');
    } else {
        timeTotal.textContent = '0:00';
        timelineProgress.classList.remove('streaming-pulse');
        timelineProgress.style.width = '0%';
    }

    syncActiveLyricLine(currentPos);
}

// Smooth 200ms anchored progress + lyrics ticker
setInterval(() => {
    if (isPlaying && !isScrubbing) {
        updateProgressDisplay();
    }
}, 200);

function updateSyncOffsetLabel() {
    if (!syncOffsetLabel) return;
    const sign = lyricsSyncOffset > 0 ? '+' : '';
    syncOffsetLabel.textContent = `${sign}${lyricsSyncOffset.toFixed(1)}s`;
}

if (btnSyncMinus) {
    btnSyncMinus.addEventListener('click', () => {
        lyricsSyncOffset = Math.round((lyricsSyncOffset - 0.5) * 10) / 10;
        updateSyncOffsetLabel();
        syncActiveLyricLine(getCurrentPlayPosition(), true);
    });
}

if (btnSyncPlus) {
    btnSyncPlus.addEventListener('click', () => {
        lyricsSyncOffset = Math.round((lyricsSyncOffset + 0.5) * 10) / 10;
        updateSyncOffsetLabel();
        syncActiveLyricLine(getCurrentPlayPosition(), true);
    });
}

function getTimelineRatio(e) {
    const rect = timelineClickableArea.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    return Math.max(0, Math.min(1, clickX / (rect.width || 1)));
}

timelineClickableArea.addEventListener('mousemove', (e) => {
    timelineClickableArea.classList.add('tooltip-active');
    if (timelineTooltip) {
        const ratio = getTimelineRatio(e);
        const rect = timelineClickableArea.getBoundingClientRect();
        const tooltipX = Math.max(16, Math.min(rect.width - 16, e.clientX - rect.left));
        timelineTooltip.style.left = `${tooltipX}px`;
        timelineTooltip.textContent = localDuration > 0
            ? formatTime(Math.round(ratio * localDuration))
            : formatTime(getCurrentPlayPosition());
    }
});

timelineClickableArea.addEventListener('mouseleave', () => {
    if (!isScrubbing) {
        timelineClickableArea.classList.remove('tooltip-active');
    }
});

timelineClickableArea.addEventListener('mousedown', (e) => {
    e.preventDefault();
    isScrubbing = true;
    timelineClickableArea.classList.add('scrubbing');
    timelineProgress.classList.add('no-transition');

    const ratio = getTimelineRatio(e);
    if (localDuration > 0) {
        anchorPlayPosition = ratio * localDuration;
        anchorTimestamp = performance.now();
    }
    updateProgressDisplay();
});

window.addEventListener('mousemove', (e) => {
    if (!isScrubbing) return;
    const ratio = getTimelineRatio(e);
    if (localDuration > 0) {
        anchorPlayPosition = ratio * localDuration;
        anchorTimestamp = performance.now();
    }
    updateProgressDisplay();

    if (timelineTooltip) {
        const rect = timelineClickableArea.getBoundingClientRect();
        const tooltipX = Math.max(16, Math.min(rect.width - 16, e.clientX - rect.left));
        timelineTooltip.style.left = `${tooltipX}px`;
        const previewSeconds = localDuration > 0 ? Math.round(ratio * localDuration) : Math.round(anchorPlayPosition);
        timelineTooltip.textContent = formatTime(previewSeconds);
    }
});

function performSeek(targetSeconds) {
    anchorPlayPosition = Math.max(0, targetSeconds);
    anchorTimestamp = performance.now();
    seekCooldown = Date.now() + 2000;
    updateProgressDisplay();
    syncActiveLyricLine(anchorPlayPosition, true);
    ipcRenderer.send('media-action', { action: 'seek', param: Math.round(targetSeconds) });
}

window.addEventListener('mouseup', () => {
    if (!isScrubbing) return;
    isScrubbing = false;
    timelineClickableArea.classList.remove('scrubbing');
    timelineProgress.classList.remove('no-transition');
    performSeek(anchorPlayPosition);
});

timelineClickableArea.addEventListener('click', (e) => {
    const ratio = getTimelineRatio(e);
    if (localDuration > 0) {
        performSeek(Math.round(ratio * localDuration));
    }
});

ipcRenderer.on('media-update', (event, data) => {
    if (!data) return;
    currentMediaState = data;
    renderMedia(data);
});

function renderMedia(data) {
    const wasPlaying = isPlaying;
    isPlaying = (data.status === 'Playing');
    const hasMedia = Boolean(data.success && data.title);

    miniEyes.setMusicPlaying(isPlaying);
    largeEyes.setMusicPlaying(isPlaying);

    if (miniAudioDot) {
        miniAudioDot.style.display = isPlaying ? 'flex' : 'none';
    }

    if (isPlaying) {
        vinylDisc.classList.add('spinning');
        playIcon.style.display = 'none';
        pauseIcon.style.display = 'block';
        mediaStatusBadge.textContent = 'Playing';
        mediaStatusBadge.classList.add('playing');
        if (btnLyricsPlayPause) btnLyricsPlayPause.textContent = 'Pause';
        if (isExpanded) startAudioWave();
    } else {
        vinylDisc.classList.remove('spinning');
        playIcon.style.display = 'block';
        pauseIcon.style.display = 'none';
        mediaStatusBadge.textContent = hasMedia ? 'Paused' : 'Idle';
        mediaStatusBadge.classList.remove('playing');
        if (btnLyricsPlayPause) btnLyricsPlayPause.textContent = 'Play';
        stopAudioWave();
    }

    if (hasMedia) {
        trackTitle.textContent = data.title || 'Playing Media';
        if (lyricsTrackChip) lyricsTrackChip.textContent = data.title || 'Live Lyrics';
        trackArtist.textContent = (data.artist || 'Unknown Artist') + (data.albumTitle ? ` • ${data.albumTitle}` : '');

        let sourceName = 'Media';
        const src = (data.source || '').toLowerCase();
        const titleLow = (data.title || '').toLowerCase();
        const fgLow = (data.fgTitle || '').toLowerCase();
        if (src.includes('spotify')) sourceName = 'Spotify';
        else if (titleLow.includes('youtube') || fgLow.includes('youtube') || src.includes('chrome') || src.includes('brave') || src.includes('msedge') || src.includes('firefox')) {
            sourceName = 'YouTube';
        } else if (src.includes('applemusic') || src.includes('itunes')) sourceName = 'Apple Music';
        else if (src.includes('vlc')) sourceName = 'VLC';
        else if (src.includes('pulse') || src.includes('phone')) sourceName = 'Phone Link';
        mediaSourceBadge.textContent = sourceName;

        // Artwork Priority: native GSMTC thumbnail > iTunes fallback artwork
        nativeThumbSrc = data.thumbnail || '';
        updateArtworkDisplay(nativeThumbSrc || fallbackThumbSrc);

        const trackKey = data.trackKey || `${data.title}|${data.artist}`;
        if (trackKey !== lastMediaKey) {
            lastMediaKey = trackKey;
            fallbackThumbSrc = '';
            lastReportedPos = typeof data.position === 'number' ? data.position : -1;
            hasLivePosition = Boolean(data.timelineValid && (data.position > 0 || data.duration > 0));
            anchorPlayPosition = (typeof data.position === 'number' && data.position >= 0) ? data.position : 0;
            anchorTimestamp = performance.now();
            localDuration = (typeof data.duration === 'number' && data.duration > 0) ? data.duration : 0;
            lyricsSyncOffset = 0;
            updateSyncOffsetLabel();
            seekCooldown = 0;
            updateArtworkDisplay(nativeThumbSrc || '');
        } else {
            if (typeof data.duration === 'number' && data.duration > 0) {
                localDuration = data.duration;
            }
            if (wasPlaying && !isPlaying) {
                anchorPlayPosition = getCurrentPlayPosition();
                anchorTimestamp = performance.now();
            } else if (!wasPlaying && isPlaying) {
                anchorTimestamp = performance.now();
            }

            const now = Date.now();
            if (!isScrubbing && now > seekCooldown && typeof data.position === 'number' && data.position >= 0) {
                const posChanged = Math.abs(data.position - lastReportedPos) > 0.15;
                if (posChanged || data.position > 0) {
                    lastReportedPos = data.position;
                    if (data.position > 0) hasLivePosition = true;
                }
                if (hasLivePosition || (posChanged && data.timelineValid)) {
                    const predicted = getCurrentPlayPosition();
                    if (Math.abs(predicted - data.position) > 1.35) {
                        anchorPlayPosition = data.position;
                        anchorTimestamp = performance.now();
                    }
                }
            }
        }
        updateProgressDisplay();
    } else {
        lastMediaKey = '';
        lastReportedPos = -1;
        hasLivePosition = false;
        nativeThumbSrc = '';
        fallbackThumbSrc = '';
        updateArtworkDisplay('');
        anchorPlayPosition = 0;
        anchorTimestamp = performance.now();
        localDuration = 0;
        trackTitle.textContent = 'Ready for Media';
        if (lyricsTrackChip) lyricsTrackChip.textContent = 'Live Lyrics';
        trackArtist.textContent = 'Play music on YouTube, Spotify, or any player';
        mediaSourceBadge.textContent = 'Idle';
        timelineProgress.classList.remove('streaming-pulse');
        timelineProgress.style.width = '0%';
        timeCurrent.textContent = '0:00';
        timeTotal.textContent = '0:00';
    }
}

// ==========================================
// 5B. APPLE-STYLED BLURRED LYRICS ENGINE
// ==========================================
ipcRenderer.on('lyrics-update', (event, data) => {
    if (!data) return;
    currentLyricsData = data;
    activeLyricIndex = -1;

    if (data.fallbackArtwork && !nativeThumbSrc) {
        fallbackThumbSrc = data.fallbackArtwork;
        updateArtworkDisplay(fallbackThumbSrc);
    }

    // Adopt track duration from LRCLIB / iTunes if Windows GSMTC didn't expose one
    if (typeof data.duration === 'number' && data.duration > 0 && localDuration <= 0) {
        localDuration = data.duration;
        updateProgressDisplay();
    }

    renderLyricsCard(data);
});

function buildTimedLines(data) {
    if (data.synced && Array.isArray(data.lines) && data.lines.length > 0) {
        return data.lines;
    }
    if (Array.isArray(data.plainLines) && data.plainLines.length > 0) {
        const span = (localDuration > 15 ? localDuration : Math.max(120, data.plainLines.length * 4)) * 0.93;
        return data.plainLines.map((text, idx) => ({
            time: Math.round(((idx / data.plainLines.length) * span) * 10) / 10,
            text
        }));
    }
    return [];
}

function renderLyricsCard(data) {
    if (!lyricsScrollArea || !lyricsStatusBadge) return;

    if (data.status === 'loading') {
        timedLyricsCache = [];
        lyricsStatusBadge.textContent = 'Searching...';
        lyricsStatusBadge.className = 'lyrics-badge tag-sand';
        lyricsScrollArea.innerHTML = `<div class="lyric-placeholder">Finding synchronized lyrics...</div>`;
        return;
    }

    if (data.status === 'idle') {
        timedLyricsCache = [];
        lyricsStatusBadge.textContent = 'Ready';
        lyricsStatusBadge.className = 'lyrics-badge tag-lavender';
        lyricsScrollArea.innerHTML = `<div class="lyric-placeholder">Play a track on YouTube or Spotify to follow synced lyrics</div>`;
        return;
    }

    timedLyricsCache = buildTimedLines(data);
    if (timedLyricsCache.length > 0) {
        const isTrueSync = Boolean(data.synced);
        lyricsStatusBadge.textContent = isTrueSync ? 'Synced LRC' : 'Auto-Paced';
        lyricsStatusBadge.className = isTrueSync ? 'lyrics-badge tag-sage' : 'lyrics-badge tag-sky';

        lyricsScrollArea.innerHTML = timedLyricsCache.map((line, idx) =>
            `<div class="lyric-line synced-clickable" data-idx="${idx}" data-time="${line.time}">${escapeHtml(line.text)}</div>`
        ).join('');

        lyricsScrollArea.querySelectorAll('.lyric-line').forEach(el => {
            el.addEventListener('click', () => {
                const t = parseFloat(el.dataset.time);
                if (!isNaN(t)) performSeek(t);
            });
        });

        activeLyricIndex = -99; // Force initial class distribution
        syncActiveLyricLine(getCurrentPlayPosition(), true);
        return;
    }

    if (data.instrumental) {
        lyricsStatusBadge.textContent = 'Instrumental';
        lyricsStatusBadge.className = 'lyrics-badge tag-lavender';
        lyricsScrollArea.innerHTML = `<div class="lyric-placeholder">Instrumental track</div>`;
    } else {
        lyricsStatusBadge.textContent = 'Unavailable';
        lyricsStatusBadge.className = 'lyrics-badge tag-sand';
        lyricsScrollArea.innerHTML = `<div class="lyric-placeholder">No lyrics available for this title</div>`;
    }
}

function escapeHtml(str) {
    return (str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function scrollToActiveLyric(instant = false) {
    if (!lyricsScrollArea) return;
    if (activeLyricIndex < 0) {
        lyricsScrollArea.scrollTo({
            top: 0,
            behavior: instant ? 'auto' : 'smooth'
        });
        return;
    }
    const el = lyricsScrollArea.querySelector(`.lyric-line[data-idx="${activeLyricIndex}"]`);
    if (!el || lyricsScrollArea.clientHeight <= 0) return;
    const areaRect = lyricsScrollArea.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    const relativeTop = (elRect.top - areaRect.top) + lyricsScrollArea.scrollTop;
    const targetTop = Math.max(0, relativeTop - (lyricsScrollArea.clientHeight / 2) + (el.clientHeight / 2));
    lyricsScrollArea.scrollTo({
        top: targetTop,
        behavior: instant ? 'auto' : 'smooth'
    });
}

function scheduleLyricScroll(instant = false) {
    scrollToActiveLyric(instant);
    requestAnimationFrame(() => scrollToActiveLyric(instant));
    setTimeout(() => scrollToActiveLyric(instant), 60);
}

function syncActiveLyricLine(currentPos, forceScroll = false) {
    if (!timedLyricsCache || timedLyricsCache.length === 0) return;

    let newIdx = -1;
    const lookupTime = currentPos + lyricsSyncOffset + 0.25;
    for (let i = 0; i < timedLyricsCache.length; i++) {
        if (timedLyricsCache[i].time <= lookupTime) {
            newIdx = i;
        } else {
            break;
        }
    }

    if (newIdx !== activeLyricIndex || forceScroll) {
        activeLyricIndex = newIdx;
        const focusIdx = activeLyricIndex >= 0 ? activeLyricIndex : 0;
        const nodes = lyricsScrollArea.querySelectorAll('.lyric-line');

        nodes.forEach((node, idx) => {
            const dist = Math.abs(idx - focusIdx);
            const isActive = (idx === activeLyricIndex);
            const isUpNext = (activeLyricIndex === -1 && idx === 0);
            const isPast = (activeLyricIndex >= 0 && idx < activeLyricIndex);

            node.classList.toggle('active', isActive);
            node.classList.toggle('up-next', isUpNext);
            node.classList.toggle('past', isPast);
            node.classList.toggle('dist-1', !isActive && !isUpNext && dist === 1);
            node.classList.toggle('dist-2', !isActive && !isUpNext && dist === 2);
            node.classList.toggle('dist-3', !isActive && !isUpNext && dist >= 3);
        });

        if (isExpanded) {
            scheduleLyricScroll(forceScroll);
        }
    }
}

// Playback Buttons
btnPlayPause.addEventListener('click', (e) => {
    e.stopPropagation();
    if (isPlaying) {
        anchorPlayPosition = getCurrentPlayPosition();
        isPlaying = false;
    } else {
        anchorTimestamp = performance.now();
        isPlaying = true;
    }
    largeEyes.triggerBlink();
    ipcRenderer.send('media-action', { action: 'playpause' });
});

btnNext.addEventListener('click', (e) => {
    e.stopPropagation();
    largeEyes.lookAt(0.85, 0);
    setTimeout(() => largeEyes.lookAt(0, 0), 350);
    ipcRenderer.send('media-action', { action: 'next' });
});

btnPrev.addEventListener('click', (e) => {
    e.stopPropagation();
    largeEyes.lookAt(-0.85, 0);
    setTimeout(() => largeEyes.lookAt(0, 0), 350);
    ipcRenderer.send('media-action', { action: 'prev' });
});

btnMute.addEventListener('click', () => ipcRenderer.send('media-action', { action: 'mute' }));
btnVolUp.addEventListener('click', () => ipcRenderer.send('media-action', { action: 'volup' }));
btnVolDown.addEventListener('click', () => ipcRenderer.send('media-action', { action: 'voldown' }));

// Audio Spectrum Visualizer (Soft Pastel Wave / Bars / Pulse)
const waveCtx = mediaWaveCanvas.getContext('2d');
const waveBars = 9;
const barHeights = new Array(waveBars).fill(3);
let activeVisualizerMode = 'wave';

function startAudioWave() {
    if (waveAnimFrameId) return;
    let phase = 0;
    const animateWave = () => {
        if (!isPlaying || !isExpanded) {
            waveAnimFrameId = null;
            return;
        }
        phase += 0.08;
        waveCtx.clearRect(0, 0, mediaWaveCanvas.width, mediaWaveCanvas.height);

        if (activeVisualizerMode === 'wave') {
            waveCtx.strokeStyle = 'rgba(147, 197, 253, 0.85)';
            waveCtx.lineWidth = 2;
            waveCtx.lineCap = 'round';
            waveCtx.beginPath();
            for (let x = 2; x < mediaWaveCanvas.width - 2; x += 2) {
                const env = Math.sin((x / mediaWaveCanvas.width) * Math.PI);
                const y = mediaWaveCanvas.height / 2 + Math.sin(phase * 1.4 + x * 0.16) * 6.5 * env;
                if (x === 2) waveCtx.moveTo(x, y);
                else waveCtx.lineTo(x, y);
            }
            waveCtx.stroke();
        } else if (activeVisualizerMode === 'pulse') {
            const p = (Math.sin(phase * 1.6) + 1) / 2;
            const w = 18 + p * 66;
            const grad = waveCtx.createLinearGradient(0, 0, mediaWaveCanvas.width, 0);
            grad.addColorStop(0, 'rgba(147, 197, 253, 0.15)');
            grad.addColorStop(0.5, 'rgba(196, 181, 253, 0.8)');
            grad.addColorStop(1, 'rgba(134, 239, 172, 0.15)');
            waveCtx.fillStyle = grad;
            waveCtx.beginPath();
            waveCtx.roundRect((mediaWaveCanvas.width - w) / 2, mediaWaveCanvas.height / 2 - 2.5, w, 5, 3);
            waveCtx.fill();
        } else {
            const barWidth = 5;
            const barGap = 4;
            const startX = (mediaWaveCanvas.width - (waveBars * (barWidth + barGap) - barGap)) / 2;
            for (let i = 0; i < waveBars; i++) {
                const target = 3 + Math.abs(Math.sin(phase + i * 0.7)) * 13;
                barHeights[i] += (target - barHeights[i]) * 0.22;
                const h = Math.max(2, barHeights[i]);
                const x = startX + i * (barWidth + barGap);
                const y = (mediaWaveCanvas.height - h) / 2;
                waveCtx.fillStyle = i % 2 === 0 ? 'rgba(147, 197, 253, 0.85)' : 'rgba(196, 181, 253, 0.8)';
                waveCtx.beginPath();
                waveCtx.roundRect(x, y, barWidth, h, 2);
                waveCtx.fill();
            }
        }
        waveAnimFrameId = requestAnimationFrame(animateWave);
    };
    waveAnimFrameId = requestAnimationFrame(animateWave);
}

function stopAudioWave() {
    if (waveAnimFrameId) {
        cancelAnimationFrame(waveAnimFrameId);
        waveAnimFrameId = null;
    }
    waveCtx.clearRect(0, 0, mediaWaveCanvas.width, mediaWaveCanvas.height);
}

// ==========================================
// 6. HARDWARE MONITORING (RAM, CPU, STORAGE, PROCESSES)
// ==========================================
ipcRenderer.on('system-stats', (event, stats) => {
    if (!stats) return;

    if (stats.mem) {
        ramPercent.textContent = stats.mem.percent;
        ramBarFill.style.width = `${stats.mem.percent}%`;
        ramUsed.textContent = `${stats.mem.usedGB} GB`;
        ramTotal.textContent = `${stats.mem.totalGB} GB`;

        if (stats.mem.percent > 85) {
            ramStatusBadge.textContent = 'High Load';
            ramStatusBadge.className = 'badge-tag tag-rose';
            ramBarFill.className = 'stat-bar-fill fill-rose';
            largeEyes.setHighLoad(true);
            miniEyes.setHighLoad(true);
        } else if (stats.mem.percent > 70) {
            ramStatusBadge.textContent = 'Moderate';
            ramStatusBadge.className = 'badge-tag tag-sand';
            ramBarFill.className = 'stat-bar-fill fill-sand';
            largeEyes.setHighLoad(false);
            miniEyes.setHighLoad(false);
        } else {
            ramStatusBadge.textContent = 'Optimal';
            ramStatusBadge.className = 'badge-tag tag-sky';
            ramBarFill.className = 'stat-bar-fill fill-sky';
            largeEyes.setHighLoad(false);
            miniEyes.setHighLoad(false);
        }
    }

    if (stats.cpu) {
        cpuPercent.textContent = stats.cpu.percent;
        cpuBarFill.style.width = `${stats.cpu.percent}%`;
    }

    if (stats.disks && stats.disks.length > 0) {
        disksContainer.innerHTML = stats.disks.map(d => {
            const colorClass = d.percent > 85 ? 'fill-rose' : (d.percent > 70 ? 'fill-sand' : 'fill-sky');
            return `
                <div class="disk-row">
                    <div class="disk-info-header">
                        <span class="disk-name">Drive ${d.mount} (${d.totalGB} GB Total)</span>
                        <span class="disk-used-text">${d.usedGB} GB used • ${d.freeGB} GB free (${d.percent}%)</span>
                    </div>
                    <div class="stat-bar-track">
                        <div class="stat-bar-fill ${colorClass}" style="width: ${d.percent}%;"></div>
                    </div>
                </div>
            `;
        }).join('');
    }

    if (stats.processes && stats.processes.list) {
        tabAppsCount.textContent = stats.processes.total || 0;
        if (stats.processes.list.length > 0) {
            processList.innerHTML = stats.processes.list.map(p => `
                <div class="proc-item">
                    <div class="proc-left">
                        <div class="proc-dot"></div>
                        <span class="proc-name">${escapeHtml(p.name)}</span>
                        <span class="proc-pid">#${p.pid}</span>
                    </div>
                    <div class="proc-right">
                        <span class="proc-mem">${p.memMB} MB</span>
                        <button class="proc-kill-btn" data-pid="${p.pid}" title="End Process">End</button>
                    </div>
                </div>
            `).join('');

            document.querySelectorAll('.proc-kill-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const pid = e.target.dataset.pid;
                    if (pid) {
                        e.target.textContent = '...';
                        ipcRenderer.send('system-action', { action: 'kill', pid });
                    }
                });
            });
        }
    }
});

btnOpenTaskmgr.addEventListener('click', () => ipcRenderer.send('system-action', { action: 'taskmgr' }));

// Simulation Preview Buttons in Robo Lab
simPillBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        const simType = btn.dataset.sim;
        if (simType) {
            ipcRenderer.send('simulate-hardware-event', simType);
        }
    });
});

// Tools Actions
toolSnip.addEventListener('click', () => ipcRenderer.send('system-action', { action: 'snip' }));
toolTaskmgr.addEventListener('click', () => ipcRenderer.send('system-action', { action: 'taskmgr' }));
if (toolCalc) toolCalc.addEventListener('click', () => ipcRenderer.send('system-action', { action: 'calc' }));
if (toolNotepad) toolNotepad.addEventListener('click', () => ipcRenderer.send('system-action', { action: 'notepad' }));
if (toolTerminal) toolTerminal.addEventListener('click', () => ipcRenderer.send('system-action', { action: 'terminal' }));
if (toolSound) toolSound.addEventListener('click', () => ipcRenderer.send('system-action', { action: 'sound' }));
if (toolHide) toolHide.addEventListener('click', () => ipcRenderer.send('hide-island'));
toolSettings.addEventListener('click', () => ipcRenderer.send('system-action', { action: 'settings' }));
toolLock.addEventListener('click', () => ipcRenderer.send('system-action', { action: 'lock' }));

// Toast Notification Engine
let toastTimer = null;
function showToast(text, duration = 1800) {
    if (!islandToast) return;
    islandToast.textContent = text;
    islandToast.style.display = 'block';
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        islandToast.style.display = 'none';
    }, duration);
}

// Auto-Hide & Hardware Settings
if (chkAutoHideVideo) {
    chkAutoHideVideo.addEventListener('change', (e) => {
        ipcRenderer.send('set-autohide-video', e.target.checked);
        showToast(e.target.checked ? 'Video auto-hide active' : 'Video auto-hide disabled');
    });
}

if (chkAutoHideIdle) {
    chkAutoHideIdle.addEventListener('change', (e) => {
        ipcRenderer.send('set-autohide-browsing', e.target.checked);
        showToast(e.target.checked ? 'Browser auto-hide active' : 'Browser auto-hide disabled');
    });
}

if (chkHwAlerts) {
    chkHwAlerts.addEventListener('change', (e) => {
        ipcRenderer.send('set-hardware-alerts', e.target.checked);
        savePersistentSetting('hardwareAlerts', e.target.checked);
    });
}

ipcRenderer.on('island-visibility-changed', (event, visible) => {
    if (visible) {
        islandContainer.classList.remove('hiding');
        miniEyes.resume();
        miniEyes.triggerWink();
    } else {
        islandContainer.classList.add('hiding');
    }
});

if (btnTrimMem) {
    btnTrimMem.addEventListener('click', () => {
        btnTrimMem.textContent = '...';
        ipcRenderer.send('system-action', { action: 'trim-mem' });
        setTimeout(() => {
            btnTrimMem.textContent = 'Done';
            setTimeout(() => { btnTrimMem.textContent = 'Trim'; }, 1400);
        }, 700);
    });
}

// Clipboard Preview
function updateClipboardPreview() {
    try {
        const text = clipboard.readText();
        if (text && text.trim().length > 0) {
            clipPreviewText.textContent = text.length > 140 ? text.slice(0, 140) + '...' : text;
            clipCharCount.textContent = `${text.length} chars`;
        } else {
            clipPreviewText.textContent = 'Clipboard is empty';
            clipCharCount.textContent = '0 chars';
        }
    } catch (e) {
        clipPreviewText.textContent = 'Clipboard unavailable';
    }
}

if (btnClipRefresh) {
    btnClipRefresh.addEventListener('click', () => {
        updateClipboardPreview();
        btnClipRefresh.textContent = '✓';
        setTimeout(() => { btnClipRefresh.textContent = '↻'; }, 700);
    });
}
if (btnClipCopy) {
    btnClipCopy.addEventListener('click', () => {
        const current = clipboard.readText();
        if (current) {
            btnClipCopy.textContent = 'Copied';
            setTimeout(() => { btnClipCopy.textContent = 'Copy'; }, 1000);
        }
    });
}
if (btnClipClear) {
    btnClipClear.addEventListener('click', () => {
        clipboard.clear();
        updateClipboardPreview();
    });
}

// Mood sync from context menu
ipcRenderer.on('set-mood', (event, mood) => {
    if (!mood) return;
    largeEyes.setMood(mood);
    miniEyes.setMood(mood);
    if (roboMoodTag) roboMoodTag.textContent = `Mood: ${mood.toUpperCase()}`;
    moodBtns.forEach(b => b.classList.toggle('active', b.dataset.mood === mood));
});

ipcRenderer.send('toggle-cursor-tracking', true);

// ==========================================
// 7. SOFT AUDIO CHIMES (WEB AUDIO API)
// ==========================================
let audioCtx = null;
let soundEffectsEnabled = true;

function getAudioContext() {
    if (!audioCtx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (AudioContext) audioCtx = new AudioContext();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    return audioCtx;
}

function playFuturisticChime(type = 'wink') {
    if (!soundEffectsEnabled) return;
    try {
        const ctx = getAudioContext();
        if (!ctx) return;
        const now = ctx.currentTime;

        if (type === 'wink') {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(520, now);
            osc.frequency.exponentialRampToValueAtTime(740, now + 0.12);
            gain.gain.setValueAtTime(0.05, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.14);
        } else if (type === 'timer') {
            [440, 554, 659].forEach((freq, idx) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now + idx * 0.11);
                gain.gain.setValueAtTime(0.07, now + idx * 0.11);
                gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.42);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now + idx * 0.11);
                osc.stop(now + idx * 0.11 + 0.45);
            });
        } else if (type === 'save') {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(640, now);
            gain.gain.setValueAtTime(0.04, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.09);
        }
    } catch (e) {}
}

// ==========================================
// 8. PERSISTENT SETTINGS ENGINE
// ==========================================
function savePersistentSetting(key, value) {
    ipcRenderer.send('save-setting', { key, value });
    playFuturisticChime('save');
    showToast(`Saved: ${key}`);
}

function loadSavedSettings() {
    ipcRenderer.send('get-settings');
}

ipcRenderer.on('settings-loaded', (event, settings) => {
    if (!settings) return;

    if (settings.mood) {
        largeEyes.setMood(settings.mood);
        miniEyes.setMood(settings.mood);
        if (roboMoodTag) roboMoodTag.textContent = `Mood: ${settings.mood.toUpperCase()}`;
        moodBtns.forEach(b => b.classList.toggle('active', b.dataset.mood === settings.mood));
    }

    if (settings.eyeColor) {
        largeEyes.setColor(settings.eyeColor);
        miniEyes.setColor(settings.eyeColor);
        colorSwatches.forEach(s => s.classList.toggle('active', s.dataset.color === settings.eyeColor));
    }

    if (chkRainbowMode) {
        chkRainbowMode.checked = Boolean(settings.rainbowMode);
        largeEyes.setRainbow(settings.rainbowMode);
        miniEyes.setRainbow(settings.rainbowMode);
    }

    if (chkFollowMouse) {
        const follow = settings.followMouse !== false;
        chkFollowMouse.checked = follow;
        canTrackMouse = follow;
        largeEyes.trackMouse = follow;
        miniEyes.trackMouse = follow;
    }

    if (chkAutoHideVideo) chkAutoHideVideo.checked = Boolean(settings.autohideVideo);
    if (chkAutoHideIdle) chkAutoHideIdle.checked = Boolean(settings.autohideBrowsing);
    if (chkHoverPeek) chkHoverPeek.checked = settings.hoverPeek !== false;
    if (chkHwAlerts) chkHwAlerts.checked = settings.hardwareAlerts !== false;

    if (chkSoundFx) {
        soundEffectsEnabled = settings.soundEffects !== false;
        chkSoundFx.checked = soundEffectsEnabled;
    }

    if (typeof settings.volume === 'number' && volSlider) {
        volSlider.value = settings.volume;
        if (volPctText) volPctText.textContent = `${settings.volume}%`;
    }

    if (settings.visualizerMode) {
        activeVisualizerMode = settings.visualizerMode;
        vizBtns.forEach(btn => btn.classList.toggle('active', btn.dataset.viz === activeVisualizerMode));
    }
});

if (chkRainbowMode) {
    chkRainbowMode.addEventListener('change', (e) => {
        const isRainbow = e.target.checked;
        largeEyes.setRainbow(isRainbow);
        miniEyes.setRainbow(isRainbow);
        savePersistentSetting('rainbowMode', isRainbow);
    });
}

if (chkHoverPeek) {
    chkHoverPeek.addEventListener('change', (e) => {
        ipcRenderer.send('set-hover-peek', e.target.checked);
        savePersistentSetting('hoverPeek', e.target.checked);
    });
}

if (chkSoundFx) {
    chkSoundFx.addEventListener('change', (e) => {
        soundEffectsEnabled = e.target.checked;
        savePersistentSetting('soundEffects', soundEffectsEnabled);
    });
}

moodBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        moodBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const mood = btn.dataset.mood;
        largeEyes.setMood(mood);
        miniEyes.setMood(mood);
        roboMoodTag.textContent = `Mood: ${mood.toUpperCase()}`;
        savePersistentSetting('mood', mood);
        playFuturisticChime('wink');
    });
});

colorSwatches.forEach(swatch => {
    swatch.addEventListener('click', () => {
        colorSwatches.forEach(s => s.classList.remove('active'));
        swatch.classList.add('active');
        const color = swatch.dataset.color;
        if (chkRainbowMode) chkRainbowMode.checked = false;
        largeEyes.setRainbow(false);
        miniEyes.setRainbow(false);
        largeEyes.setColor(color);
        miniEyes.setColor(color);
        savePersistentSetting('eyeColor', color);
        savePersistentSetting('rainbowMode', false);
    });
});

// Visualizer & Volume Slider
const vizBtns = document.querySelectorAll('.viz-btn');
const volSlider = document.getElementById('vol-slider');
const volPctText = document.getElementById('vol-pct-text');

vizBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        vizBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeVisualizerMode = btn.dataset.viz;
        savePersistentSetting('visualizerMode', activeVisualizerMode);
    });
});

if (volSlider) {
    volSlider.addEventListener('input', (e) => {
        const val = parseInt(e.target.value, 10);
        if (volPctText) volPctText.textContent = `${val}%`;
    });
    volSlider.addEventListener('change', (e) => {
        const val = parseInt(e.target.value, 10);
        savePersistentSetting('volume', val);
    });
}

// ==========================================
// 9. FOCUS TIMER
// ==========================================
const pomoTimeDisplay = document.getElementById('pomo-time-display');
const pomoProgressBar = document.getElementById('pomo-progress-bar');
const pomoStatusTag = document.getElementById('pomo-status-tag');
const btnPomoToggle = document.getElementById('btn-pomo-toggle');
const btnPomoReset = document.getElementById('btn-pomo-reset');
const pomoPresetBtns = document.querySelectorAll('.pomo-preset-btn');

let pomoTotalSeconds = 25 * 60;
let pomoRemainingSeconds = 25 * 60;
let pomoTimerId = null;
let isPomoRunning = false;

function renderPomoDisplay() {
    const m = Math.floor(pomoRemainingSeconds / 60);
    const s = pomoRemainingSeconds % 60;
    if (pomoTimeDisplay) pomoTimeDisplay.textContent = `${m}:${s < 10 ? '0' : ''}${s}`;
    if (pomoProgressBar) {
        const elapsed = pomoTotalSeconds - pomoRemainingSeconds;
        const pct = pomoTotalSeconds > 0 ? Math.min(100, Math.max(0, (elapsed / pomoTotalSeconds) * 100)) : 0;
        pomoProgressBar.style.width = `${pct}%`;
    }
}

pomoPresetBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        pomoPresetBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const mins = parseInt(btn.dataset.mins, 10) || 25;
        pomoTotalSeconds = mins * 60;
        pomoRemainingSeconds = pomoTotalSeconds;
        if (isPomoRunning) {
            clearInterval(pomoTimerId);
            isPomoRunning = false;
            btnPomoToggle.textContent = '▶ Start Focus';
        }
        if (pomoStatusTag) {
            pomoStatusTag.textContent = `${mins}m Set`;
            pomoStatusTag.className = 'pomo-badge tag-sky';
        }
        renderPomoDisplay();
    });
});

if (btnPomoToggle) {
    btnPomoToggle.addEventListener('click', () => {
        if (!isPomoRunning) {
            isPomoRunning = true;
            btnPomoToggle.textContent = '⏸ Pause';
            btnPomoToggle.className = 'pomo-btn secondary';
            if (pomoStatusTag) {
                pomoStatusTag.textContent = 'Focusing';
                pomoStatusTag.className = 'pomo-badge tag-sage';
            }
            largeEyes.setMood('focus');
            miniEyes.setMood('focus');

            pomoTimerId = setInterval(() => {
                if (pomoRemainingSeconds > 0) {
                    pomoRemainingSeconds--;
                    renderPomoDisplay();
                } else {
                    clearInterval(pomoTimerId);
                    isPomoRunning = false;
                    btnPomoToggle.textContent = '▶ Start Focus';
                    btnPomoToggle.className = 'pomo-btn primary';
                    if (pomoStatusTag) {
                        pomoStatusTag.textContent = 'Complete';
                        pomoStatusTag.className = 'pomo-badge tag-lavender';
                    }
                    largeEyes.setMood('excited');
                    miniEyes.setMood('excited');
                    playFuturisticChime('timer');
                    showToast('Focus session completed', 3200);
                }
            }, 1000);
        } else {
            clearInterval(pomoTimerId);
            isPomoRunning = false;
            btnPomoToggle.textContent = '▶ Resume';
            btnPomoToggle.className = 'pomo-btn primary';
            if (pomoStatusTag) {
                pomoStatusTag.textContent = 'Paused';
                pomoStatusTag.className = 'pomo-badge tag-sand';
            }
        }
    });
}

if (btnPomoReset) {
    btnPomoReset.addEventListener('click', () => {
        if (pomoTimerId) clearInterval(pomoTimerId);
        isPomoRunning = false;
        pomoRemainingSeconds = pomoTotalSeconds;
        if (btnPomoToggle) {
            btnPomoToggle.textContent = '▶ Start Focus';
            btnPomoToggle.className = 'pomo-btn primary';
        }
        if (pomoStatusTag) {
            pomoStatusTag.textContent = 'Ready';
            pomoStatusTag.className = 'pomo-badge tag-sky';
        }
        renderPomoDisplay();
    });
}

// Initial hydration
loadSavedSettings();
ipcRenderer.send('request-initial-data');
