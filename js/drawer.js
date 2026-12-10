/* =========================================================================
   drawer.js — "Behind the scenes" drawer (Phase 2a)
   -------------------------------------------------------------------------
   The details of a search (Overview, Pipeline, Timeline, Sources, System log,
   History) live in one drawer instead of two side columns:
     - desktop: a panel that slides in from the right
     - phone:   a panel that slides up from the bottom (CSS decides)
   It closes with Esc, the ✕ button or a click outside. While it is open,
   Tab stays inside it, and the ← → Home End keys move between its tabs.

   "Pin panels to the sides" brings back the detailed layout of v1.0:
   Overview, Pipeline and History go to a left column, and the drawer becomes
   a fixed right column with Timeline / Sources / System log. The choice is
   saved ("al.pinPanels"). Default: not pinned (the simple view).

   This file only moves and shows/hides existing elements. app.js keeps
   drawing their contents by id, so nothing about the search changes.
   ========================================================================= */

(function (global) {
  'use strict';

  const TABS = ['overview', 'pipeline', 'timeline', 'sources', 'log', 'judge', 'history'];   // Phase 3a: + Evaluation
  const SIDE_TABS = ['overview', 'pipeline', 'judge', 'history'];   // go to the left column when pinned
  const PIN_KEY = 'al.pinPanels';
  const DETAILS_KEY = 'al.insightsDetails';                 // Search Insights details open?
  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  /** Saved true/false (also accepts the JSON form app.js writes); fallback when nothing valid is saved */
  function readBool(key, fallback) {
    try {
      const v = global.localStorage.getItem(key);
      return v === 'true' ? true : v === 'false' ? false : fallback;
    } catch (e) { return fallback; }
  }
  function writeBool(key, value) {
    try { global.localStorage.setItem(key, String(!!value)); } catch (e) { /* storage unavailable */ }
  }

  /** Tabs shown inside the drawer: all of them, or only the right-column ones when pinned */
  function drawerTabs(pinned) {
    return pinned ? TABS.filter((t) => SIDE_TABS.indexOf(t) < 0) : TABS.slice();
  }

  /** Next / previous tab for the arrow keys (wraps around) */
  function step(list, current, dir) {
    const i = list.indexOf(current);
    if (i < 0) return list[0];
    return list[(i + dir + list.length) % list.length];
  }

  /**
   * create(options) → controller
   *   root        : element that gets the classes is-pinned / drawer-open (normally <body>)
   *   drawer      : the drawer element
   *   backdrop    : the dark layer behind the open drawer
   *   openBtn     : the "Behind the scenes" button
   *   closeBtn    : the ✕ button in the drawer
   *   pinInput    : the "Pin panels to the sides" checkbox
   *   drawerHost  : the element inside the drawer that holds the tab panels
   *   sideHost    : the left column used when pinned
   *   tabButton(name) / tabBody(name) : the tab button and panel for a tab
   *   pinned      : start value (default: the saved choice, else false)
   *   save        : save the pin choice (default true)
   *   onTab(name) : called when a tab is shown
   */
  function create(o) {
    const doc = o.drawer.ownerDocument;
    let pinned = typeof o.pinned === 'boolean' ? o.pinned : readBool(PIN_KEY, false);
    let open = false;
    let active = 'overview';
    let lastFocus = null;
    const save = o.save !== false;

    const tabs = () => drawerTabs(pinned);

    function sync() {
      const shown = pinned || open;
      const modal = open && !pinned;
      o.drawer.classList.toggle('open', modal);
      o.drawer.inert = !shown;
      o.drawer.setAttribute('aria-hidden', String(!shown));
      if (pinned) { o.drawer.setAttribute('role', 'region'); o.drawer.removeAttribute('aria-modal'); }
      else { o.drawer.setAttribute('role', 'dialog'); o.drawer.setAttribute('aria-modal', 'true'); }
      if (o.backdrop) o.backdrop.hidden = !modal;
      o.root.classList.toggle('drawer-open', modal);
      o.root.classList.toggle('is-pinned', pinned);
      if (o.openBtn) o.openBtn.setAttribute('aria-expanded', String(shown));
      if (o.pinInput) o.pinInput.checked = pinned;
      TABS.forEach((t) => {
        const btn = o.tabButton(t);
        const body = o.tabBody(t);
        const side = pinned && SIDE_TABS.indexOf(t) >= 0;
        const on = t === active;
        btn.hidden = side;
        btn.classList.toggle('on', on);
        btn.setAttribute('aria-selected', String(on));
        btn.tabIndex = on ? 0 : -1;
        body.hidden = side ? false : !on;   // pinned side panels are always visible
      });
    }

    /** Puts the Overview / Pipeline / History panels in the left column (pinned) or back in the drawer */
    function place() {
      SIDE_TABS.forEach((t) => (pinned ? o.sideHost : o.drawerHost).appendChild(o.tabBody(t)));
      if (o.sideHost) o.sideHost.hidden = !pinned;
      if (tabs().indexOf(active) < 0) active = tabs()[0];
    }

    function show(name, focus) {
      if (tabs().indexOf(name) < 0) return false;
      active = name;
      sync();
      if (focus) o.tabButton(name).focus();
      if (o.onTab) o.onTab(name);
      return true;
    }

    function openDrawer(tab) {
      if (tab && tabs().indexOf(tab) >= 0) active = tab;
      if (pinned) {
        // Already on screen: just bring it into view
        sync();
        if (o.drawer.scrollIntoView) o.drawer.scrollIntoView({ block: 'nearest' });
        o.tabButton(active).focus();
        return;
      }
      if (!open) lastFocus = doc.activeElement;
      open = true;
      sync();
      o.tabButton(active).focus();
      if (o.onTab) o.onTab(active);
    }

    function close() {
      if (!open) return;
      open = false;
      sync();
      if (lastFocus && lastFocus.focus && doc.contains(lastFocus)) lastFocus.focus();
      lastFocus = null;
    }

    function setPinned(value) {
      const wasOpen = open;
      pinned = !!value;
      if (save) writeBool(PIN_KEY, pinned);
      open = false;
      place();
      sync();
      if (!pinned && wasOpen === false && o.pinInput && doc.activeElement === o.pinInput) {
        // Unpinned from the docked panel: keep the drawer open so the checkbox stays in reach
        open = true;
        lastFocus = o.openBtn || null;
        sync();
        o.pinInput.focus();
      }
    }

    // ---------- Events ----------
    if (o.openBtn) o.openBtn.addEventListener('click', () => (open ? close() : openDrawer()));
    if (o.closeBtn) o.closeBtn.addEventListener('click', close);
    if (o.backdrop) o.backdrop.addEventListener('click', close);
    if (o.pinInput) o.pinInput.addEventListener('change', () => setPinned(o.pinInput.checked));
    TABS.forEach((t) => o.tabButton(t).addEventListener('click', () => show(t)));

    o.drawer.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && open) { e.preventDefault(); e.stopPropagation(); close(); return; }

      // Arrow keys move between tabs (only while a tab button has focus)
      const tabName = e.target && e.target.getAttribute && e.target.getAttribute('data-tab');
      if (tabName) {
        let next = null;
        if (e.key === 'ArrowRight') next = step(tabs(), tabName, 1);
        else if (e.key === 'ArrowLeft') next = step(tabs(), tabName, -1);
        else if (e.key === 'Home') next = tabs()[0];
        else if (e.key === 'End') next = tabs()[tabs().length - 1];
        if (next) { e.preventDefault(); show(next, true); return; }
      }

      // Tab key stays inside the open drawer
      if (e.key === 'Tab' && open) {
        const items = Array.prototype.filter.call(o.drawer.querySelectorAll(FOCUSABLE),
          (el) => !el.hidden && el.getClientRects().length > 0 && !el.closest('[hidden]'));
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    place();
    sync();

    return {
      open: openDrawer, close, show, setPinned,
      isOpen: () => open, isPinned: () => pinned, active: () => active, tabs
    };
  }

  global.Drawer = { TABS, SIDE_TABS, PIN_KEY, DETAILS_KEY, readBool, writeBool, drawerTabs, step, create };
})(typeof window !== 'undefined' ? window : globalThis);
