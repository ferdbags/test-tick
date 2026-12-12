/* Test Tick: ticks GitHub's "Viewed" box on the test files of a pull request.
   Works on the classic /files view and the new virtualised /changes view.

   Injected with shared/rules.js by the service worker when the toolbar button or shortcut is
   used, and registered as a content script when auto-run is on, so it can be loaded more than
   once in the same page. It defines globalThis.testTick and does nothing until run() is called. */

(() => {

  // A copy left behind by an extension update or reload can no longer reach chrome.storage;
  // let a fresh injection replace it.
  if (globalThis.testTick?.alive()) return;

  const VERBOSE   = false;  // log every file inspected, not just the matches
  const MAX_TRIES = 3;      // re-click attempts before giving up on a file
  const LOG       = '[Test Tick]';

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const clean = s => (s || '').replace(/[​-‏‪-‮﻿]/g, '').trim();
  const labelOf = el =>
    clean(el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent);
  const pathish = p => !!p && !/\s/.test(p) && (p.includes('.') || p.includes('/'));

  const visible = el =>
    el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';

  const toggles = () => [...document.querySelectorAll(
      'button, input[type="checkbox"], [role="checkbox"], [role="switch"]')]
    .filter(el => el.classList.contains('js-reviewed-checkbox') ||
                  /^(not\s+)?viewed$/i.test(labelOf(el)))
    .filter(visible);                 // skip sticky / offscreen duplicate headers

  // NB: no a[href*="/blob/"] here - that matches the CODEOWNERS link in the header
  const LABELLED = '[aria-label^="Diff for:"], [aria-label^="Expand all lines:"]';
  const HEADING  = 'h1, h2, h3, h4, [role="heading"], a[href^="#diff-"]';

  function pathFor(el) {
    const dh = el.closest('[data-path], [data-tagsearch-path]');          // classic view
    const d  = dh && (dh.getAttribute('data-path') ||
                      dh.getAttribute('data-tagsearch-path'));
    if (d) return clean(d);

    for (let n = el.parentElement, i = 0; n && i < 15; n = n.parentElement, i++) {
      for (const c of n.querySelectorAll(LABELLED)) {       // "Diff for: cmd/x_test.go"
        const p = clean(clean(c.getAttribute('aria-label')).split(':').slice(1).join(':'));
        if (pathish(p)) return p;
      }
      for (const h of n.querySelectorAll(HEADING)) {        // header heading text
        const p = clean(h.getAttribute('title') || h.textContent);
        if (pathish(p)) return p;
      }
      if (n.matches('[role="region"], section, main, [role="main"]')) break;  // file boundary
    }
    return '';
  }

  function isViewed(el) {
    if (el.tagName === 'INPUT') return el.checked;
    const inner = el.querySelector('input[type="checkbox"]');
    if (inner) return inner.checked;
    const aria = el.getAttribute('aria-pressed') ?? el.getAttribute('aria-checked');
    if (aria != null) return aria === 'true';
    return !/^not\s+viewed$/i.test(labelOf(el));   // label flips to "Viewed" once checked
  }

  async function advance() {                 // pull in the next lazy-rendered files
    const all = toggles(), last = all[all.length - 1];
    if (!last) return false;
    (last.closest('[role="region"], [data-path], .file') || last)
      .scrollIntoView({ block: 'end' });
    await sleep(600);
    return true;
  }

  const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

  function summary(r) {
    if (!r.inspected && r.nopath) {
      return 'Found Viewed checkboxes but couldn\'t read their file names. GitHub may have ' +
             'changed its page; please report it on the Test Tick GitHub repo.';
    }
    if (!r.inspected) {
      return 'No Viewed checkboxes found. Are you signed in to GitHub, on a pull request\'s file list?';
    }
    const lead = r.previewOnly
      ? `Preview: would tick ${plural(r.matched, 'test file')}`
      : `Ticked ${plural(r.matched, 'test file')}`;
    const parts = [lead];
    if (r.already) parts.push(`${r.already} already viewed`);
    if (r.failed)  parts.push(`${r.failed} couldn't be ticked`);
    return parts.join(' · ');
  }

  async function sweep(source) {
    const settings = testTickRules.mergeSettings(await chrome.storage.sync.get(null));
    const matcher  = testTickRules.buildMatcher(settings);
    const { previewOnly, delayMs } = settings;
    const toast = showToast(previewOnly ? 'Looking for test files…' : 'Ticking test files…');
    const startY = window.scrollY;
    console.log(LOG, `${previewOnly ? 'Preview' : 'Run'} started (${source}).`);
    for (const e of matcher.errors) console.warn(LOG, `extra pattern on line ${e.line} ignored:`, e.message);

    const inspected = new Set(), done = new Set(), tries = new Map();
    let matched = 0, already = 0, failed = 0, nopath = 0, stall = 0;

    while (stall < 3) {
      let progressed = false, rescan = true;

      while (rescan) {
        rescan = false;
        for (const t of toggles()) {
          const p = pathFor(t);
          if (!p) { if (++nopath <= 3) console.warn(LOG, 'no path for toggle:', t); continue; }

          if (!inspected.has(p)) {
            inspected.add(p);
            progressed = true;
            if (VERBOSE) console.log(LOG, '  inspected:', JSON.stringify(p),
                                     matcher.test(p) ? '→ test' : '');
          }
          if (done.has(p)) continue;
          if (!matcher.test(p)) { done.add(p); continue; }
          if (isViewed(t)) { done.add(p); already++; console.log(LOG, '• already viewed:', p); continue; }
          if (previewOnly) { done.add(p); matched++; console.log(LOG, '• would tick:', p); continue; }

          const n = (tries.get(p) || 0) + 1;
          tries.set(p, n);
          console.log(LOG, '✓ ticking:', p, n > 1 ? `(attempt ${n})` : '');
          t.click();
          await sleep(delayMs);

          const fresh = toggles().find(x => pathFor(x) === p);   // node may have re-rendered
          if (isViewed(fresh || t)) { done.add(p); matched++; toast.update(`Ticked ${matched}…`); }
          else if (n >= MAX_TRIES)  { done.add(p); failed++; console.warn(LOG, 'could not tick:', p); }
          rescan = true;        // list changed under us - resweep with live nodes
          break;
        }
      }

      stall = progressed ? 0 : stall + 1;
      if (!(await advance())) break;
    }

    window.scrollTo({ top: startY });   // advance() scrolled to load files; put the reader back

    const result = { matched, already, failed, nopath, inspected: inspected.size, previewOnly, source };
    const text = summary(result);
    console.log(LOG, text + (nopath ? ` (${nopath} toggles with no resolvable path)` : ''));
    toast.done(text);
    chrome.runtime.sendMessage({ type: 'testTick:done', result, text }).catch(() => {});
    return result;
  }

  /* ---- toast, in a shadow root so GitHub's styles can't reach it ---- */

  const TICK_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">' +
    '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" ' +
    'stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function showToast(text) {
    document.getElementById('test-tick-toast')?.remove();
    const host = document.createElement('div');
    host.id = 'test-tick-toast';
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        .toast { position: fixed; right: 20px; bottom: 20px; z-index: 2147483647;
                 display: flex; align-items: center; gap: 10px; max-width: 420px;
                 padding: 10px 12px 10px 14px; border-radius: 10px;
                 background: #1f2328; color: #fff; box-shadow: 0 6px 24px rgba(0,0,0,.3);
                 font: 14px/1.4 -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif; }
        .icon { display: grid; place-items: center; flex: none; width: 26px; height: 26px;
                border-radius: 7px; background: #15803d; color: #fff; }
        .text { flex: 1; }
        button { flex: none; border: 0; background: none; color: #9198a1; cursor: pointer;
                 font-size: 18px; line-height: 1; padding: 2px 4px; }
        button:hover { color: #fff; }
      </style>
      <div class="toast" role="status" aria-live="polite">
        <span class="icon">${TICK_SVG}</span>
        <span class="text"></span>
        <button type="button" aria-label="Dismiss">×</button>
      </div>`;
    const span = root.querySelector('.text');
    span.textContent = 'Test Tick: ' + text;
    root.querySelector('button').addEventListener('click', () => host.remove());
    document.body.append(host);
    return {
      update(t) { span.textContent = 'Test Tick: ' + t; },
      done(t) {
        span.textContent = 'Test Tick: ' + t;
        setTimeout(() => host.remove(), 8000);
      },
    };
  }

  /* ---- public surface ---- */

  let running = null;

  globalThis.testTick = {
    alive: () => !!chrome.runtime?.id,
    hasToggles: () => toggles().length > 0,
    // source is 'button' or 'auto', for the log. A second call while a run is going returns {busy}.
    run({ source = 'button' } = {}) {
      if (running) return Promise.resolve({ busy: true });
      running = sweep(source)
        .catch(e => {
          console.error(LOG, e);
          showToast('Something went wrong. See the console.').done('Something went wrong. See the console.');
          return { error: String(e?.message || e) };
        })
        .finally(() => { running = null; });
      return running;
    },
  };

})();
