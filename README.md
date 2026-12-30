# @tmjssz/jsonresume-theme-even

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
