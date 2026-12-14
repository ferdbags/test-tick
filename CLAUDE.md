# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

**Test Tick** is a Manifest V3 Chrome extension that ticks GitHub's "Viewed" checkbox on every test file in a pull request. It's published on the Chrome Web Store from the owner's personal account. The source is at `github.com/ferdbags/test-tick` (default branch `master`).

The GitHub repo uses **SHA-256 object IDs**. A fresh clone works as normal, but `git init` needs `--object-format=sha256` before it can fetch from this remote.

## Commands

No dependencies. Node 20+ for the tests, Python 3 with Pillow for the promo tile and packaging.

```sh
npm test                                   # rule tests: node --test runs test/*.test.js
node --test --test-name-pattern=PHP        # one test by name
python tools/make-icons.py                 # redraw store/promo-tile-440x280.png from extension/icons/icon128.png
sh tools/package.sh                        # dist/test-tick-<version>.zip, manifest.json at the zip root
python tools/fit-screenshot.py in.png store/screenshots/1-name.png   # size a store screenshot to 1280x800
```

The icons in `extension/icons/` are hand-made, not generated: replace the PNGs directly (16, 32, 48 and 128 px), then rerun `make-icons.py` so the promo tile picks up the new 128 px logo.

Git Bash on this machine has no `zip`, so `package.sh` uses `python -m zipfile`. Every PR adds a line under **Unreleased** in `CHANGELOG.md`, linking the PR. Bump `version` in `extension/manifest.json` for every Web Store upload, and rename **Unreleased** to that version and date in the same PR. Merging a new version to `master` makes `.github/workflows/release.yml` tag it `v<version>` and publish a GitHub release with the zip; the Web Store upload itself is manual. The workflow fetches with plain `git` so it can `git init --object-format=sha256` first (see above).

There are no browser tests. Check behaviour by hand: load `extension/` unpacked (`chrome://extensions` or `edge://extensions`, Developer mode, Load unpacked), reload it after each change, then reload the GitHub tab. Chrome isn't installed on the dev machine; Edge is.

## Architecture

**`shared/rules.js` is the one source of truth.** It holds the language patterns (`LANGUAGES`), `TEST_DIRS`, `DEFAULT_SETTINGS`, `mergeSettings`, `buildMatcher` and `prKey` (the URL check for a PR's file list). It is a classic script that assigns `globalThis.testTickRules` and also `module.exports`. That lets four different contexts load it unchanged:
- the service worker, with `importScripts`
- the options page, with a `<script>` tag
- the content scripts, injected first
- the Node tests, with `require`

Keep it free of ES module syntax and of `chrome.*` calls.

**Button state.** `syncButtonState()` in `background.js` (on install and on startup) disables the action everywhere, then adds a `declarativeContent` rule with `ShowAction` that enables it on any page of a PR. The pattern is `PR_PAGE` in `shared/rules.js`, matched against origin + path; it is RE2 for `declarativeContent`, so keep it to syntax RE2 and JavaScript share, and `isPrPage()` tests it in Node. The button stays enabled on a PR's non-file tabs on purpose, so a click there still shows the "open Files changed" `?` hint.

**Two ways the marker gets into a page.** Both load `shared/rules.js` and `content/marker.js` into the extension's isolated world, so `marker.js` can be loaded twice in one page. Its guard (`globalThis.testTick?.alive()`) keeps the first copy, unless an extension reload or update has left that copy orphaned.
- **Button / shortcut** (`background.js`). The shortcut is bound to `_execute_action`, so it fires `action.onClicked` (there is no popup). `activeTab` allows `executeScript` with the files, then a second `executeScript` calls `testTick.run()` without waiting for it.
- **Auto-run.**
  - When `autoRun` (in `chrome.storage.local`) is on and the optional `https://github.com/*` permission is granted, `syncAutoRun()` registers `rules.js`, `marker.js` and `content/auto.js` with `chrome.scripting.registerContentScripts`. Otherwise it unregisters them.
  - Calls to `syncAutoRun()` are queued, because storage and permission events arrive together.
  - `auto.js` polls `location.href` every second, because GitHub navigates without reloading. It runs once per PR per tab, tracked by a `sessionStorage` flag, after waiting for the Viewed toggles to render.

**Settings storage.**
- Rule settings live in `chrome.storage.sync`.
- `autoRun` lives in `chrome.storage.local`, because the host permission it depends on is granted per browser. In sync storage, a browser without the permission would switch auto-run off everywhere.
- The options page requests or removes the permission, and `background.js` reacts through `permissions.onAdded` / `onRemoved` and `storage.onChanged`.

**Results.** `marker.js` shows a toast in a shadow root and logs each file to the console. It sends `{type: 'testTick:done', result, text}` to the service worker, which sets that tab's badge.

**`content/marker.js`: how it finds and ticks files.** GitHub serves two DOMs for a PR's files, and every helper has to handle both:
- **Classic `/files`.** Each file sits under `data-path` (or `data-tagsearch-path`), and the toggle is `input.js-reviewed-checkbox`.
- **New `/changes`.** A virtualised React list. Files render lazily and re-render after a click. The toggle is a button labelled "Viewed" or "Not viewed". The path comes from `aria-label="Diff for: …"` or the header heading.

The helpers:
- `toggles()` keeps only visible controls, because sticky headers repeat them.
- `pathFor()` tries `data-path` first, then walks up to 15 ancestors through the `LABELLED` and then `HEADING` selectors. It stops at a `region` / `section` / `main` boundary. Never add `a[href*="/blob/"]`: it matches the CODEOWNERS link.
- `isViewed()` checks, in order: `input.checked`, an inner checkbox, `aria-pressed` / `aria-checked`, then the label text.
- `clean()` strips zero-width and bidi characters GitHub puts into paths.

The run loop clicks one file, waits `delayMs` (each click is a GitHub request), looks the toggle up again by path, and restarts the sweep. `advance()` scrolls to pull in more files. The run stops after three sweeps that find no new paths, then restores the scroll position.

**Permissions are deliberately minimal**: `activeTab`, `declarativeContent`, `scripting`, `storage`, plus optional github.com access. With these, a default install shows no warning and Web Store review stays simple. Adding a permission means updating `PRIVACY.md` and the justifications in `store/listing.md`.

## Testing a change by hand

Use a public PR that changes test files, in both the `/files` and `/changes` views:

1. Turn on **Preview only** in Options and check the "would tick" list in the console.
2. Turn preview off and run for real.
3. Run again and check that everything is reported as already viewed.

For anything touching `auto.js` or `background.js`:
- Navigate from the PR list into a PR, then from Conversation to Files, with no reload. It should run once.
- Reload. It shouldn't run again.
- Toggle auto-run off and on, and revoke site access from the extension's details page. Each should stop or restart auto-run as expected.

## Publishing

`store/listing.md` holds every Chrome Web Store dashboard field: description, privacy-tab justifications, distribution and the screenshot shot list. Keep it in step with the manifest, the permissions and `PRIVACY.md`. The privacy policy URL points at `PRIVACY.md` on `master`.
