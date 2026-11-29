# th-bridge

Maps the `--th-*` tokens read by the diagram components onto the shared tokens in `shared/standalone-ui.css`.

Use it in a lab whose `web/src/tokens.css` (or `app.css`) still defines `--th-bg-page-dk`, `--th-bg-card-dk` and the other
`-lt` / `-dk` hex pairs. Delete those pairs and the `light-dark()` lines, copy `th-bridge.css` next to `standalone-ui.css`,
import it after the shared sheet, and keep the lab's non-colour tokens (`--radius-*`, `--font-size-*`, `--btn-radius`) where they are.

Vendored byte for byte, never edited in a lab. Pin: `shasum -a 256 th-bridge.css > th-bridge.css.sha256`.

Labs that already use this mapping (copy of the same block in their own `tokens.css`): observability-LAB, pingcli-LAB,
privilege-logging-LAB, privilege-owasp-lab-LAB, p1-third-party-exchange-LAB, pingone-events-LAB, intent-console-lab-LAB,
agent-identity-academy-LAB, agent-privilege-guide-lab-LAB, privilege-google-secrets-LAB. They can switch to the vendored file at their next touch.

Labs that still define their own palette (rule T4): a2a-lab-LAB, agent-preferences-lab, ai-demo-standalone-LAB,
delegation-lab-LAB, hitl-mfa-lab-LAB, mcp-gateway-lab-LAB, pf-agent-client-sync-lab, learning-hub-LAB.

Contrast: the status text tokens map to `--status-info`, `--status-warn`, `--status-ok` and `--danger-text`, which are
checked against `--surface` in dark and light by rule C1. A lab moving onto the bridge re-runs the checker and a dark and light screenshot.
