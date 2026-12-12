/* Test Tick options. Rule settings go to chrome.storage.sync; autoRun goes to chrome.storage.local
   with the optional github.com permission, which background.js watches to (un)register auto-run. */

const R = globalThis.testTickRules;
const GITHUB = ['https://github.com/*'];
const $ = id => document.getElementById(id);

let statusTimer;
function showStatus(text) {
  $('status').textContent = text;
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => { $('status').textContent = ''; }, 2000);
}

/* ---- rule settings ---- */

function renderLanguages(languages) {
  const box = $('languages');
  for (const [key, lang] of Object.entries(R.LANGUAGES)) {
    const label = document.createElement('label');
    label.className = 'check';
    label.innerHTML = '<input type="checkbox"><span><span class="name"></span> ' +
                      '<span class="examples"></span></span>';
    const input = label.querySelector('input');
    input.dataset.lang = key;
    input.checked = !!languages[key];
    label.querySelector('.name').textContent = lang.label;
    label.querySelector('.examples').textContent = lang.examples;
    box.append(label);
  }
}

function readForm() {
  const languages = {};
  for (const input of document.querySelectorAll('[data-lang]')) languages[input.dataset.lang] = input.checked;
  return R.mergeSettings({
    languages,
    includeTestDirs: $('includeTestDirs').checked,
    extraPatterns: $('extraPatterns').value,
    previewOnly: $('previewOnly').checked,
    delayMs: $('delayMs').value,
  });
}

function renderPatternErrors(errors) {
  const list = $('patternErrors');
  list.replaceChildren(...errors.map(e => {
    const li = document.createElement('li');
    li.textContent = `Line ${e.line}: ${e.message}`;
    return li;
  }));
  list.hidden = errors.length === 0;
}

async function save() {
  const settings = readForm();
  const { errors } = R.compileExtra(settings.extraPatterns);
  renderPatternErrors(errors);
  updateTry();
  if (errors.length) { showStatus('Not saved: fix the extra patterns first.'); return; }
  await chrome.storage.sync.set(settings);
  showStatus('Saved');
}

function updateTry() {
  const path = $('tryPath').value.trim();
  const out = $('tryResult');
  if (!path) { out.textContent = ''; out.className = ''; return; }
  const hit = R.buildMatcher(readForm()).test(path);
  out.textContent = hit ? '✓ Test Tick would tick this' : '✗ Not treated as a test';
  out.className = hit ? 'yes' : 'no';
}

/* ---- auto-run ---- */

async function onAutoRunChange(e) {
  const box = e.target;
  if (box.checked) {
    // permissions.request must be the first await, while the click still counts as a user gesture.
    const granted = await chrome.permissions.request({ origins: GITHUB });
    if (!granted) { box.checked = false; showStatus('Auto-run needs access to github.com.'); return; }
    await chrome.storage.local.set({ autoRun: true });
    showStatus('Auto-run on');
  } else {
    await chrome.storage.local.set({ autoRun: false });
    await chrome.permissions.remove({ origins: GITHUB });
    showStatus('Auto-run off');
  }
}

/* ---- start-up ---- */

async function init() {
  const settings = R.mergeSettings(await chrome.storage.sync.get(null));
  const { autoRun = false } = await chrome.storage.local.get('autoRun');
  const granted = await chrome.permissions.contains({ origins: GITHUB });

  renderLanguages(settings.languages);
  $('includeTestDirs').checked = settings.includeTestDirs;
  $('extraPatterns').value = settings.extraPatterns;
  $('previewOnly').checked = settings.previewOnly;
  $('delayMs').value = settings.delayMs;
  $('delayMs').min = R.MIN_DELAY_MS;
  $('delayMs').max = R.MAX_DELAY_MS;
  $('autoRun').checked = autoRun && granted;
  renderPatternErrors(R.compileExtra(settings.extraPatterns).errors);

  const cmd = (await chrome.commands.getAll()).find(c => c.name === '_execute_action');
  $('shortcut').textContent = cmd?.shortcut || 'no shortcut set';

  document.querySelectorAll('[data-lang], #includeTestDirs, #previewOnly')
    .forEach(el => el.addEventListener('change', save));
  $('delayMs').addEventListener('change', () => { $('delayMs').value = readForm().delayMs; save(); });
  let typing;
  $('extraPatterns').addEventListener('input', () => { clearTimeout(typing); typing = setTimeout(save, 500); });
  $('tryPath').addEventListener('input', updateTry);
  $('autoRun').addEventListener('change', onAutoRunChange);
  $('change-shortcut').addEventListener('click', () =>
    chrome.tabs.create({ url: 'chrome://extensions/shortcuts' }));

  // Access can be revoked from the extension's details page while this tab is open.
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && 'autoRun' in changes) $('autoRun').checked = !!changes.autoRun.newValue;
  });
}

init();
