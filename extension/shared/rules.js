/* Test Tick: which file paths count as tests, the default settings, and which URLs are a
   pull request's file list. Loaded as a classic script by the service worker (importScripts),
   the options page and the content scripts, and require()d by the Node tests. */

(function (root) {

  const LANGUAGES = {
    go: {
      label: 'Go',
      examples: 'foo_test.go, testdata/',
      patterns: [/_test\.go$/i, /(^|\/)testdata\//],
    },
    python: {
      label: 'Python',
      examples: 'test_foo.py, foo_test.py, conftest.py',
      patterns: [/(^|\/)test_[^/]+\.py$/i, /_test\.py$/i, /(^|\/)conftest\.py$/i],
    },
    php: {
      label: 'PHP',
      examples: 'FooTest.php, FooTestCase.php, TestFoo.php, foo_test.php',
      patterns: [/Test\.php$/, /TestCase\.php$/, /(^|\/)Test[A-Z][^/]*\.php$/, /_test\.php$/i],
    },
    js: {
      label: 'JavaScript / TypeScript',
      examples: 'foo.test.ts, foo.spec.jsx, __snapshots__/',
      patterns: [/\.(test|spec)\.[cm]?[jt]sx?$/i, /(^|\/)__snapshots__\//],
    },
    java: {
      label: 'Java / Kotlin',
      examples: 'FooTest.java, FooTests.kt, FooIT.java',
      patterns: [/(Tests?|[a-z0-9]IT)\.(java|kt)$/],
    },
    csharp: {
      label: 'C#',
      examples: 'FooTest.cs, FooTests.cs',
      patterns: [/Tests?\.cs$/],
    },
    ruby: {
      label: 'Ruby',
      examples: 'foo_spec.rb, foo_test.rb',
      patterns: [/_(spec|test)\.rb$/i],
    },
  };

  const TEST_DIRS = /(^|\/)(tests?|__tests__|spec|specs|testing)\//i;

  // Synced across the user's browsers. autoRun is not here: it lives in chrome.storage.local,
  // because the github.com permission it needs is granted per browser, not per account.
  const DEFAULT_SETTINGS = {
    languages: Object.fromEntries(Object.keys(LANGUAGES).map(k => [k, true])),
    includeTestDirs: true,
    extraPatterns: '',      // one regular expression per line
    previewOnly: false,     // find matches but tick nothing
    delayMs: 350,           // pause between clicks; each click is a request to GitHub
  };

  const MIN_DELAY_MS = 100;
  const MAX_DELAY_MS = 5000;

  // Fill in anything missing from stored settings, so a language added in a later version starts on.
  function mergeSettings(stored) {
    const s = stored || {};
    const delay = s.delayMs === '' || s.delayMs == null ? NaN : Number(s.delayMs);   // '' is a cleared field
    return {
      languages: { ...DEFAULT_SETTINGS.languages, ...(s.languages || {}) },
      includeTestDirs: s.includeTestDirs ?? DEFAULT_SETTINGS.includeTestDirs,
      extraPatterns: typeof s.extraPatterns === 'string' ? s.extraPatterns : '',
      previewOnly: !!s.previewOnly,
      delayMs: Number.isFinite(delay)
        ? Math.min(MAX_DELAY_MS, Math.max(MIN_DELAY_MS, delay))
        : DEFAULT_SETTINGS.delayMs,
    };
  }

  // Blank lines are skipped. Returns the regexes that compiled and an error for each line that didn't.
  function compileExtra(text) {
    const regexes = [], errors = [];
    (text || '').split(/\r?\n/).forEach((raw, i) => {
      const line = raw.trim();
      if (!line) return;
      try { regexes.push(new RegExp(line, 'i')); }
      catch (e) { errors.push({ line: i + 1, pattern: line, message: e.message }); }
    });
    return { regexes, errors };
  }

  function buildMatcher(settings) {
    const s = mergeSettings(settings);
    const patterns = Object.entries(LANGUAGES)
      .filter(([key]) => s.languages[key])
      .flatMap(([, lang]) => lang.patterns);
    if (s.includeTestDirs) patterns.push(TEST_DIRS);
    const extra = compileExtra(s.extraPatterns);
    patterns.push(...extra.regexes);
    return { test: path => patterns.some(r => r.test(path)), errors: extra.errors };
  }

  const PR_FILES_PATH = /^\/([^/]+)\/([^/]+)\/pull\/(\d+)\/(files|changes)(\/|$)/;

  // Any page of a pull request on github.com, matched against origin + path (no query or
  // fragment). The service worker hands this to declarativeContent, which uses RE2, so keep it
  // to syntax that RE2 and JavaScript read the same way.
  const PR_PAGE = '^https://github\\.com/[^/]+/[^/]+/pull/[0-9]+(/.*)?$';

  // True on any page of a pull request: the toolbar button is enabled there.
  function isPrPage(url) {
    let u;
    try { u = new URL(url); } catch { return false; }
    return new RegExp(PR_PAGE).test(u.origin + u.pathname);
  }

  // "host/owner/repo/123" for a PR's file list (classic /files or new /changes), otherwise null.
  function prKey(url) {
    let u;
    try { u = new URL(url); } catch { return null; }
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    const m = PR_FILES_PATH.exec(u.pathname);
    return m ? `${u.host}/${m[1]}/${m[2]}/${m[3]}` : null;
  }

  const api = {
    LANGUAGES, TEST_DIRS, DEFAULT_SETTINGS, MIN_DELAY_MS, MAX_DELAY_MS,
    mergeSettings, compileExtra, buildMatcher, prKey, PR_PAGE, isPrPage,
  };
  root.testTickRules = api;
  if (typeof module === 'object' && module.exports) module.exports = api;

})(globalThis);
