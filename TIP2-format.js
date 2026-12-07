// ==UserScript==
// @name         SBB TIP 2 – Masquer l'en-tête au défilement
// @namespace    http://tampermonkey.net/
// @version      0.0.6
// @description  Masque .sbb-header, .divider-bottom et .py-3 lors du défilement vertical vers le bas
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

  // --- Coloration verte des blocs "pause" / "interruption de travail" ---
  const PAUSE_REGEX = /pause|interruption de travail/i;

  function findBlock(el) {
    // Remonte jusqu'à un conteneur "bloc" plausible
    let node = el;
    let depth = 0;
    while (node && node !== document.body && depth < 8) {
      const tag = node.tagName;
      if (tag === 'ARTICLE' || tag === 'SECTION' || tag === 'LI') return node;
      if (tag === 'DIV') {
        const cls = node.className || '';
        if (/card|item|entry|block|row|schedule|entry-|detail/i.test(cls)) return node;
        // Si le div a un fond ou une bordure, c'est probablement un bloc
        const cs = getComputedStyle(node);
        if (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent') return node;
        if (cs.borderTopWidth !== '0px' || cs.borderBottomWidth !== '0px') return node;
      }
      node = node.parentElement;
      depth++;
    }
    return el.parentElement || el;
  }

  function highlightPauseBlocks() {
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      null
    );

    const targets = new Set();
    let textNode;
    while ((textNode = walker.nextNode())) {
      if (PAUSE_REGEX.test(textNode.textContent)) {
        const block = findBlock(textNode.parentElement);
        if (block) targets.add(block);
      }
    }

    targets.forEach(block => {
      block.style.backgroundColor = '#d4edda';
      block.style.borderLeft = '4px solid #00973b';
      block.style.transition = 'background-color 0.2s';
    });
  }

  // --- MutationObserver unique ---
  const observer = new MutationObserver(() => {
    if (hidden) {
      document.querySelectorAll(SELECTOR).forEach(el => {
        if (el.style.display !== 'none') el.style.display = 'none';
      });
    }
    highlightPauseBlocks();
  });

  observer.observe(document.body, { childList: true, subtree: true });

  // Premier passage
  highlightPauseBlocks();
})();
