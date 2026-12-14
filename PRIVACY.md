# Test Tick privacy policy

_Last updated: 14 December 2026_

Test Tick does not collect, store, send or sell any personal or browsing data. It has no server, no analytics and no third-party code.

## What it reads

When you click the toolbar button, press the shortcut, or have auto-run switched on, Test Tick reads the file names on the GitHub pull request page you are viewing. It uses them, inside your browser, to decide which files are tests. File names and page content never leave your browser and are not stored.

## What it does

For each test file, Test Tick clicks GitHub's own **Viewed** checkbox, exactly as if you had clicked it. GitHub records that the same way it records your own clicks, under GitHub's privacy policy.

## What it stores

- **Your settings** (languages, extra patterns, preview mode, click delay) are kept in Chrome's extension storage. If you have Chrome sync on, Chrome syncs them to your other browsers.
- **Whether auto-run is on** is kept in this browser only.
- **Which pull requests auto-run has already handled** in the current tab is kept in that tab's session storage, and is gone when the tab is closed.

None of this is sent anywhere by Test Tick.

## Permissions

- **activeTab, scripting**: run on the current tab when you click the button or press the shortcut.
- **declarativeContent**: grey out the toolbar button except on GitHub pull request pages. Your browser checks the page address itself, so Test Tick never learns which pages you visit.
- **storage**: keep your settings.
- **Access to github.com** (optional, and only if you switch on auto-run): notice when you open a pull request's files. Switching auto-run off removes the access.

## Contact

Questions or concerns: open an issue at <https://github.com/ferdbags/test-tick/issues>.
