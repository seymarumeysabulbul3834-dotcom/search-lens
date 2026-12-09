/* =========================================================================
   menu.js — small drop-down panels (Phase 2b)
   -------------------------------------------------------------------------
   Used for the "⋯" menu (language, theme, How it works, GitHub), the
   "More ▾" list of sources and the "Filter" panel (sort, relevant only).
   Pattern: a button with aria-expanded that shows / hides a panel.
     - a click on the button opens / closes the panel
     - Esc closes it and puts the focus back on the button
     - a click outside, or moving the focus outside, closes it
     - ↑ ↓ move between the items of the panel
     - only one panel is open at a time
   It only shows and hides existing elements; it does not change what they do.
   ========================================================================= */

(function (global) {
  'use strict';

  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const all = [];   // every menu created on the page (to keep only one open)

  /**
   * Source tabs: the n sources with the most results stay visible,
   * the others go to the "More" list. Ties keep the original order.
   *   items: [{ id, n, ... }]  →  { shown: [...], more: [...] }  (both sorted by n, largest first)
   */
  function splitTop(items, n) {
    const sorted = items.map((x, i) => ({ x, i }))
      .sort((a, b) => (b.x.n - a.x.n) || (a.i - b.i))
      .map((o) => o.x);
    return { shown: sorted.slice(0, n), more: sorted.slice(n) };
  }

  /**
   * create({ button, panel, onOpen }) → { open, close, toggle, isOpen }
   *   button : the element that opens the panel (gets aria-expanded)
   *   panel  : the element that is shown / hidden
   *   onOpen : optional, called after the panel opens
   */
  function create(o) {
    const doc = o.button.ownerDocument;
    let isOpen = false;

    const items = () => Array.prototype.filter.call(o.panel.querySelectorAll(FOCUSABLE),
      (el) => !el.hidden && !el.closest('[hidden]') && el.getClientRects().length > 0);

    function sync() {
      o.button.setAttribute('aria-expanded', String(isOpen));
      o.panel.hidden = !isOpen;
    }

    function open() {
      all.forEach((m) => { if (m !== api) m.close(false); });
      isOpen = true;
      sync();
      const first = items()[0];
      if (first) first.focus();
      if (o.onOpen) o.onOpen();
    }

    /** focusButton: put the focus back on the button (default true) */
    function close(focusButton) {
      if (!isOpen) return;
      isOpen = false;
      sync();
      if (focusButton !== false) o.button.focus();
    }

    const toggle = () => (isOpen ? close() : open());

    o.button.addEventListener('click', toggle);

    function onKey(e) {
      if (!isOpen) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      if (e.target && e.target.tagName === 'SELECT') return;   // a list box uses the arrows itself
      const list = items();
      if (!list.length) return;
      e.preventDefault();
      const i = list.indexOf(doc.activeElement);
      const next = e.key === 'ArrowDown' ? (i + 1) % list.length : (i - 1 + list.length) % list.length;
      list[i < 0 ? 0 : next].focus();
    }
    o.panel.addEventListener('keydown', onKey);
    o.button.addEventListener('keydown', onKey);

    // A click outside closes the panel (the focus stays where the user clicked)
    doc.addEventListener('pointerdown', (e) => {
      if (isOpen && !o.panel.contains(e.target) && !o.button.contains(e.target)) close(false);
    });
    // Tab out of the panel closes it
    o.panel.addEventListener('focusout', (e) => {
      const to = e.relatedTarget;
      if (isOpen && to && !o.panel.contains(to) && to !== o.button) close(false);
    });

    sync();
    const api = { open, close, toggle, isOpen: () => isOpen };
    all.push(api);
    return api;
  }

  /** Closes every open panel (e.g. before the drawer opens) */
  function closeAll() { all.forEach((m) => m.close(false)); }

  global.Menu = { create, splitTop, closeAll };
})(typeof window !== 'undefined' ? window : globalThis);
