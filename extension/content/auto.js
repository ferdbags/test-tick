/* Test Tick auto-run: registered on github.com (with shared/rules.js and content/marker.js) only
   while auto-run is switched on. GitHub moves between pages without reloading, so this checks the
   URL every second and starts one run per pull request per tab when its file list appears. */

(() => {

  if (globalThis.testTickAuto) return;
  globalThis.testTickAuto = true;

  const WAIT_FOR_FILES_MS = 15000;
  let lastUrl = '';
  const timer = setInterval(check, 1000);
  check();

  async function waitForToggles(ms) {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if (globalThis.testTick.hasToggles()) return true;
      await new Promise(r => setTimeout(r, 500));
    }
    return false;
  }

  async function check() {
    if (!chrome.runtime?.id) { clearInterval(timer); return; }   // extension updated or removed
    if (location.href === lastUrl) return;
    lastUrl = location.href;

    const key = testTickRules.prKey(location.href);
    if (!key) return;
    const flag = 'testTick:autoRan:' + key;   // sessionStorage: survives reloads in this tab only
    if (sessionStorage.getItem(flag)) return;

    // The script stays in already-open tabs after auto-run is switched off, so ask again.
    const { autoRun } = await chrome.storage.local.get('autoRun');
    if (!autoRun) return;

    if (!(await waitForToggles(WAIT_FOR_FILES_MS))) return;   // signed out, or nothing to review
    if (testTickRules.prKey(location.href) !== key) return;    // navigated away while waiting

    sessionStorage.setItem(flag, '1');
    globalThis.testTick.run({ source: 'auto' });
  }

})();
