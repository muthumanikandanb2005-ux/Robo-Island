// Smart Lyrics & Metadata Service (Synced LRC via LRCLIB + Artwork Fallback)
const EventEmitter = require('events');

class LyricsService extends EventEmitter {
    constructor() {
        super();
        this.cache = new Map();
        this.currentKey = '';
        this.activeAbort = null;
    }

    /**
     * Clean YouTube / Browser / Player titles and extract { track, artist }
     */
    parseMetadata(rawTitle = '', rawArtist = '') {
        let title = (rawTitle || '').trim();
        let artist = (rawArtist || '').trim();

        // Remove common YouTube / player suffixes & noise
        title = title
            .replace(/\s*-\s*YouTube(\s*Music)?$/i, '')
            .replace(/\s*[\(\[]\s*(official\s*(music\s*)?video|official\s*audio|lyric\s*video|lyrics|audio|mv|hd|4k|hq|visualizer|full\s*video|full\s*song|video\s*song|status|remix|slowed\s*[\+&]\s*reverb)\s*[\)\]]/gi, '')
            .replace(/\s*[\(\[]\s*(feat\.?|ft\.?|with)\s+[^\)\]]+[\)\]]/gi, '')
            .replace(/\|.*$/g, '')
            .replace(/[\u{1F300}-\u{1FAFF}]/gu, '')
            .replace(/\s{2,}/g, ' ')
            .trim();

        // Clean YouTube channel artifacts from artist
        artist = artist
            .replace(/\s*-\s*Topic$/i, '')
            .replace(/VEVO$/i, '')
            .replace(/\s*Official$/i, '')
            .replace(/^Various Artists$/i, '')
            .trim();

        const isGenericArtist = !artist || /^(unknown|youtube|chrome|brave|edge|firefox|media player|idle)$/i.test(artist);

        // Parse "Artist - Track" format common on YouTube videos
        const dashMatch = title.match(/^(.+?)\s+[-–—]\s+(.+)$/);
        let parsedArtist = artist;
        let parsedTrack = title;

        if (dashMatch) {
            const left = dashMatch[1].trim();
            const right = dashMatch[2].trim();
            // Often Left is Artist, Right is Track (unless Left matches already known track/movie or Right is very short)
            if (isGenericArtist || left.toLowerCase() === artist.toLowerCase() || artist.toLowerCase().includes(left.toLowerCase())) {
                parsedArtist = left;
                parsedTrack = right;
            } else {
                // Keep rawArtist if it's clearly a real artist (like Spotify), just strip dash noise if right looks like tag
                parsedTrack = title;
            }
        }

        // Remove trailing ft./feat. outside parens from track name
        parsedTrack = parsedTrack.replace(/\s+(feat\.?|ft\.?)\s+.+$/i, '').trim();

        return {
            track: parsedTrack || title,
            artist: isGenericArtist && parsedArtist === artist ? '' : parsedArtist,
            altTrack: title
        };
    }

    /**
     * Parse [mm:ss.xx] timestamps from LRC formatted string
     */
    parseLrc(lrcText) {
        if (!lrcText || typeof lrcText !== 'string') return [];
        const lines = [];
        const regex = /\[(\d{1,3}):(\d{2})(?:\.(\d{1,3}))?\]/g;

        for (const rawLine of lrcText.split(/\r?\n/)) {
            const timestamps = [];
            let match;
            regex.lastIndex = 0;
            while ((match = regex.exec(rawLine)) !== null) {
                const mins = parseInt(match[1], 10);
                const secs = parseInt(match[2], 10);
                const msRaw = match[3] || '0';
                const ms = parseInt(msRaw.padEnd(3, '0').slice(0, 3), 10);
                timestamps.push(mins * 60 + secs + ms / 1000);
            }
            const cleanText = rawLine.replace(/\[\d{1,3}:\d{2}(?:\.\d{1,3})?\]/g, '').trim();
            if (timestamps.length > 0 && cleanText.length > 0) {
                for (const t of timestamps) {
                    lines.push({ time: t, text: cleanText });
                }
            }
        }

        lines.sort((a, b) => a.time - b.time);
        return lines;
    }

    async fetchJsonWithTimeout(url, timeoutMs = 4800, signal = null) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        const onExternalAbort = () => controller.abort();
        if (signal) signal.addEventListener('abort', onExternalAbort, { once: true });

        try {
            const res = await fetch(url, {
                signal: controller.signal,
                headers: {
                    'User-Agent': 'RoboIsland/1.0.3 (Windows Dynamic Island)'
                }
            });
            if (!res.ok) return null;
            return await res.json();
        } catch (e) {
            return null;
        } finally {
            clearTimeout(timer);
            if (signal) signal.removeEventListener('abort', onExternalAbort);
        }
    }

    pickBestCandidate(candidates, targetTrack, targetArtist, duration) {
        if (!Array.isArray(candidates) || candidates.length === 0) return null;

        const norm = (s) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        const wantTrack = norm(targetTrack);
        const wantArtist = norm(targetArtist);

        let best = null;
        let bestScore = -1e9;

        for (const item of candidates) {
            if (!item.syncedLyrics && !item.plainLyrics) continue;
            let score = 0;
            const cTrack = norm(item.trackName);
            const cArtist = norm(item.artistName);

            if (item.syncedLyrics) score += 60;
            if (wantTrack && cTrack === wantTrack) score += 50;
            else if (wantTrack && (cTrack.includes(wantTrack) || wantTrack.includes(cTrack))) score += 25;

            if (wantArtist && cArtist === wantArtist) score += 35;
            else if (wantArtist && (cArtist.includes(wantArtist) || wantArtist.includes(cArtist))) score += 18;

            if (duration > 0 && typeof item.duration === 'number' && item.duration > 0) {
                const diff = Math.abs(duration - item.duration);
                if (diff <= 3) score += 45;
                else if (diff <= 8) score += 20;
                else if (diff > 25) score -= 25;
            }

            if (score > bestScore) {
                bestScore = score;
                best = item;
            }
        }
        return best;
    }

    async fetchFallbackArtwork(track, artist, signal) {
        if (!track) return null;
        try {
            const term = encodeURIComponent(artist ? `${track} ${artist}` : track);
            const data = await this.fetchJsonWithTimeout(`https://itunes.apple.com/search?term=${term}&media=music&limit=1`, 3500, signal);
            if (data && Array.isArray(data.results) && data.results.length > 0) {
                const art = data.results[0].artworkUrl100 || data.results[0].artworkUrl60;
                if (art) return art.replace('100x100bb', '300x300bb');
            }
        } catch (e) {}
        return null;
    }

    async fetchLyricsForMedia(mediaData) {
        if (!mediaData || !mediaData.success || !mediaData.title) {
            this.currentKey = '';
            return { key: '', found: false, synced: false, lines: [], plainLines: [], status: 'idle' };
        }

        const rawTitle = (mediaData.title || '').trim();
        const rawArtist = (mediaData.artist || '').trim();
        const duration = typeof mediaData.duration === 'number' ? Math.round(mediaData.duration) : 0;
        const key = `${rawTitle}|${rawArtist}`;

        if (key === this.currentKey && this.cache.has(key)) {
            return this.cache.get(key);
        }

        if (this.cache.has(key)) {
            this.currentKey = key;
            return this.cache.get(key);
        }

        this.currentKey = key;
        if (this.activeAbort) {
            try { this.activeAbort.abort(); } catch (e) {}
        }
        this.activeAbort = new AbortController();
        const signal = this.activeAbort.signal;

        const { track, artist, altTrack } = this.parseMetadata(rawTitle, rawArtist);
        if (!track) {
            return { key, found: false, synced: false, lines: [], plainLines: [], status: 'not_found' };
        }

        let match = null;

        // 1. Direct lookup if we have both track & artist
        if (artist) {
            const params = new URLSearchParams({ track_name: track, artist_name: artist });
            if (duration > 0) params.set('duration', String(duration));
            const direct = await this.fetchJsonWithTimeout(`https://lrclib.net/api/get?${params.toString()}`, 4500, signal);
            if (direct && (direct.syncedLyrics || direct.plainLyrics)) {
                match = direct;
            }
        }

        // 2. Smart search with track + artist
        if (!match && !signal.aborted) {
            const q = artist ? `${track} ${artist}` : track;
            const searchRes = await this.fetchJsonWithTimeout(`https://lrclib.net/api/search?q=${encodeURIComponent(q)}`, 5000, signal);
            match = this.pickBestCandidate(searchRes, track, artist, duration);
        }

        // 3. Fallback search by cleaned track name alone (handles YouTube channels != artist)
        if (!match && artist && !signal.aborted) {
            const searchTrack = await this.fetchJsonWithTimeout(`https://lrclib.net/api/search?track_name=${encodeURIComponent(track)}`, 5000, signal);
            match = this.pickBestCandidate(searchTrack, track, '', duration);
        }

        // 4. Fallback search with original unsplit title
        if (!match && altTrack && altTrack !== track && !signal.aborted) {
            const altRes = await this.fetchJsonWithTimeout(`https://lrclib.net/api/search?q=${encodeURIComponent(altTrack)}`, 4500, signal);
            match = this.pickBestCandidate(altRes, altTrack, '', duration);
        }

        // 5. Fallback search stripping any descriptive parentheses like (From "Movie") or (Remastered)
        const noParenTrack = track.replace(/\s*[\(\[][^\)\]]*[\)\]]/g, '').trim();
        if (!match && noParenTrack && noParenTrack !== track && !signal.aborted) {
            const npRes = await this.fetchJsonWithTimeout(`https://lrclib.net/api/search?q=${encodeURIComponent(artist ? `${noParenTrack} ${artist}` : noParenTrack)}`, 4500, signal);
            match = this.pickBestCandidate(npRes, noParenTrack, artist, duration);
        }

        // Check artwork fallback ONLY if GSMTC didn't provide one
        let fallbackArtwork = null;
        if (!mediaData.thumbnail && !signal.aborted) {
            fallbackArtwork = await this.fetchFallbackArtwork(track, artist || (match && match.artistName) || '', signal);
        }

        if (signal.aborted) return null;

        let result;
        if (match) {
            const syncedLines = match.syncedLyrics ? this.parseLrc(match.syncedLyrics) : [];
            const plainLines = match.plainLyrics
                ? match.plainLyrics.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
                : syncedLines.map(l => l.text);

            result = {
                key,
                found: syncedLines.length > 0 || plainLines.length > 0,
                synced: syncedLines.length > 0,
                instrumental: Boolean(match.instrumental),
                trackName: match.trackName || track,
                artistName: match.artistName || artist,
                lines: syncedLines,
                plainLines,
                fallbackArtwork,
                status: syncedLines.length > 0 ? 'synced' : (plainLines.length > 0 ? 'plain' : 'not_found')
            };
        } else {
            result = {
                key,
                found: false,
                synced: false,
                instrumental: false,
                trackName: track,
                artistName: artist,
                lines: [],
                plainLines: [],
                fallbackArtwork,
                status: 'not_found'
            };
        }

        // Keep cache bounded
        if (this.cache.size >= 40) {
            const oldestKey = this.cache.keys().next().value;
            this.cache.delete(oldestKey);
        }
        this.cache.set(key, result);
        return result;
    }
}

module.exports = new LyricsService();
