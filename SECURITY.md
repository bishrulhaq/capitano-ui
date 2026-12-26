# Security

## Report a problem

Please report security problems in private, not in a public issue: open the repository's [Security tab](https://github.com/bishrulhaq/capitano-ui/security/advisories/new) and choose **Report a vulnerability**. Only the maintainer sees the report.

It helps to include the version, the component and its props, and what an attacker could do with it.

## Versions

Capitano UI is in beta. Fixes go into the newest beta, so update to that first.

## What the library protects against

Props may hold text from a user, a URL or a database. The library is built so that such a value cannot run code or add styles:

- Text is always drawn as text, never as HTML.
- Colors, sizes and theme values are checked before they reach a style. Unsafe ones are dropped or refused.
- Picture addresses have to be `http`, `https`, a path on the same site, a `blob:` or a common picture format.
- In Vue and Svelte, content inside data has to be text, a component or a snippet. A plain object made to look like an element is not drawn.

Three things are yours to check, because they are meant to hold your own code: `style`, `class` or `className`, and the content you pass as children, slots or snippets.
