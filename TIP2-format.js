// ==UserScript==
// @name         SBB TIP 2 – Masquer l'en-tête au défilement
// @version      0.0.2
// @description  Masque .sbb-header, .divider-bottom et .py-3 lors du défilement vertical vers le bas
// @author       Chfo
// @match        https://tip2.sbb.ch/*
// @grant        none
// @run-at       document-idle
// @connect      gist.githubusercontent.com
// @updateURL    https://raw.githubusercontent.com/chfo-bidouille/wake_lock_userscript/refs/heads/main/WakeLock.js?token=GHSAT0AAAAAAETMTHOTHENHF2EH7NXX2ZIU2YWZJ4A
// @downloadURL  https://raw.githubusercontent.com/chfo-bidouille/wake_lock_userscript/refs/heads/main/WakeLock.js?token=GHSAT0AAAAAAETMTHOTHENHF2EH7NXX2ZIU2YWZJ4A
// ==/UserScript==

(function () {
  'use strict';

  // --- Masquage permanent ---
  const style = document.createElement('style');
  style.textContent = '.meldung-count { display: none !important; }';
  document.head.appendChild(style);

  // masquage au defilement
  const SELECTOR = '.sbb-header, .divider-bottom, .py-3, .sbb-header-lean';
  const THRESHOLD = 50; // pixels avant masquage
  let hidden = false;

  function applyState() {
    const shouldHide = window.scrollY > THRESHOLD;
    if (shouldHide === hidden) return;
    hidden = shouldHide;

    const els = document.querySelectorAll(SELECTOR);
    els.forEach(el => {
      el.style.display = hidden ? 'none' : '';
    });
  }

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(() => {
        applyState();
        ticking = false;
      });
      ticking = true;
    }
  }, { passive: true });

  // Re-observer si le DOM change (app Angular)
  const observer = new MutationObserver(() => {
    if (hidden) {
      document.querySelectorAll(SELECTOR).forEach(el => {
        if (el.style.display !== 'none') el.style.display = 'none';
      });
    }
  });

  observer.observe(document.body, { childList: true, subtree: true });
})();
