# Console reference images

Owner-supplied visual references for the shared Console standard. These are reference inputs, **not Poppy acceptances**. Keep the local HTML interaction reference at `docs/console-view-mock/index.html`; it contains no external service calls or credentials.

## What the standard preserves and changes

- Keep each lab's existing top menu, brand, navigation and controls. Do not copy another product's menu, user identity, branding or use-case wording.
- Beneath that menu, use the shared use-case title, short explanation, compact journey, request flow, preset prompts, chat, agent activity and token chain.
- Each use case supplies its own accurate API guide and plain-language actor/trace explanations through `ConsoleViews`'s `intro` data. Technical evidence remains unchanged.

## Owner-supplied files

| File | What it is | How to use it |
|---|---|---|
| `ai-gateway-suite-reference.png` | The supplied AI Gateway Suite screenshot: request-flow card above Preset prompts, chat, Agent activity and Token chain. | Layout and interaction reference only. Do not copy its gateways, users, menu or labels into Poppy, CIMD or another lab. |

The other two attachments from the owner message were encoded inline in the chat and were not exposed as files in this session. Do **not** relabel a Poppy screenshot or an unrelated local file as either missing reference. Their contract is explicit in the specification: the request-flow composition follows the accepted local HTML mock; each lab keeps its current top menu as shown in the third attachment.

## Finished Poppy images — capture only on the owner's instruction

The owner said: **“images of when we are done with Poppy (I will tell you when to capture new images).”**

Therefore no finished-Poppy image has been added. After the owner explicitly asks for a capture, save and inspect these images:

- `poppy-final-desktop-light.png`
- `poppy-final-desktop-dark.png`
- `poppy-final-phone-light.png`
- `poppy-final-phone-dark.png`

Capture only the owner's chosen, reviewed Mock run, without live-Real calls, secrets or personal data. Show the existing Poppy top menu and the complete use-case explanation. An ordinary verification screenshot kept in `$TMPDIR` is not an owner-sanctioned final image and must not be copied here automatically.

Contract: `../specs/2026-12-07-console-first-standard.md`.
