# Test Tick

A Chrome extension that ticks GitHub's **Viewed** box on every test file in a pull request, so you can review the production code first and come back to the tests when you're ready.

- Recognises tests in Go, Python, PHP, JavaScript/TypeScript, Java/Kotlin, C# and Ruby, plus anything in a `tests/`, `test/`, `__tests__/`, `spec/`, `specs/` or `testing/` folder. You can switch languages off and add your own patterns.
- Works on GitHub's classic **Files changed** page and on the newer pull request view.
- Runs only when you ask, from the toolbar button or <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>V</kbd>, unless you switch on auto-run.
- Collects nothing. See [PRIVACY.md](PRIVACY.md).

**[Install from the Chrome Web Store](https://chromewebstore.google.com/detail/test-tick/gpdcfadgneoicgbnmbnbmncbbcjkkfgp).** It also works in Edge and Brave.

Not affiliated with or endorsed by GitHub.

## Using it

1. Open a pull request's **Files changed** tab. You need to be signed in to GitHub, because the Viewed boxes only appear for signed-in users.
2. Click the Test Tick icon, or press <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>V</kbd>. You can change the shortcut at `chrome://extensions/shortcuts`.
3. A note in the corner of the page counts the files it ticked, and the icon's badge shows the same number.

To run it on every pull request without clicking, open the extension's options and switch on **Run automatically**. Chrome then asks you to give Test Tick access to github.com. Without auto-run, Test Tick has no access to any site until you click it.

The options page also has:
- **Preview only**: counts the files without ticking them, and lists them in the developer console.
- A box to try a file path against your settings.

## Matching rules

| Language | Treated as a test |
|---|---|
| Go | `*_test.go`, anything under `testdata/` |
| Python | `test_*.py`, `*_test.py`, `conftest.py` |
| PHP | `*Test.php`, `*TestCase.php`, `Test*.php`, `*_test.php` |
| JavaScript / TypeScript | `*.test.js`, `*.spec.ts` and the `jsx`/`tsx`/`mjs`/`cjs` variants, anything under `__snapshots__/` |
| Java / Kotlin | `*Test`, `*Tests`, `*IT` (`.java`, `.kt`) |
| C# | `*Test.cs`, `*Tests.cs` |
| Ruby | `*_spec.rb`, `*_test.rb` |

The rules live in [`extension/shared/rules.js`](extension/shared/rules.js).

## Development

There are no dependencies. You need Node 20+ for the tests, and Python 3 with Pillow for the promo tile and packaging.

```sh
npm test                      # rule tests (node --test)
python tools/make-icons.py    # redraw store/promo-tile-440x280.png from the 128 px icon
sh tools/package.sh           # build dist/test-tick-<version>.zip for the Chrome Web Store
```

To try the extension, go to `chrome://extensions` (or `edge://extensions`), turn on **Developer mode**, choose **Load unpacked**, and pick the `extension/` folder. After changing a file, click the extension's reload button, then reload the GitHub tab.

GitHub has two layouts for a pull request's files: the classic `/files` page and the newer `/changes` page, which loads files as you scroll. Test changes on both.

## Releasing

Note each change under **Unreleased** in [CHANGELOG.md](CHANGELOG.md). To release, rename that heading to the new version and date, bump `version` in `extension/manifest.json` to match, and merge to `master`. The Release workflow runs the tests, builds the zip, tags the commit `v<version>` and publishes a GitHub release with the zip attached. Then upload that zip to the Chrome Web Store by hand. Pull requests run the same tests and build, and attach the zip to the workflow run, but don't release.

## Licence

[MIT](LICENSE)
