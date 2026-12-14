const test = require('node:test');
const assert = require('node:assert/strict');
const rules = require('../extension/shared/rules.js');

const isTest = (path, settings) => rules.buildMatcher(settings).test(path);

function expectAll(paths, expected, settings) {
  for (const p of paths) {
    assert.equal(isTest(p, settings), expected, `${p} should ${expected ? '' : 'not '}be a test`);
  }
}

test('Go', () => {
  expectAll(['foo_test.go', 'cmd/server/handler_TEST.go', 'pkg/x/testdata/input.json'], true);
  expectAll(['src/latest.go', 'main.go', 'pkg/testdatahelper.go'], false);
});

test('Python', () => {
  expectAll(['test_foo.py', 'app/test_models.py', 'app/models_test.py', 'conftest.py', 'a/conftest.py'], true);
  expectAll(['contest.py', 'app/latest_test_data.json', 'app/mytest_foo.py', 'protest.py'], false);
});

test('PHP', () => {
  expectAll(['FooTest.php', 'src/BarTestCase.php', 'src/TestHelpers.php', 'lib/foo_test.php'], true);
  expectAll(['src/Contest.php', 'src/Testing.php', 'src/test.php', 'src/Attestation.php'], false);
});

test('JavaScript / TypeScript', () => {
  expectAll(['foo.test.ts', 'a/b.spec.js', 'c.test.tsx', 'd.spec.mjs', 'e.test.cjs', 'src/__snapshots__/x.snap'], true);
  expectAll(['foo.ts', 'testUtils.ts', 'src/contest.js', 'spec.js', 'foo.test.json'], false);
});

test('Java / Kotlin', () => {
  expectAll(['FooTest.java', 'FooTests.kt', 'src/OrderServiceIT.java', 'Test.java'], true);
  expectAll(['Contest.java', 'src/AUDIT.java', 'src/Latest.kt', 'FooTest.scala'], false);
});

test('C#', () => {
  expectAll(['FooTest.cs', 'src/BarTests.cs'], true);
  expectAll(['Contest.cs', 'Testing.cs', 'foo.cs'], false);
});

test('Ruby', () => {
  expectAll(['foo_spec.rb', 'app/bar_test.rb'], true);
  expectAll(['inspect.rb', 'app/testing.rb'], false);
});

test('test folders', () => {
  expectAll(['tests/x.go', 'a/test/b.txt', 'src/__tests__/a.js', 'spec/models/user.rb',
             'specs/a.md', 'testing/helpers.py'], true);
  expectAll(['testing.md', 'contests/a.go', 'src/latest/a.go', 'tests.md'], false);
});

test('test folders can be switched off', () => {
  const s = { includeTestDirs: false };
  expectAll(['tests/x.go', 'src/__tests__/a.js'], false, s);
  expectAll(['tests/x_test.go'], true, s);   // still a test by its own name
});

test('a language can be switched off', () => {
  const s = { languages: { go: false } };
  expectAll(['foo_test.go'], false, s);
  expectAll(['test_foo.py', 'tests/foo.go'], true, s);
});

test('extra patterns match case-insensitively and report bad lines', () => {
  const m = rules.buildMatcher({ extraPatterns: '\\.feature$\n\n(unclosed\n^fixtures/' });
  assert.equal(m.test('login.FEATURE'), true);
  assert.equal(m.test('fixtures/users.json'), true);
  assert.equal(m.test('src/fixtures.go'), false);
  assert.equal(m.errors.length, 1);
  assert.equal(m.errors[0].line, 3);
  assert.equal(m.errors[0].pattern, '(unclosed');
});

test('mergeSettings fills gaps and clamps the delay', () => {
  const s = rules.mergeSettings({ languages: { go: false }, delayMs: 10 });
  assert.equal(s.languages.go, false);
  assert.equal(s.languages.python, true);
  assert.equal(s.includeTestDirs, true);
  assert.equal(s.delayMs, rules.MIN_DELAY_MS);
  assert.equal(rules.mergeSettings({ delayMs: 99999 }).delayMs, rules.MAX_DELAY_MS);
  assert.equal(rules.mergeSettings({ delayMs: 'x' }).delayMs, rules.DEFAULT_SETTINGS.delayMs);
  assert.equal(rules.mergeSettings({ delayMs: '' }).delayMs, rules.DEFAULT_SETTINGS.delayMs);
  assert.equal(rules.mergeSettings({ delayMs: '500' }).delayMs, 500);
  assert.deepEqual(rules.mergeSettings(undefined), rules.mergeSettings({}));
});

test('prKey recognises both file views and nothing else', () => {
  assert.equal(rules.prKey('https://github.com/o/r/pull/12/files'), 'github.com/o/r/12');
  assert.equal(rules.prKey('https://github.com/o/r/pull/12/changes'), 'github.com/o/r/12');
  assert.equal(rules.prKey('https://github.com/o/r/pull/12/files/abc123?w=1#diff-x'), 'github.com/o/r/12');
  assert.equal(rules.prKey('https://github.com/o/r/pull/12/changes?diff=split'), 'github.com/o/r/12');
  assert.equal(rules.prKey('https://github.com/o/r/pull/12'), null);
  assert.equal(rules.prKey('https://github.com/o/r/pull/12/commits'), null);
  assert.equal(rules.prKey('https://github.com/o/r/pulls'), null);
  assert.equal(rules.prKey('https://github.com/o/r/pull/12/filesx'), null);
  assert.equal(rules.prKey('chrome://extensions'), null);
  assert.equal(rules.prKey('not a url'), null);
});

test('isPrPage enables the button on every page of a PR and nowhere else', () => {
  assert.equal(rules.isPrPage('https://github.com/o/r/pull/12'), true);
  assert.equal(rules.isPrPage('https://github.com/o/r/pull/12/files'), true);
  assert.equal(rules.isPrPage('https://github.com/o/r/pull/12/changes?diff=split'), true);
  assert.equal(rules.isPrPage('https://github.com/o/r/pull/12/commits'), true);
  assert.equal(rules.isPrPage('https://github.com/o/r/pull/12#issuecomment-1'), true);
  assert.equal(rules.isPrPage('https://github.com/o/r/pulls'), false);
  assert.equal(rules.isPrPage('https://github.com/o/r/pull/abc'), false);
  assert.equal(rules.isPrPage('https://github.com/o/r/pull/12x'), false);
  assert.equal(rules.isPrPage('https://github.com/o/r'), false);
  assert.equal(rules.isPrPage('https://gist.github.com/o/r/pull/12'), false);
  assert.equal(rules.isPrPage('https://github.com.evil.example/o/r/pull/12'), false);
  assert.equal(rules.isPrPage('http://github.com/o/r/pull/12'), false);
  assert.equal(rules.isPrPage('chrome://extensions'), false);
  assert.equal(rules.isPrPage('not a url'), false);
});

test('every PR files page is also a PR page', () => {
  for (const url of ['https://github.com/o/r/pull/12/files', 'https://github.com/o/r/pull/12/changes',
                     'https://github.com/o/r/pull/12/files/abc123?w=1#diff-x']) {
    assert.ok(rules.prKey(url) && rules.isPrPage(url), url);
  }
});
