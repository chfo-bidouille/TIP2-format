// ==UserScript==
// @name         TIP 2
// @namespace    http://tampermonkey.net/
// @version      2.7
// @description  Améliore l'affichage de TIP2
// @author       Chfo
// @match        https://tip2.sbb.ch/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  // --- Masquage permanent ---
  const style = document.createElement('style');
  style.textContent = `
    .meldung-count { display: none !important; }
    .py-3 { display: none !important; }
  `;
  document.head.appendChild(style);

  // --- Coloration des blocs ---
  const RULES = [
    { regex: /pause/i, color: '#7FFFD4' },
    { regex: /interruption\s+du\s+travail/i, color: '#00FFFF' },
    { regex: /course\s+haut\s+le\s+pied/i, color: '#FCC6BB' },
    { regex: /temps\s+pour\s+activités\s+annexes/i, bordercolor: '#F54927' },
    { regex: /temps\s+de\s+marche/i, color: '#D8F999' },
  ];

  let running = false;

  function process() {
    if (running) return;
    running = true;

    highlight();
    highlightNextBlock();
    insertFreeTime();

    running = false;
  }

  function highlight() {
    const spans = document.querySelectorAll('span');

    for (const span of spans) {
      const text = span.textContent;

      for (const rule of RULES) {
        if (rule.regex.test(text)) {
          const block = span.closest('tip2-tour-zug-block-leistung');
          if (block) {
            if (rule.color) {
              block.style.backgroundColor = rule.color;
            }
            if (rule.bordercolor) {
              block.style.border = '3px solid ' + rule.bordercolor;
            }
          }
          break;
        }
      }
    }
  }

  function highlightNextBlock() {
    const now = new Date();
    const nowMinutes = now.getHours() * 60 + now.getMinutes();

    const timeSpans = document.querySelectorAll('span.tip2-font-bold.p-0');
    let nextBlock = null;
    let nextTime = Infinity;

    timeSpans.forEach(span => {
      const match = span.textContent.trim().match(/^(\d{1,2}):(\d{2})$/);
      if (!match) return;

      const h = parseInt(match[1], 10);
      const m = parseInt(match[2], 10);
      const blockMinutes = h * 60 + m;

      if (blockMinutes > nowMinutes && blockMinutes < nextTime) {
        nextTime = blockMinutes;
        nextBlock = span.closest('tip2-tour-zug-block-leistung');
      }
    });

    document.querySelectorAll('tip2-tour-zug-block-leistung[data-next-block]').forEach(el => {
      el.removeAttribute('data-next-block');
      el.style.outline = '';
    });

    if (nextBlock) {
      nextBlock.setAttribute('data-next-block', 'true');
      nextBlock.style.outline = '3px solid #FFD700';
      nextBlock.style.outlineOffset = '-3px';
    }
  }

  function insertFreeTime() {
    document.querySelectorAll('.tip2-free-time').forEach(el => el.remove());

    const blocks = Array.from(document.querySelectorAll('tip2-tour-zug-block-leistung'));
    if (blocks.length < 2) return;

    const entries = [];

    for (const block of blocks) {
      const timeSpan = block.querySelector('span.tip2-font-bold.p-0');
      if (!timeSpan) continue;

      const timeMatch = timeSpan.textContent.trim().match(/^(\d{1,2}):(\d{2})$/);
      if (!timeMatch) continue;

      const startMin = parseInt(timeMatch[1], 10) * 60 + parseInt(timeMatch[2], 10);

      const durSpan = block.querySelector('span.zug-block-time-duration');
      if (!durSpan) continue;

      const t = durSpan.textContent.trim();
      let h = 0, m = 0;
      const hMatch = t.match(/(\d+)\s*h/i);
      const mMatch = t.match(/(\d+)\s*'/);
      if (hMatch) h = parseInt(hMatch[1], 10);
      if (mMatch) m = parseInt(mMatch[1], 10);
      const duration = h * 60 + m;
      if (duration === 0) continue;

      entries.push({ block, startMin, endMin: startMin + duration });
    }

    for (let i = 0; i < entries.length - 1; i++) {
      const gap = entries[i + 1].startMin - entries[i].endMin;
      if (gap > 0) {
        const div = document.createElement('div');
        div.className = 'tip2-free-time';
        div.style.cssText = 'background:#1a237e;color:#fff;padding:8px 16px;margin:4px 0;font-weight:bold;text-align:center;';

        const sH = Math.floor(entries[i + 1].startMin / 60);
        const sM = entries[i + 1].startMin % 60;
        const eH = Math.floor(entries[i].endMin / 60);
        const eM = entries[i].endMin % 60;

        div.textContent = `Temps libre (${gap} min) — ${eH}:${String(eM).padStart(2, '0')} → ${sH}:${String(sM).padStart(2, '0')}`;

        //entries[i + 1].block.parentNode.insertBefore(div, entries[i + 1].block);

          // Avant : entries[i + 1].block.parentNode.insertBefore(div, entries[i + 1].block);
        // Après : insérer avant le <div class="flex flex-col"> parent
        const outerWrapper = entries[i + 1].block.parentNode.parentNode;
        outerWrapper.insertBefore(div, outerWrapper.firstChild);
      }
    }
  }

// --- Notification des 3 prochains blocs ---
  let lastNotifiedKey = '';

  function notifyNextBlocks() {
    const now = new Date();
    const nowMinutes = now.getHours() * 60 + now.getMinutes();

    const timeSpans = document.querySelectorAll('span.tip2-font-bold.p-0');
    const upcoming = [];

    timeSpans.forEach(span => {
      const match = span.textContent.trim().match(/^(\d{1,2}):(\d{2})$/);
      if (!match) return;

      const h = parseInt(match[1], 10);
      const m = parseInt(match[2], 10);
      const blockMinutes = h * 60 + m;

      if (blockMinutes > nowMinutes && upcoming.length < 3) {
        const block = span.closest('tip2-tour-zug-block-leistung');
        if (block) upcoming.push({ block, time: `${h}:${String(m).padStart(2, '0')}` });
      }
    });

    if (upcoming.length === 0) return;

    // Clé pour éviter de re-notifier le même ensemble
    const key = upcoming.map(u => u.time).join(',');
    if (key === lastNotifiedKey) return;
    lastNotifiedKey = key;

    // Construit le body
    const lines = upcoming.map(u => {
      const { block, time } = u;

      const durSpan = block.querySelector('span.zug-block-time-duration');
      const duration = durSpan ? durSpan.textContent.trim() : '';

      const leistungDiv = block.querySelector('[leistung]');
      let task = '';
      if (leistungDiv) {
        for (const s of leistungDiv.querySelectorAll('span')) {
          const t = s.textContent.trim();
          if (t && t.length > 2) { task = t; break; }
        }
      }

      let route = '';
      if (leistungDiv) {
        for (const d of leistungDiv.querySelectorAll('.ng-star-inserted')) {
          const t = d.textContent.trim();
          if (t && t.includes('-') && t.length > 5) { route = t; break; }
        }
      }

      let line = `${time} (${duration})`;
      if (task) line += ` — ${task}`;
      if (route) line += `\n    ${route}`;
      return line;
    });

    const body = lines.join('\n\n');
    document.title = `⏱ ${upcoming[0].time} | ${upcoming.slice(1).map(u => u.time).join(' / ')}`;

    if ('Notification' in window) {
      if (Notification.permission === 'granted') {
        try {
          const n = new Notification(`Prochains : ${upcoming.map(u => u.time).join(' / ')}`, {
            body: body,
            tag: 'tip2-next-blocks',
            renotify: true,
          });
          n.onclick = () => { window.focus(); n.close(); };
        } catch (e) {}
      } else if (Notification.permission !== 'denied') {
        Notification.requestPermission();
      }
    }
  }
  
  // --- Observer avec debounce ---
  let debounceTimer = null;
  const observer = new MutationObserver(() => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(process, 200);
  });
  observer.observe(document.body, { childList: true, subtree: true });

  function process() {
    if (running) return;
    running = true;

    highlight();
    highlightNextBlock();
    insertFreeTime();
    notifyNextBlocks();

    running = false;
  }

  setInterval(highlightNextBlock, 60_000);
  setInterval(() => { window.location.reload(); }, 300_000);
})();
