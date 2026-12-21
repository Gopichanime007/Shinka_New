(function () {
  'use strict';
  /*
   * Shinka AI panel behaviour. Additive: it does not change app.js.
   * app.js rebuilds the page on every render and always renders the panel closed, so the panel used to
   * close after each message. This script remembers whether the user opened it and restores that, keeps the
   * newest message in view, returns focus to the input, collapses very long answers and closes on Escape.
   */
  const LONG_CHARS = 700;
  const LONG_LINES = 10;
  const isLong = (text) => String(text || '').length > LONG_CHARS || String(text || '').split('\n').length > LONG_LINES;

  if (typeof document === 'undefined') {
    if (typeof module !== 'undefined') module.exports = { isLong };
    return;
  }

  const state = { open: false, panel: null, messageCount: 0, inputFocused: false, focusUntil: 0, expanded: new Set() };
  let observer = null;
  const panelEl = () => document.getElementById('shinkaAIWindow');
  const messagesEl = () => document.getElementById('shinkaAIChatMessages');

  function observe() {
    if (observer) observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  }

  function tidyMessages(panel) {
    const box = messagesEl();
    if (!box) return;
    const items = [...box.querySelectorAll('.shinka-ai-message')];
    items.forEach((el, i) => {
      if (!el.classList.contains('is-assistant') || !isLong(el.textContent)) return;
      const key = i + ':' + String(el.textContent).slice(0, 40);
      const expanded = state.expanded.has(key);
      el.classList.toggle('is-collapsed', !expanded);
      let button = el.nextElementSibling;
      if (!button || !button.classList.contains('shinka-ai-more')) {
        button = document.createElement('button');
        button.type = 'button';
        button.className = 'shinka-ai-more';
        el.after(button);
      }
      button.dataset.key = key;
      button.textContent = expanded ? 'Show less' : 'Show more';
    });
    if (items.length > state.messageCount) box.scrollTop = box.scrollHeight;
    state.messageCount = items.length;
    const idle = !document.activeElement || document.activeElement === document.body;
    if (idle && (state.inputFocused || Date.now() < state.focusUntil)) {
      const input = panel.querySelector('#shinkaAIChatForm input[name="message"]');
      if (input) input.focus();
    }
  }

  function enhance() {
    const panel = panelEl();
    if (!panel) { state.panel = null; return; }
    observer.disconnect();
    try {
      if (panel !== state.panel) {              // a fresh render: the app always renders the panel closed
        state.panel = panel;
        if (state.open) panel.classList.remove('hidden');
      } else {
        state.open = !panel.classList.contains('hidden');   // same element: the user opened or closed it
      }
      const open = !panel.classList.contains('hidden');
      const orb = document.querySelector('.shinka-ai-orb');
      if (orb) orb.setAttribute('aria-expanded', String(open));
      if (open) tidyMessages(panel);
    } finally {
      observe();
    }
  }

  document.addEventListener('click', (e) => {
    const target = e.target && e.target.closest ? e.target : null;
    if (!target) return;
    const more = target.closest('.shinka-ai-more');
    if (more) {
      const key = more.dataset.key;
      if (state.expanded.has(key)) state.expanded.delete(key); else state.expanded.add(key);
      const expanded = state.expanded.has(key);
      observer.disconnect();
      const message = more.previousElementSibling;
      if (message) message.classList.toggle('is-collapsed', !expanded);
      more.textContent = expanded ? 'Show less' : 'Show more';
      observe();
      return;
    }
    const action = target.closest('#shinkaAIWindow [data-action^="shinka-ai-"]');
    if (action && action.dataset.action !== 'shinka-ai-toggle') state.focusUntil = Date.now() + 8000;
  }, true);

  document.addEventListener('submit', (e) => {
    if (e.target && e.target.id === 'shinkaAIChatForm') state.focusUntil = Date.now() + 8000;
  }, true);

  document.addEventListener('focusin', (e) => {
    state.inputFocused = !!(e.target && e.target.matches && e.target.matches('#shinkaAIChatForm input[name="message"]'));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const panel = panelEl();
    if (!panel || panel.classList.contains('hidden')) return;
    const close = panel.querySelector('.shinka-ai-close');
    if (close) close.click();
  });

  function start() {
    observer = new MutationObserver(() => enhance());
    observe();   // watch from the start: the app draws the panel after this script has loaded
    enhance();
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
