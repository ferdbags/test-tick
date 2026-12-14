/* Test Tick service worker.
   - Toolbar button and shortcut: inject the marker into the current tab (activeTab) and start a run.
   - Button state: greyed out except on GitHub pull request pages, using declarativeContent.
   - Badge: shows each tab's result, reported back by the marker.
   - Auto-run: registers the content scripts on github.com while auto-run is on and the optional
     github.com permission is granted, and unregisters them otherwise. */

importScripts('shared/rules.js');

const GITHUB = ['https://github.com/*'];
const AUTO_ID = 'test-tick-auto';
const MARKER_FILES = ['shared/rules.js', 'content/marker.js'];
const DEFAULT_TITLE = 'Test Tick: tick the test files on this pull request';

const GREEN = '#15803d', GREY = '#6e7781', RED = '#cf222e';

/* ---- button and shortcut ---- */

// The manifest binds the shortcut to _execute_action, which fires onClicked as there is no popup.
chrome.action.onClicked.addListener(tab => runInTab(tab));

async function runInTab(tab) {
  if (!testTickRules.prKey(tab.url)) {
    flash(tab.id, '?', GREY, 'Open a pull request\'s "Files changed" tab, then click Test Tick.');
    return;
  }
  try {
    const target = { tabId: tab.id };
    await chrome.scripting.executeScript({ target, files: MARKER_FILES });
    // Don't wait for the run: it reports back with a testTick:done message.
    await chrome.scripting.executeScript({ target, func: () => { globalThis.testTick.run(); } });
  } catch (e) {
    flash(tab.id, '!', RED, `Test Tick couldn't run on this page: ${e.message}`);
  }
}

/* ---- button state ---- */

// The button is disabled everywhere, and a declarativeContent rule enables it on any page of a
// pull request. The browser matches the URL itself, so Test Tick never sees which pages are
// visited. On a PR's other tabs (Conversation, Commits, Checks) the button stays enabled, so a
// click there still gets the "open Files changed" hint from runInTab.
async function syncButtonState() {
  await chrome.action.disable();
  await new Promise(resolve => chrome.declarativeContent.onPageChanged.removeRules(undefined, resolve));
  chrome.declarativeContent.onPageChanged.addRules([{
    conditions: [new chrome.declarativeContent.PageStateMatcher({
      pageUrl: { originAndPathMatches: testTickRules.PR_PAGE },
    })],
    actions: [new chrome.declarativeContent.ShowAction()],
  }]);
}

chrome.runtime.onInstalled.addListener(() => syncButtonState().catch(e => console.error('[Test Tick] button state:', e)));
chrome.runtime.onStartup.addListener(() => syncButtonState().catch(e => console.error('[Test Tick] button state:', e)));

/* ---- badge ---- */

async function setBadge(tabId, text, color, title) {
  try {
    await chrome.action.setBadgeBackgroundColor({ tabId, color });
    await chrome.action.setBadgeText({ tabId, text });
    await chrome.action.setTitle({ tabId, title });
  } catch { /* the tab has closed */ }
}

// A short-lived badge for a hint or an error. A run's result shown in the meantime is left alone.
function flash(tabId, text, color, title) {
  setBadge(tabId, text, color, title);
  setTimeout(async () => {
    try {
      if (await chrome.action.getBadgeText({ tabId }) === text) setBadge(tabId, '', GREY, DEFAULT_TITLE);
    } catch { /* the tab has closed */ }
  }, 5000);
}

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg?.type !== 'testTick:done' || !sender.tab) return;
  const { matched, inspected } = msg.result;
  const text = !inspected ? '?' : String(matched);
  setBadge(sender.tab.id, text, inspected ? GREEN : GREY, `Test Tick: ${msg.text}`);
});

/* ---- auto-run ---- */

// Calls can overlap (a storage change and a permission change arrive together), so run them in turn.
let syncing = Promise.resolve();
function syncAutoRun() {
  syncing = syncing.then(doSyncAutoRun).catch(e => console.error('[Test Tick] auto-run sync:', e));
  return syncing;
}

async function doSyncAutoRun() {
  const { autoRun = false } = await chrome.storage.local.get('autoRun');
  const granted = await chrome.permissions.contains({ origins: GITHUB });
  const registered =
    (await chrome.scripting.getRegisteredContentScripts({ ids: [AUTO_ID] })).length > 0;
  const want = autoRun && granted;

  if (want && !registered) {
    await chrome.scripting.registerContentScripts([{
      id: AUTO_ID,
      matches: GITHUB,
      js: [...MARKER_FILES, 'content/auto.js'],
      runAt: 'document_idle',
      persistAcrossSessions: true,
    }]);
  } else if (!want && registered) {
    await chrome.scripting.unregisterContentScripts({ ids: [AUTO_ID] });
  }

  // Access was revoked from the extension's details page: show auto-run as off in Options too.
  if (autoRun && !granted) await chrome.storage.local.set({ autoRun: false });
}

chrome.runtime.onInstalled.addListener(syncAutoRun);
chrome.runtime.onStartup.addListener(syncAutoRun);
chrome.permissions.onAdded.addListener(syncAutoRun);
chrome.permissions.onRemoved.addListener(syncAutoRun);
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && 'autoRun' in changes) syncAutoRun();
});
