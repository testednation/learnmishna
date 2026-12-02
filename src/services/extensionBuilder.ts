import { EXTENSION_MISHNAH_BY_LETTER } from '../data/extensionMishnahData';
import { HEBREW_NAME_DICTIONARY } from '../utils/hebrewUtils';

// Pure TypeScript ZIP (Store method, RFC-1951/PKZIP) — zero external dependencies
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function createZipBlob(files: Record<string, string | Uint8Array>): Blob {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const [name, content] of Object.entries(files)) {
    const nameBytes = encoder.encode(name);
    const dataBytes = typeof content === 'string' ? encoder.encode(content) : content;
    const crc = crc32(dataBytes);
    const size = dataBytes.length;

    // Local file header (30 bytes + name)
    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true); // version needed
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // method: store
    lv.setUint16(10, 0, true); // time
    lv.setUint16(12, 0x5921, true); // date
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    local.set(nameBytes, 30);

    localParts.push(local, dataBytes);

    // Central directory header (46 bytes + name)
    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5921, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    central.set(nameBytes, 46);

    centralParts.push(central);
    offset += local.length + dataBytes.length;
  }

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, centralParts.length, true);
  ev.setUint16(10, centralParts.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const blobParts: BlobPart[] = [
    ...localParts.map((u) => new Uint8Array(u)),
    ...centralParts.map((u) => new Uint8Array(u)),
    new Uint8Array(eocd),
  ];
  return new Blob(blobParts, { type: 'application/zip' });
}

export type BrowserTarget = 'chrome' | 'firefox';

function buildManifest(target: BrowserTarget): string {
  const base: Record<string, unknown> = {
    manifest_version: 3,
    name: 'Seder Mishnah — Name Flyout & Study Companion',
    short_name: 'Seder Mishnah',
    version: '1.0.0',
    description:
      'Highlight any Hebrew or English name on any webpage to open vocalized Mishnayot L\u2019ilui Nishmat in a clean distraction-free flyout, completely offline.',
    permissions: ['contextMenus', 'storage'],
    icons: {
      '128': 'icon-128.png',
      '192': 'icon-192.png',
    },
    action: {
      default_title: 'Seder Mishnah',
      default_popup: 'popup.html',
      default_icon: {
        '128': 'icon-128.png',
      },
    },
    content_scripts: [
      {
        matches: ['<all_urls>'],
        js: ['mishnah-data.js', 'content.js'],
        run_at: 'document_idle',
      },
    ],
  };

  if (target === 'chrome') {
    base.background = { service_worker: 'background.js' };
  } else {
    base.background = { scripts: ['background.js'] };
    base.browser_specific_settings = {
      gecko: {
        id: 'seder-mishnah@mishnayot.app',
        strict_min_version: '109.0',
      },
    };
  }

  return JSON.stringify(base, null, 2);
}

function buildBackgroundJs(): string {
  return `const api = typeof browser !== 'undefined' ? browser : chrome;

api.runtime.onInstalled.addListener(() => {
  api.contextMenus.create({
    id: 'seder-mishnah-open-flyout',
    title: 'Learn Mishnayot for "%s" (Seder Mishnah)',
    contexts: ['selection'],
  });
});

api.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'seder-mishnah-open-flyout' && info.selectionText && tab && tab.id) {
    api.tabs.sendMessage(tab.id, {
      type: 'SEDER_MISHNAH_OPEN_NAME',
      text: info.selectionText.trim(),
    });
  }
});
`;
}

function buildMishnahDataJs(appOrigin: string): string {
  const compactDict = HEBREW_NAME_DICTIONARY.map((e) => ({
    e: e.english,
    h: e.hebrew,
    v: e.variants || [],
  }));
  return `window.__SEDER_MISHNAH_ORIGIN__ = ${JSON.stringify(appOrigin)};
window.__SEDER_MISHNAH_DICT__ = ${JSON.stringify(compactDict)};
window.__SEDER_MISHNAH_DATA__ = ${JSON.stringify(EXTENSION_MISHNAH_BY_LETTER)};
`;
}

