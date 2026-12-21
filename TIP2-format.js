// ==UserScript==
// @name         TIP 2
// @namespace    http://tampermonkey.net/
// @version      1.8
// @description  Améliore l'affichage de TIP2
// @author       Chfo
// @match        https://tip2.sbb.ch/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

// --- Blocage du rechargement auto ---
  let manualReload = false;

  window.addEventListener('beforeunload', (e) => {
    if (!manualReload) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  // Raccourci : Ctrl+Maj+R pour recharger sans avertissement
  window.addEventListener('keydown', (e) => {
    if (e.key === 'F5' || (e.ctrlKey && e.shiftKey && e.key === 'r')) {
      e.preventDefault();
      manualReload = true;
      window.location.reload();
    }
  });

  // --- Masquage permanent du badge de notification---
  const style = document.createElement('style');
  style.textContent = '.meldung-count { display: none !important; }';
  document.head.appendChild(style);

  // --- Coloration des blocs ---
  const RULES = [
    { regex: /pause/i, color: '#7FFFD4' },
    { regex: /interruption\s+du\s+travail/i, color: '#00FFFF' },
    { regex: /course\s+haut\s+le\s+pied/i, bordercolor: '#F54927' },
    { regex: /temps\s+pour\s+activités\s+annexes/i, color: '#FCC6BB' },
  ];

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

  // --- Mise en évidence du prochain bloc selon l'heure ---
  function highlightNextBlock() {
    const now = new Date();
    const nowMinutes = now.getHours() * 60 + now.getMinutes();

    // Récupère tous les spans d'heure
    const timeSpans = document.querySelectorAll('span.tip2-font-bold.p-0');
    let nextBlock = null;
    let nextTime = Infinity;

    timeSpans.forEach(span => {
      const match = span.textContent.trim().match(/^(\d{1,2}):(\d{2})$/);
      if (!match) return;

      const h = parseInt(match[1], 10);
      const m = parseInt(match[2], 10);
      const blockMinutes = h * 60 + m;

      // Prochain bloc strictement après l'heure actuelle
      if (blockMinutes > nowMinutes && blockMinutes < nextTime) {
        nextTime = blockMinutes;
        nextBlock = span.closest('tip2-tour-zug-block-leistung');
      }
    });

    // Réinitialise les bordures "next" précédentes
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

  // --- Masquage au défilement ---
  const SELECTOR = '.sbb-header, .divider-bottom, .py-3';
  const THRESHOLD = 50;
  let hidden = false;

  function applyScrollState() {
    const shouldHide = window.scrollY > THRESHOLD;
    if (shouldHide === hidden) return;
    hidden = shouldHide;

    document.querySelectorAll(SELECTOR).forEach(el => {
      el.style.display = hidden ? 'none' : '';
    });
  }

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(() => {
        applyScrollState();
        ticking = false;
      });
      ticking = true;
    }
  }, { passive: true });

  // --- Observers & timers ---
  const observer = new MutationObserver(() => {
    highlight();
    highlightNextBlock();
  });
  observer.observe(document.body, { childList: true, subtree: true });

  highlight();
  highlightNextBlock();

  // Re-évalue le "prochain bloc" chaque minute
  setInterval(highlightNextBlock, 60_000);

  // Rechargement auto toutes les 5 minutes
  //setInterval(() => { window.location.reload(); }, 300_000);
})();
