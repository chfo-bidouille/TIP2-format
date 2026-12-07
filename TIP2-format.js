// ==UserScript==
// @name         SBB TIP 2 – Masquer l'en-tête au défilement
// @namespace    http://tampermonkey.net/
// @version      0.0.7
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

  // --- Coloration verte des blocs "pause" / "interruption du/de travail" ---
  const PAUSE_REGEX = /pause|interruption\s+d(e|u)\s+travail/i;

  function findBlock(el) {
    let node = el;
    let depth = 0;
    while (node && node !== document.body && depth < 10) {
      const tag = node.tagName;
      if (tag === 'ARTICLE' || tag === 'SECTION' || tag === 'LI') return node;
      if (tag === 'DIV') {
        const cls = node.className || '';
        if (/card|item|entry|block|row|schedule|detail|schedule-entry/i.test(cls)) return node;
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
    const targets = new Set();

    // 1) Vérification au niveau des nœuds de texte
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    let textNode;
    while ((textNode = walker.nextNode())) {
      if (PAUSE_REGEX.test(textNode.textContent)) {
        const block = findBlock(textNode.parentElement);
        if (block) targets.add(block);
      }
    }

    // 2) Fallback : texte fragmenté en plusieurs nœuds → vérifier les éléments
    if (targets.size === 0) {
      const els = document.querySelectorAll('h1, h2, h3, h4, h5, h6, p, span, div, td, th, li, a');
      for (const el of els) {
        if (el.children.length > 3) continue; // éviter les conteneurs trop larges
        if (PAUSE_REGEX.test(el.textContent)) {
          const block = findBlock(el);
          if (block) targets.add(block);
        }
      }
    }

    targets.forEach(block => {
      block.style.backgroundColor = '#d4edda';
      block.style.borderLeft = '4px solid #00973b';
      block.style.transition = 'background-color 0.2s';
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
  observer.observe(document.body, { childList: true, subtree: true });

  // Premier passage
  highlightPauseBlocks();
})();