function buildContentJs(): string {
  return `(() => {
  if (window.__SEDER_MISHNAH_EXT_LOADED__) return;
  window.__SEDER_MISHNAH_EXT_LOADED__ = true;

  const api = typeof browser !== 'undefined' ? browser : chrome;
  const FINAL_MAP = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
  const HEBREW_LETTERS = 'אבגדהוזחטיכלמנסעפצקרשת';
  const NESHAMAH = ['נ', 'ש', 'מ', 'ה'];

  let settings = { triggerMode: 'ask', includeNeshamah: true, darkMode: false };
  let bookmarks = [];
  let hostEl = null;
  let shadow = null;
  let chipEl = null;
  let flyoutOpen = false;
  let currentSelections = [];
  let currentEnglish = '';
  let currentHebrew = '';

  function loadState() {
    try {
      api.storage.local.get(['smSettings', 'smBookmarks'], (res) => {
        if (res && res.smSettings) settings = { ...settings, ...res.smSettings };
        if (res && Array.isArray(res.smBookmarks)) bookmarks = res.smBookmarks;
      });
    } catch {}
  }
  loadState();

  try {
    api.storage.onChanged.addListener((changes) => {
      if (changes.smSettings && changes.smSettings.newValue) {
        settings = { ...settings, ...changes.smSettings.newValue };
      }
      if (changes.smBookmarks && Array.isArray(changes.smBookmarks.newValue)) {
        bookmarks = changes.smBookmarks.newValue;
      }
    });
  } catch {}

  function stripNikud(s) {
    return String(s || '').replace(/[\\u0591-\\u05C7]/g, '');
  }

  function isHebrew(s) {
    return /[\\u0590-\\u05FF]/.test(s);
  }

  function phoneticEnToHe(word) {
    const clean = word.toLowerCase().replace(/[^a-z]/g, '');
    if (!clean) return '';
    let out = '';
    for (let i = 0; i < clean.length; i++) {
      const pair = clean.slice(i, i + 2);
      const ch = clean[i];
      if (pair === 'sh') { out += 'ש'; i++; continue; }
      if (pair === 'ch' || pair === 'kh') { out += 'ח'; i++; continue; }
      if (pair === 'tz' || pair === 'ts') { out += 'צ'; i++; continue; }
      if (pair === 'th') { out += 'ת'; i++; continue; }
      if (pair === 'ph') { out += 'פ'; i++; continue; }
      const map = { a: i === 0 ? 'א' : i === clean.length - 1 ? 'ה' : '', b: 'ב', c: 'ק', d: 'ד', e: i === 0 ? 'א' : '', f: 'פ', g: 'ג', h: 'ה', i: 'י', j: 'י', k: 'כ', l: 'ל', m: 'מ', n: 'נ', o: 'ו', p: 'פ', q: 'ק', r: 'ר', s: 'ס', t: 'ט', u: 'ו', v: 'ו', w: 'ו', x: 'קס', y: 'י', z: 'ז' };
      out += map[ch] || '';
    }
    return out;
  }

  function resolveMarkedName(raw) {
    const cleaned = raw.trim().replace(/^["'“”‘’()\\[\\].,;:]+|["'“”‘’()\\[\\].,;:]+$/g, '');
    if (!cleaned || cleaned.length > 48) return null;
    const words = cleaned.split(/\\s+/).filter(Boolean);
    if (words.length === 0 || words.length > 4) return null;

    if (isHebrew(cleaned)) {
      const letters = stripNikud(cleaned).split('').filter(c => FINAL_MAP[c] || HEBREW_LETTERS.includes(c));
      if (letters.length < 2) return null;
      return { english: cleaned, hebrew: cleaned, confident: true };
    }

    const dict = window.__SEDER_MISHNAH_DICT__ || [];
    let matchedCount = 0;
    const heParts = [];
    for (const w of words) {
      const low = w.toLowerCase().replace(/[^a-z'-]/g, '');
      if (!low) continue;
      if (low === 'ben') { heParts.push('בן'); continue; }
      if (low === 'bat' || low === 'bas') { heParts.push('בת'); continue; }
      if (low === 'rabbi' || low === 'rav' || low === 'mr' || low === 'mrs' || low === 'dr') continue;
      const hit = dict.find(d => d.e.toLowerCase() === low || (d.v && d.v.includes(low)));
      if (hit) {
        matchedCount++;
        heParts.push(hit.h);
      } else {
        heParts.push(phoneticEnToHe(low));
      }
    }
    if (heParts.length === 0) return null;
    return {
      english: cleaned,
      hebrew: heParts.join(' '),
      confident: matchedCount > 0,
    };
  }

  function buildSelections(heName) {
    const data = window.__SEDER_MISHNAH_DATA__ || {};
    const clean = stripNikud(heName);
    const seq = [];
    for (const ch of clean) {
      if (FINAL_MAP[ch]) seq.push({ display: ch, norm: FINAL_MAP[ch], nesh: false });
      else if (HEBREW_LETTERS.includes(ch)) seq.push({ display: ch, norm: ch, nesh: false });
    }
    if (settings.includeNeshamah) {
      for (const n of NESHAMAH) seq.push({ display: n, norm: n, nesh: true });
    }
    const used = {};
    return seq.map((item) => {
      const pool = data[item.norm] || [];
      if (!pool.length) return null;
      const idx = used[item.norm] || 0;
      used[item.norm] = idx + 1;
      const picked = pool[idx % pool.length];
      return { ...item, poolIndex: idx % pool.length, entry: picked };
    }).filter(Boolean);
  }

  function ensureHost() {
    if (hostEl) return;
    hostEl = document.createElement('div');
    hostEl.id = 'seder-mishnah-extension-root';
    hostEl.style.all = 'initial';
    shadow = hostEl.attachShadow({ mode: 'open' });
    document.documentElement.appendChild(hostEl);
  }

  function removeChip() {
    if (chipEl) { chipEl.remove(); chipEl = null; }
  }

  function showSelectionChip(rect, resolved) {
    ensureHost();
    removeChip();
    chipEl = document.createElement('div');
    chipEl.innerHTML = \`
      <style>
        .sm-chip {
          position: fixed;
          z-index: 2147483646;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 7px 12px;
          border-radius: 6px;
          background: #1E3A5F;
          color: #FBF9F5;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          font-size: 12px;
          font-weight: 500;
          box-shadow: 0 6px 20px rgba(0,0,0,0.22);
          cursor: pointer;
          border: 1px solid rgba(255,255,255,0.16);
          user-select: none;
        }
        .sm-chip:hover { background: #162C49; }
        .sm-chip-he { font-family: Georgia, serif; font-size: 14px; opacity: 0.92; }
      </style>
      <button type="button" class="sm-chip">
        <span>Mishnayot for \${escapeHtml(resolved.english)}</span>
        <span class="sm-chip-he" dir="rtl">\${escapeHtml(resolved.hebrew)}</span>
      </button>
    \`;
    const btn = chipEl.querySelector('button');
    const top = Math.max(12, Math.min(window.innerHeight - 52, rect.bottom + 8));
    const left = Math.max(12, Math.min(window.innerWidth - 260, rect.left));
    btn.style.top = top + 'px';
    btn.style.left = left + 'px';
    btn.addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      removeChip();
      openFlyout(resolved.english, resolved.hebrew);
    });
    shadow.appendChild(chipEl);
  }

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderFlyout() {
    ensureHost();
    removeChip();
    const dark = settings.darkMode;
    const bg = dark ? '#141210' : '#FBF9F5';
    const cardBg = dark ? '#1C1917' : '#F4F0E8';
    const ink = dark ? '#EFECE6' : '#1C1917';
    const muted = dark ? '#A8A095' : '#6B645C';
    const border = dark ? '#2E2A26' : '#E5DFD5';
    const accent = dark ? '#7DA5D8' : '#1E3A5F';

    const itemsHtml = currentSelections.map((sel, i) => {
      const m = sel.entry;
      const bmId = m.slug + '.' + m.ch + '.' + m.num;
      const isBm = bookmarks.some(b => b.id === bmId);
      return \`
        <div class="sm-item">
          <div class="sm-item-head">
            <div class="sm-item-title">
              <span class="sm-letter">\${escapeHtml(sel.display)}</span>
              <span>\${escapeHtml(m.name)} \${m.ch}:\${m.num}\${sel.nesh ? ' · Neshamah' : ''}</span>
            </div>
            <div class="sm-item-actions">
              <button class="sm-mini" data-swap="\${i}">Swap</button>
              <button class="sm-mini \${isBm ? 'active' : ''}" data-bm="\${i}">\${isBm ? 'Saved' : 'Bookmark'}</button>
            </div>
          </div>
          <p class="sm-he" dir="rtl">\${escapeHtml(m.he)}</p>
          <p class="sm-en">\${escapeHtml(m.en)}</p>
        </div>
      \`;
    }).join('');

    const appUrl = (window.__SEDER_MISHNAH_ORIGIN__ || '') +
      '/?memorialName=' + encodeURIComponent(currentEnglish) +
      '&hebrewName=' + encodeURIComponent(currentHebrew);

    shadow.innerHTML = \`
      <style>
        .sm-panel {
          position: fixed;
          top: 0;
          right: 0;
          width: min(440px, 94vw);
          height: 100vh;
          z-index: 2147483647;
          background: \${bg};
          color: \${ink};
          border-left: 1px solid \${border};
          box-shadow: -8px 0 32px rgba(0,0,0,0.24);
          display: flex;
          flex-direction: column;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }
        .sm-top {
          padding: 16px 20px;
          border-bottom: 1px solid \${border};
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }
        .sm-brand { font-family: Georgia, serif; font-size: 17px; font-weight: 600; }
        .sm-controls { display: flex; align-items: center; gap: 6px; }
        .sm-btn {
          border: 1px solid \${border};
          background: transparent;
          color: \${ink};
          padding: 5px 10px;
          border-radius: 5px;
          font-size: 12px;
          cursor: pointer;
        }
        .sm-btn:hover { background: \${cardBg}; }
        .sm-ded {
          padding: 16px 20px;
          background: \${cardBg};
          border-bottom: 1px solid \${border};
        }
        .sm-ded-he {
          font-family: "Frank Ruhl Libre", David, Georgia, serif;
          font-size: 24px;
          font-weight: 700;
          text-align: right;
          margin: 0 0 4px 0;
        }
        .sm-ded-en { font-size: 13px; color: \${muted}; margin: 0 0 10px 0; }
        .sm-ded-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
        .sm-input {
          background: \${bg};
          border: 1px solid \${border};
          color: \${ink};
          padding: 5px 8px;
          border-radius: 5px;
          font-size: 16px;
          font-family: Georgia, serif;
          width: 140px;
        }
        .sm-body { flex: 1; overflow-y: auto; padding: 0 20px; }
        .sm-item { padding: 18px 0; border-bottom: 1px solid \${border}; }
        .sm-item-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
        .sm-item-title { display: flex; align-items: center; gap: 8px; font-size: 12px; color: \${muted}; font-weight: 600; }
        .sm-letter { font-family: Georgia, serif; font-size: 20px; color: \${accent}; font-weight: 700; }
        .sm-item-actions { display: flex; gap: 6px; }
        .sm-mini {
          border: 1px solid \${border};
          background: transparent;
          color: \${muted};
          padding: 3px 8px;
          border-radius: 4px;
          font-size: 11px;
          cursor: pointer;
        }
        .sm-mini:hover, .sm-mini.active { color: \${accent}; border-color: \${accent}; }
        .sm-he {
          font-family: "Frank Ruhl Libre", David, "Times New Roman", serif;
          font-size: 20px;
          line-height: 1.85;
          text-align: right;
          margin: 0 0 10px 0;
        }
        .sm-en {
          font-family: Georgia, "Times New Roman", serif;
          font-size: 14px;
          line-height: 1.7;
          margin: 0;
          color: \${ink};
        }
        .sm-foot {
          padding: 12px 20px;
          border-top: 1px solid \${border};
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 12px;
        }
        .sm-link { color: \${accent}; text-decoration: none; font-weight: 600; }
        .sm-link:hover { text-decoration: underline; }
      </style>
      <div class="sm-panel" role="dialog" aria-label="Seder Mishnah Flyout">
        <div class="sm-top">
          <span class="sm-brand">Seder Mishnah</span>
          <div class="sm-controls">
            <button class="sm-btn" id="sm-theme">\${dark ? 'Light' : 'Dark'}</button>
            <button class="sm-btn" id="sm-close">Close</button>
          </div>
        </div>
        <div class="sm-ded">
          <p class="sm-ded-he" dir="rtl">לעילוי נשמת \${escapeHtml(currentHebrew)}</p>
          <p class="sm-ded-en">Mishnayot for \${escapeHtml(currentEnglish)} · \${currentSelections.length} passages</p>
          <div class="sm-ded-row">
            <input id="sm-he-edit" class="sm-input" dir="rtl" value="\${escapeHtml(currentHebrew)}" aria-label="Edit Hebrew name" />
            <label style="font-size:12px;color:\${muted};display:inline-flex;align-items:center;gap:5px;cursor:pointer;">
              <input type="checkbox" id="sm-nesh" \${settings.includeNeshamah ? 'checked' : ''} />
              Include נשמה
            </label>
          </div>
        </div>
        <div class="sm-body">\${itemsHtml || '<p style="padding:24px 0;color:' + muted + ';font-size:13px;">Enter Hebrew letters above to view Mishnayot.</p>'}</div>
        <div class="sm-foot">
          <span style="color:\${muted};">Offline 22-letter library</span>
          \${window.__SEDER_MISHNAH_ORIGIN__ ? '<a class="sm-link" href="' + appUrl + '" target="_blank" rel="noopener">Open full app & PDF ↗</a>' : ''}
        </div>
      </div>
    \`;

    shadow.getElementById('sm-close').addEventListener('click', closeFlyout);
    shadow.getElementById('sm-theme').addEventListener('click', () => {
      settings.darkMode = !settings.darkMode;
      try { api.storage.local.set({ smSettings: settings }); } catch {}
      renderFlyout();
    });
    shadow.getElementById('sm-nesh').addEventListener('change', (e) => {
      settings.includeNeshamah = e.target.checked;
      try { api.storage.local.set({ smSettings: settings }); } catch {}
      currentSelections = buildSelections(currentHebrew);
      renderFlyout();
    });
    shadow.getElementById('sm-he-edit').addEventListener('change', (e) => {
      currentHebrew = e.target.value.trim();
      currentSelections = buildSelections(currentHebrew);
      renderFlyout();
    });
    shadow.querySelectorAll('[data-swap]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-swap'));
        const sel = currentSelections[idx];
        const pool = (window.__SEDER_MISHNAH_DATA__ || {})[sel.norm] || [];
        if (pool.length <= 1) return;
        const nextIdx = (sel.poolIndex + 1) % pool.length;
        currentSelections[idx] = { ...sel, poolIndex: nextIdx, entry: pool[nextIdx] };
        renderFlyout();
      });
    });
    shadow.querySelectorAll('[data-bm]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-bm'));
        const m = currentSelections[idx].entry;
        const id = m.slug + '.' + m.ch + '.' + m.num;
        if (bookmarks.some(b => b.id === id)) {
          bookmarks = bookmarks.filter(b => b.id !== id);
        } else {
          bookmarks = [{ id, ref: m.name + ' ' + m.ch + ':' + m.num, he: m.he, en: m.en, savedAt: Date.now() }, ...bookmarks];
        }
        try { api.storage.local.set({ smBookmarks: bookmarks }); } catch {}
        renderFlyout();
      });
    });
  }

  function openFlyout(en, he) {
    currentEnglish = en;
    currentHebrew = he;
    currentSelections = buildSelections(he);
    flyoutOpen = true;
    renderFlyout();
  }

  function closeFlyout() {
    flyoutOpen = false;
    if (shadow) shadow.innerHTML = '';
  }

  document.addEventListener('mouseup', () => {
    if (flyoutOpen || settings.triggerMode === 'manual') return;
    setTimeout(() => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) { removeChip(); return; }
      const text = sel.toString().trim();
      const resolved = resolveMarkedName(text);
      if (!resolved || !resolved.confident) { removeChip(); return; }
      if (settings.triggerMode === 'auto') {
        openFlyout(resolved.english, resolved.hebrew);
      } else {
        const range = sel.getRangeAt(0);
        showSelectionChip(range.getBoundingClientRect(), resolved);
      }
    }, 30);
  });

  document.addEventListener('mousedown', (e) => {
    if (chipEl && (!hostEl || !hostEl.contains(e.target))) removeChip();
  });

  api.runtime.onMessage.addListener((msg) => {
    if (msg && msg.type === 'SEDER_MISHNAH_OPEN_NAME' && msg.text) {
      const resolved = resolveMarkedName(msg.text) || {
        english: msg.text,
        hebrew: isHebrew(msg.text) ? msg.text : phoneticEnToHe(msg.text),
      };
      openFlyout(resolved.english, resolved.hebrew);
    }
  });
})();
`;
}

