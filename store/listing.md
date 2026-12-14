# Chrome Web Store listing: Test Tick

Everything the developer dashboard asks for, ready to paste. The name, summary and icons come from `extension/manifest.json` and the uploaded zip.

## Package

- Upload: `dist/test-tick-<version>.zip`, built with `sh tools/package.sh`.
- Name (from the manifest): **Test Tick**
- Summary (from the manifest, 132 characters max): Ticks the Viewed box on test files in GitHub pull requests, so you can review the production code first.

## Store listing tab

**Description**

```
Review the code first. Tick off the tests.

Test Tick ticks the "Viewed" box on every test file in a GitHub pull request. The tests fold away and the file counter drops, leaving the production code to review first. Untick any file to bring it back.

HOW IT WORKS
• Open a pull request's "Files changed" tab.
• Click the Test Tick icon, or press Alt+Shift+V.
• Test Tick ticks each test file and tells you how many it ticked.

WHAT COUNTS AS A TEST
• Go: *_test.go, testdata/
• Python: test_*.py, *_test.py, conftest.py
• PHP: *Test.php, *TestCase.php, Test*.php, *_test.php
• JavaScript / TypeScript: *.test.*, *.spec.*, __snapshots__/
• Java / Kotlin: *Test, *Tests, *IT
• C#: *Test.cs, *Tests.cs
• Ruby: *_spec.rb, *_test.rb
• Anything in a tests/, test/, __tests__/, spec/, specs/ or testing/ folder
Switch any of these off, or add your own regular expressions, in the options.

ALSO
• Works on both the classic Files changed page and GitHub's newer pull request view, including large pull requests that load files as you scroll.
• Optional auto-run: tick the tests as soon as a pull request's files open.
• Preview mode: see what would be ticked without ticking anything.

PRIVATE BY DESIGN
Test Tick has no server, no analytics and no tracking. It reads file names on the page you're viewing, inside your browser, and never sends them anywhere. Out of the box it has no access to any website until you click it. Auto-run asks for access to github.com only when you switch it on.

Open source: https://github.com/ferdbags/test-tick

Test Tick is an independent project, not affiliated with or endorsed by GitHub.
```

**Category:** Developer Tools
**Language:** English

**Graphic assets**
- Store icon (128x128): `extension/icons/icon128.png`
- Screenshots (1280x800, 1 to 5): `store/screenshots/*.png`. See the shot list below.
- Small promo tile (440x280): `store/promo-tile-440x280.png`
- Marquee promo tile (1400x560): optional, skip.

**Additional fields**
- Homepage URL: https://github.com/ferdbags/test-tick
- Support URL: https://github.com/ferdbags/test-tick/issues

### Screenshot shot list

Take these in Chrome at a window size of 1280x800 or larger, on a public repository's pull request. Then run `python tools/fit-screenshot.py <raw.png> store/screenshots/<n>-<name>.png` on each.

1. **Classic Files changed page, just after a run.** Test files ticked and folded, the toast in the corner, the badge on the icon.
2. **The newer pull request view, the same moment.** Shows that both layouts work.
3. **Options page.** Languages, auto-run, preview.
4. (Optional) **Preview mode.** The toast saying "Preview: would tick N test files", with the console list.

Don't capture private repository names or other people's personal details.

## Privacy practices tab

**Single purpose**

```
Test Tick marks test files as "Viewed" on GitHub pull request pages, so reviewers can focus on production code first.
```

**Permission justifications**

- activeTab:
  ```
  When the user clicks the toolbar button or presses the keyboard shortcut, Test Tick needs temporary access to the current tab to find the pull request's test files and tick their Viewed boxes.
  ```
- declarativeContent:
  ```
  Greys out the toolbar button except on GitHub pull request pages, where Test Tick can run. The browser matches the page address against a fixed pattern itself, so Test Tick never sees which pages the user visits.
  ```
- scripting:
  ```
  Injects Test Tick's own bundled script into the current pull request page (when the user clicks the button) and, if the user turns on auto-run, registers that script for GitHub pages. No remote code is used.
  ```
- storage:
  ```
  Saves the user's settings: which languages count as tests, extra file patterns, preview mode, click delay and whether auto-run is on.
  ```
- Host permission (https://github.com/*, optional):
  ```
  Optional, requested only if the user turns on auto-run in the options. It lets Test Tick notice when a pull request's file list opens on github.com and tick the test files without a click. Turning auto-run off removes the permission.
  ```

**Remote code:** No, I am not using remote code.

**Data usage:** tick none of the data categories. Test Tick reads file names on the page locally and never collects or transmits them.

Tick all three certifications:
- I do not sell or transfer user data to third parties, outside of the approved use cases.
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose.
- I do not use or transfer user data to determine creditworthiness or for lending purposes.

**Privacy policy URL:** https://github.com/ferdbags/test-tick/blob/master/PRIVACY.md

## Distribution tab

- Visibility: **Public**
- Regions: all
- Pricing: free

## Test instructions tab (optional, helps the reviewer)

```
1. Sign in to GitHub (any free account; the Viewed checkboxes only appear when signed in).
2. Open the "Files changed" tab of any public pull request that changes test files, for example https://github.com/cli/cli/pull/15100/files (10 files, 4 of them tests: revoke_test.go, refreshable_test.go, logout_test.go and default_test.go).
3. Click the Test Tick toolbar icon (or press Alt+Shift+V). Test files are marked Viewed and a note in the bottom-right corner reports the count.
4. Optional: in the extension's options, turn on "Run automatically", accept the github.com permission prompt, and open another pull request's files. Test Tick runs without a click.
```

The example is a merged pull request in the public GitHub CLI repository, so it stays put. It also works for the screenshots.

## Before you submit

- [ ] Developer account registered on the personal Google account, 2-step verification on, registration fee paid, declared a **non-trader**.
- [x] `PRIVACY.md` is pushed to `master`, so the privacy policy URL resolves.
- [ ] Zip rebuilt from the version being submitted. Bump `version` in `extension/manifest.json` for every later upload.
- [x] Screenshots added.
