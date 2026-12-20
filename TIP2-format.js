// ==UserScript==
// @name         SBB TIP 2 – Masquer l'en-tête au défilement
// @namespace    http://tampermonkey.net/
// @version      0.0.9
// @description  Masque .sbb-header, .divider-bottom et .py-3 au défilement ; masque .meldung-count ; colorie en vert les blocs contenant "Pause" ou "Interruption de travail"
// @author       Chfo
// @match        https://tip2.sbb.ch/*
// @grant        none
// @run-at       document-idle
// @connect      gist.githubusercontent.com
// @updateURL    https://raw.githubusercontent.com/chfo-bidouille/TIP2-format/refs/heads/main/TIP2-format.js?token=GHSAT0AAAAAAETNTCHY2QQDF4PFQE7W42N62YXBXYA
// @downloadURL  https://raw.githubusercontent.com/chfo-bidouille/TIP2-format/refs/heads/main/TIP2-format.js?token=GHSAT0AAAAAAETNTCHY2QQDF4PFQE7W42N62YXBXYA
// ==/UserScript==

(function () {
  'use strict';

  // --- Masquage permanent ---
  const style = document.createElement('style');
  style.textContent = '.meldung-count { display: none !important; }';
  document.head.appendChild(style);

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

  // --- Coloration verte des blocs "Pause" / "Interruption de travail" ---
  const PAUSE_REGEX = /pause|interruption\s+de\s+travail/i;
  const BLOCK_CLASS = 'tip2-main-container-padding-no-h1 tip2-font-small';

  function highlightPauseBlocks() {
    const spans = document.querySelectorAll('span');
    const targets = new Set();

    for (const span of spans) {
      if (!PAUSE_REGEX.test(span.textContent)) continue;

      // Récupère l'attribut _ngcontent-* du span
      const ngAttr = Array.from(span.attributes).find(a => a.name.startsWith('_ngcontent-'));
      if (!ngAttr) continue;

      // Cherche le div parent avec la même valeur _ngcontent et la classe cible
      const div = document.querySelector(`div.${BLOCK_CLASS.split(' ').join('.')}[${ngAttr.name}="${ngAttr.value}"]`);
      if (div) targets.add(div);
    }

    targets.forEach(div => {
      div.style.backgroundColor = 'green';
    });
  }

  // --- MutationObserver ---
  const observer = new MutationObserver(() => {
    if (hidden) {
      document.querySelectorAll(SELECTOR).forEach(el => {
        if (el.style.display !== 'none') el.style.display = 'none';
      });
    }
    highlightPauseBlocks();
  });

  observer.observe(document.body, { childList: true, subtree: true });

  highlightPauseBlocks();
})();
