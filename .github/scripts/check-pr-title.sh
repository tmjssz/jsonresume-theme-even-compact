#!/usr/bin/env bash
# Asserts that a pull request title is a Conventional Commits subject line.
#
# On a squash merge the PR title becomes the commit subject on main, and release-please reads those
# subjects to decide the next version. A title it cannot parse never bumps anything.
#
# Runnable locally: .github/scripts/check-pr-title.sh "feat(cli): add a thing"
set -euo pipefail

# The type set from commitlint's config-conventional, which is what release-please's `node` release
# type expects. feat and fix drive minor and patch bumps; a trailing `!` drives a major.
types='build|chore|ci|docs|feat|fix|perf|refactor|revert|style|test'

# Zero arguments is a caller bug (a workflow that lost its `env:` wiring), not an untitled PR, and
# it must not read as an empty title that happens to fail — exit 2 to say so distinctly.
if [ "$#" -eq 0 ]; then
  echo "usage: $(basename "${BASH_SOURCE[0]}") <pull-request-title>" >&2
  exit 2
fi

title="$1"

# Surrounding whitespace is invisible in the GitHub UI, so a title failing only because of a stray
# leading space would be rejected with a cause the author cannot see. Trim instead of rejecting.
# This also collapses a whitespace-only subject ("feat:   ") to "feat:", which the pattern rejects.
shopt -s extglob
title="${title##+([[:space:]])}"
title="${title%%+([[:space:]])}"

# Scopes are lowercase and free-form rather than an allowlist, which would be one more thing to maintain.
#
# Deliberately not enforced: subject capitalisation, trailing periods, and subject length. Those
# are style, and this gate exists for release-please, not for taste.
if [[ $title =~ ^($types)(\([a-z0-9-]+\))?!?:\ .+$ ]]; then
  echo "ok: $title"
  exit 0
fi

echo "::error::pull request title is not a conventional commit: '${title}'"
cat >&2 <<USAGE

Expected:  type(optional-scope): subject
           type(optional-scope)!: subject   # ! marks a breaking change

Allowed types: ${types//|/, }

Examples:  feat(theme): add a sidebar layout
           fix: render certificates without a summary
           chore(deps): bump vite from 8.3.4 to 8.3.5

The scope is lowercase letters, digits and hyphens. The subject must be non-empty and
separated from the colon by a single space.
USAGE
exit 1
