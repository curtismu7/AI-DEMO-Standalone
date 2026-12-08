# Shelf link checker: recognise ShellBar

**Status:** implemented, 2026-12-07. **Owner:** curtismu7. **Tier:** 2.

## What and for whom

Make `scripts/check-shelf-link.mjs` check labs that render the shared `ShellBar`, not only a direct `TopMenu`. This keeps the shared Shelf link mandatory for final-UI conversions, including `privilege-a2a-anthropic-demo-LAB`, without lab-only compatibility markup.

## Acceptance criteria

- A lab whose own `web/src` code renders `<ShellBar shelfUrl={…}>` with `/api/shelf` and `SHELF_URL` is `OK`.
- A ShellBar lab missing any of link, route or compose is `MISSING`, not `SKIP`.
- Existing TopMenu behavior is unchanged.
- Comments, tests, nested object keys and vendored `top-menu/` source still do not count.
- New tests fail before the checker change and pass after it.

## Unhappy paths

- Labs with neither component remain skipped.
- A ShellBar without a shelf prop must not become a false pass merely because the vendored component supports Shelf.
- Attribute parsing must not count `shelfUrl` nested in another prop.

## Out of scope

No lab UI or vendored file changes; no shelf entries, deployment, submodule pin or merge.
