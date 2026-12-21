// ==UserScript==
// @name         TIP 2
// @namespace    http://tampermonkey.net/
// @version      1.4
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

  const observer = new MutationObserver(() => highlight());
  observer.observe(document.body, { childList: true, subtree: true });

  highlight();

    setInterval(() => { window.location.reload(); }, 300_000);
})();
