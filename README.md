# @tmjssz/jsonresume-theme-even

[![npm version](https://img.shields.io/npm/v/%40tmjssz%2Fjsonresume-theme-even)](https://www.npmjs.com/package/@tmjssz/jsonresume-theme-even)
[![CI](https://github.com/tmjssz/jsonresume-theme-even-compact/actions/workflows/main.yml/badge.svg?branch=main)](https://github.com/tmjssz/jsonresume-theme-even-compact/actions/workflows/main.yml?query=branch%3Amain)
[![Demo](https://img.shields.io/badge/demo-live-527575)](https://tmjssz.github.io/jsonresume-theme-even-compact/)
[![npm downloads](https://img.shields.io/npm/dm/%40tmjssz%2Fjsonresume-theme-even)](https://www.npmjs.com/package/@tmjssz/jsonresume-theme-even)
[![License](https://img.shields.io/npm/l/%40tmjssz%2Fjsonresume-theme-even)](https://github.com/tmjssz/jsonresume-theme-even-compact/blob/main/LICENSE)

Fork of [jsonresume-theme-even](https://github.com/rbardini/jsonresume-theme-even).

A flat [JSON Resume](https://jsonresume.org/) theme, compatible with the latest [resume schema](https://github.com/jsonresume/resume-schema).

- 💄 Markdown support
- 📐 CSS grid layout
- 🌗 Light and dark modes
- 🎨 Customizable colors
- 🧩 Standalone CLI
- 📦 ESM and CommonJS builds
- 🤖 TypeScript typings

[View demo →](https://tmjssz.github.io/jsonresume-theme-even-compact/)

<p>
  <img src="https://raw.githubusercontent.com/tmjssz/jsonresume-theme-even-compact/main/docs/preview/page-1.png" alt="First page of the JSON Resume sample rendered with the theme" width="49%">
  <img src="https://raw.githubusercontent.com/tmjssz/jsonresume-theme-even-compact/main/docs/preview/page-2.png" alt="Second page of the JSON Resume sample rendered with the theme" width="49%">
</p>

## Installation

```console
# Yarn
yarn add @tmjssz/jsonresume-theme-even

# NPM
npm install @tmjssz/jsonresume-theme-even
```

## Usage

### With resume-cli

[resume-cli](https://github.com/jsonresume/resume-cli) comes with _Even_ and uses it by default, so you don't even (pun intended) need to install the theme yourself:

```console
npm install resume-cli
npx resume export resume.html
```

### With Resumed

[Resumed](https://github.com/rbardini/resumed) requires you to install the theme, since it does not come with any by default. It will then automatically load and use _Even_ when rendering a resume:

```console
npm install resumed @tmjssz/jsonresume-theme-even
npx resumed render --theme @tmjssz/jsonresume-theme-even
```

### Standalone usage

_Even_ comes with a barebones CLI that reads resumes from `stdin` and outputs HTML to `stdout`. This allows usage without any resume builder tools:

```console
npx @tmjssz/jsonresume-theme-even < resume.json > resume.html
```

## Options

### PDF pagination

When printing, the theme keeps headings with their content and tries to keep short entries and individual bullets together. Roles at the same employer can break between positions. Long entries can continue on the next page.

To start a role on a new page, set `"breakBefore": true` on its `work` entry. On the first role this moves the Experience heading with it. Leave the field out for automatic pagination. These rules only affect print and PDF output.

### Colors

You can override theme colors via the `.meta.themeOptions.colors` resume field. Each entry defines a tuple of light and (optional) dark color values. If only one array value is defined, it will be used in both light and dark modes.

Here's an example using the default theme colors:

```json
{
  "meta": {
    "themeOptions": {
      "colors": {
        "background": ["#ffffff", "#121113"],
        "dimmed": ["#f3f4f6", "#222222"],
        "primary": ["#111827", "#c1c1c1"],
        "secondary": ["#6b7280", "#888888"],
        "accent": ["#527575", "#5f8787"]
      }
    }
  }
}
```

## Testing

Run `npm ci` and `npm test -- --run`. The PDF tests print synthetic résumés on A4 paper using Google Chrome and read each page with Poppler's `pdftotext` (package `poppler-utils` on Ubuntu). To use another Chromium executable, set `CHROME_BIN` to its path.

### Previews

The **Preview** workflow renders the JSON Resume sample from `@jsonresume/schema` as HTML and PDF for every pull request and every push to `main`. The links are in a comment on the pull request and in the summary of each run, and need a GitHub login. For a branch without a pull request, use **Actions → Preview → Run workflow**.

The comment also shows the PDF pages as images. They are stored in `docs/preview`. When a pull request changes how they look, the GitHub App commits the new images to its branch, so pull before you push again. This doesn't work for pull requests from forks or Dependabot. If two pull requests conflict in these images, merge `main` and keep either version. The workflow then replaces them.

### Visual regression

The **Visual regression** workflow renders the résumés from `@jsonresume/schema`, plus two variants of them, with the theme from the pull request and from its base branch. It compares the web page (desktop in light and dark, mobile) and the PDF pages. The summary of every run links a report with all images, showing changed ones before and after. If any pixel differs, a comment on the pull request links it too, and the workflow waits for an approval: open the run and choose **Review deployments**. Every push that still looks different from the base branch needs a new approval, including the commit with new preview images, so wait for that one first.

This needs a `visual-approval` environment with required reviewers, and **Visual regression** as a required check for `main`. Leave **Prevent self-review** off to approve your own pull requests.

To compare locally, build both versions and run:

```sh
node .github/scripts/visual-regression/compare.js ../path-to-base . visual-regression.html
```

## Releases

The **Main** workflow runs [Release Please](https://github.com/googleapis/release-please) after the tests pass on `main`. Use Conventional Commits for changes that reach `main`. For example, `fix: correct a date` requests a patch and `feat: add a section` requests a minor release.

### One-time setup

- Install the GitHub App on this repository with write access to contents, pull requests and issues. Add its Client ID (not the App ID) and private key as the `APP_CLIENT_ID` and `APP_PRIVATE_KEY` Actions secrets.
- In the npm package settings for `@tmjssz/jsonresume-theme-even`, add a GitHub Actions trusted publisher for `tmjssz/jsonresume-theme-even-compact` and workflow `release.yml`. Allow publishing and leave the environment blank. Alternatively, run this once as a package maintainer using a recent npm CLI with `npm trust` support.

  ```sh
  npm trust github @tmjssz/jsonresume-theme-even --repo tmjssz/jsonresume-theme-even-compact --file release.yml --allow-publish
  ```

### Publishing

1. Review the release PR for the version bump, npm lockfile, release manifest and generated changelog. The GitHub App opens it, so the required checks run on their own.
2. Merge the release PR when ready. After the checks pass on `main`, Release Please creates the `vX.Y.Z` tag and GitHub release, then starts **Publish to npm** at that tag. To retry Release Please, run **Main** on `main`.
3. Check **Publish to npm** in Actions. It verifies the tag, builds and tests the tarball, publishes that same tarball using OIDC with provenance, then verifies npm’s `latest` version. No npm token is needed.

For a dry run, select **Actions → Publish to npm → Run workflow** and leave **dry-run** checked. To retry publishing, select the existing release tag and uncheck **dry-run**. Only stable tags matching `package.json` with a published GitHub release are eligible. An already published version is skipped.
