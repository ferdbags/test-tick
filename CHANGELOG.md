# Changelog

Notable changes to Test Tick. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions match `version` in `extension/manifest.json` and the Chrome Web Store.

## [Unreleased]

## [1.1.0] - 2026-12-14

### Changed

- The toolbar button is greyed out except on GitHub pull request pages. On a pull request's other tabs it stays clickable and still points you to Files changed. This adds the `declarativeContent` permission, and the browser does the page matching, so Test Tick still never sees which pages you visit. ([#9](https://github.com/ferdbags/test-tick/pull/9), closes [#8](https://github.com/ferdbags/test-tick/issues/8))

### Added

- A Release workflow. It runs the tests and builds the zip on every pull request. When a new version reaches `master`, it tags it `v<version>` and publishes a GitHub release with the zip attached. ([#7](https://github.com/ferdbags/test-tick/pull/7))
- A Chrome Web Store install link and a "Releasing" section in the README. ([#7](https://github.com/ferdbags/test-tick/pull/7))
- This changelog. ([#7](https://github.com/ferdbags/test-tick/pull/7))

## [1.0.0] - 2026-12-14

First release, published on the Chrome Web Store.

### Added

- Ticks GitHub's **Viewed** box on every test file in a pull request, on both the classic Files changed page and the newer pull request view, including large pull requests that load files as you scroll. ([#1](https://github.com/ferdbags/test-tick/pull/1))
- Runs from the toolbar button or <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>V</kbd>, with no site access until you click. ([#1](https://github.com/ferdbags/test-tick/pull/1))
- Optional auto-run, which asks for github.com access only while it is switched on. ([#1](https://github.com/ferdbags/test-tick/pull/1))
- An options page: test rules for Go, Python, PHP, JavaScript/TypeScript, Java/Kotlin, C# and Ruby, test folders, extra regular expressions, a path checker, preview mode and the click delay. ([#1](https://github.com/ferdbags/test-tick/pull/1))
- An in-page note and a badge on the icon that count the files ticked. ([#1](https://github.com/ferdbags/test-tick/pull/1))
- Hand-made icons. ([#2](https://github.com/ferdbags/test-tick/pull/2), [#5](https://github.com/ferdbags/test-tick/pull/5))
- Chrome Web Store listing, privacy policy, screenshots and promo tile. ([#1](https://github.com/ferdbags/test-tick/pull/1), [#3](https://github.com/ferdbags/test-tick/pull/3), [#4](https://github.com/ferdbags/test-tick/pull/4), [#6](https://github.com/ferdbags/test-tick/pull/6))

[Unreleased]: https://github.com/ferdbags/test-tick/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/ferdbags/test-tick/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/ferdbags/test-tick/releases/tag/v1.0.0
