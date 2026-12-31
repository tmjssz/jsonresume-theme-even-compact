#!/usr/bin/env bash
set -euo pipefail

tarball=$(realpath "$1")
workdir=$(mktemp -d)
trap 'rm -rf "$workdir"' EXIT
cd "$workdir"
npm install --ignore-scripts --no-audit --no-fund "$tarball"

test -f node_modules/@tmjssz/jsonresume-theme-even/dist/LICENSE-html
test -f node_modules/@tmjssz/jsonresume-theme-even/dist/LICENSE-icons

node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { render } from '@tmjssz/jsonresume-theme-even'

const require = createRequire(import.meta.url)
const resume = { basics: { name: 'Theme smoke test' } }
const html = render(resume)
assert.match(html, /<title>Theme smoke test<\/title>/)
assert.equal(require('@tmjssz/jsonresume-theme-even').render(resume), html)
JS

echo '{"basics":{"name":"Theme smoke test"}}' | node_modules/.bin/jsonresume-theme-even > resume.html
grep -Fq '<title>Theme smoke test</title>' resume.html