function buildPopupHtml(): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Seder Mishnah Extension</title>
  <style>
    body { width: 310px; margin: 0; padding: 16px; background: #FBF9F5; color: #1C1917; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
    h1 { font-family: Georgia, serif; font-size: 18px; margin: 0 0 4px 0; }
    p { font-size: 12px; color: #6B645C; margin: 0 0 14px 0; line-height: 1.5; }
    label { display: block; font-size: 12px; font-weight: 600; margin-bottom: 6px; }
    select, input { width: 100%; box-sizing: border-box; padding: 7px 9px; border: 1px solid #D6CEBE; border-radius: 5px; background: #FFF; font-size: 13px; margin-bottom: 12px; }
    button { width: 100%; padding: 8px 12px; border: none; border-radius: 5px; background: #1E3A5F; color: #FBF9F5; font-size: 12px; font-weight: 600; cursor: pointer; }
    button:hover { background: #162C49; }
    .bm-list { margin-top: 14px; border-top: 1px solid #E5DFD5; padding-top: 10px; max-height: 160px; overflow-y: auto; }
    .bm-item { padding: 6px 0; border-bottom: 1px solid #EFEAE0; font-size: 12px; }
  </style>
</head>
<body>
  <h1>Seder Mishnah</h1>
  <p>Highlight any English or Hebrew name while browsing to open Mishnayot in a clean side flyout.</p>
  <label for="mode">When a name is marked on a webpage:</label>
  <select id="mode">
    <option value="ask">Show floating button near selection</option>
    <option value="auto">Open Mishnayot flyout automatically</option>
    <option value="manual">Right-click context menu only</option>
  </select>
  <label for="quick">Quick lookup on current page:</label>
  <input id="quick" type="text" placeholder="e.g. Abraham, Sarah, משה..." />
  <button id="openBtn" type="button">Open Flyout on Current Tab</button>
  <div class="bm-list" id="bookmarks"></div>
  <script src="popup.js"></script>
</body>
</html>
`;
}

function buildPopupJs(): string {
  return `const api = typeof browser !== 'undefined' ? browser : chrome;
const modeEl = document.getElementById('mode');
const quickEl = document.getElementById('quick');
const openBtn = document.getElementById('openBtn');
const bmEl = document.getElementById('bookmarks');

api.storage.local.get(['smSettings', 'smBookmarks'], (res) => {
  const s = (res && res.smSettings) || { triggerMode: 'ask', includeNeshamah: true, darkMode: false };
  modeEl.value = s.triggerMode || 'ask';
  const bms = (res && res.smBookmarks) || [];
  if (bms.length) {
    bmEl.innerHTML = '<div style="font-size:11px;font-weight:600;color:#6B645C;margin-bottom:4px;">Saved Bookmarks (' + bms.length + ')</div>' +
      bms.slice(0, 8).map(b => '<div class="bm-item"><strong>' + b.ref + '</strong></div>').join('');
  }
});

modeEl.addEventListener('change', () => {
  api.storage.local.get(['smSettings'], (res) => {
    const s = (res && res.smSettings) || { includeNeshamah: true, darkMode: false };
    s.triggerMode = modeEl.value;
    api.storage.local.set({ smSettings: s });
  });
});

openBtn.addEventListener('click', () => {
  const name = quickEl.value.trim();
  if (!name) return;
  api.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0] && tabs[0].id) {
      api.tabs.sendMessage(tabs[0].id, { type: 'SEDER_MISHNAH_OPEN_NAME', text: name });
      window.close();
    }
  });
});
`;
}

function buildReadme(target: BrowserTarget): string {
  if (target === 'chrome') {
    return `Seder Mishnah — Chrome / Edge / Brave Extension (Manifest V3)
==============================================================

How to install:
1. Unzip this folder to a permanent location on your computer.
2. Open Chrome (or Edge / Brave) and go to: chrome://extensions
3. Turn ON "Developer mode" in the top-right corner.
4. Click "Load unpacked" and select the unzipped folder.

How to use:
- Highlight any Hebrew or English Jewish name on any webpage (obituaries, news, emails) to open Mishnayot L'ilui Nishmat in a side flyout.
- Or right-click any highlighted name and choose "Learn Mishnayot for ... (Seder Mishnah)".
- Click the toolbar icon to switch between floating trigger, automatic flyout, or right-click only.
`;
  }
  return `Seder Mishnah — Firefox Extension (Manifest V3)
===============================================

How to install:
1. Unzip this folder on your computer.
2. Open Firefox and go to: about:debugging#/runtime/this-firefox
3. Click "Load Temporary Add-on..." and select manifest.json inside the unzipped folder.

How to use:
- Highlight any Hebrew or English Jewish name on any webpage to open Mishnayot L'ilui Nishmat in a clean side flyout.
- Or right-click any highlighted text and select "Learn Mishnayot for ... (Seder Mishnah)".
`;
}

export async function downloadBrowserExtensionZip(target: BrowserTarget): Promise<void> {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  // Fetch our real PNG icon bytes from /public so the extension has crisp icons
  let icon192 = new Uint8Array(0);
  try {
    const res = await fetch('/pwa-192x192.png');
    if (res.ok) icon192 = new Uint8Array(await res.arrayBuffer());
  } catch {
    // Fallback handled below
  }

  const files: Record<string, string | Uint8Array> = {
    'manifest.json': buildManifest(target),
    'background.js': buildBackgroundJs(),
    'mishnah-data.js': buildMishnahDataJs(origin),
    'content.js': buildContentJs(),
    'popup.html': buildPopupHtml(),
    'popup.js': buildPopupJs(),
    'README.txt': buildReadme(target),
  };

  if (icon192.length > 0) {
    files['icon-128.png'] = icon192;
    files['icon-192.png'] = icon192;
  }

  const blob = createZipBlob(files);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download =
    target === 'chrome'
      ? 'seder-mishnah-chrome-extension.zip'
      : 'seder-mishnah-firefox-extension.zip';
  a.click();
  URL.revokeObjectURL(url);
}
