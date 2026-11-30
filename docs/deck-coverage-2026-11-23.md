# Deck coverage: 2026-11-23 Agentic Privilege release vs the demos

Written for: the owner and SEs deciding what to demo. Survey date 2026-11-30, by keyword search and README reads of `standalone/*` and AI-DEMO2 (`privilege/`, `docs/`, `demo_api_server/`). Nothing was run to build this table. Almost every standalone lab is mock by default and labels its product claims "UNVERIFIED on our tenant". Older labs cite the 2026-11-02 deck; the 11-23 additions are noted.

| Deck feature | Standalone labs | AI-DEMO2 | Status |
|---|---|---|---|
| Agent Registry, keys, custodians | agent-registry-demo-LAB (Mock+Real), ap-registry-lab | feature 1 | Covered |
| MCP Gateway: auth, per-tool policy, entitlement-aware discovery, CIMD, backend credential modes | mcp-surface-LAB, cimd-LAB, aggregate-entitlement-LAB, mcp-gateway-lab-LAB, gateway-claims-LAB | features 11, 12, 15, 16 | Covered |
| MCP Aggregate, OpenAPI to MCP, MCP Catalog | mcp-surface-LAB (mock) | aggregate apps real; OpenAPI k8s doc | Covered (mock for OpenAPI, Catalog) |
| User Vault, 5 secret stores | secrets-vault-LAB (mock) | Secrets Hub (20); privilege-google-secrets-LAB (real GCP) | Covered (only GCP real) |
| OBO and ID-JAG | obo-lab-LAB, id-jag-standalone-LAB, idjag-runner-LAB, pf-privilege-obo-LAB | feature 23 | Covered |
| LLM Gateway: virtual keys, spend, models | privilege-gateway-client-LAB, agent-kill-switch-LAB | features 3, 5, 6 | Covered |
| 11-23 resilience: fallback, semantic cache, rate limits, Model Armor, assume-role credentials | privilege-model-fallback-LAB (mock providers), privilege-semantic-cache-LAB, privilege-rate-limit-LAB, privilege-model-armor-LAB, privilege-bedrock-assume-role-LAB (Mock+Real) | docs | Covered |
| Gemini Live (WebSocket) | privilege-model-armor-LAB (PR #10, open, not merged) | none | Built, awaiting merge |
| Vertex attached service account | privilege-bedrock-assume-role-LAB (Vertex tab, three scenarios, editable IAM bindings); privilege-model-armor-LAB Vertex page (PR #10) | none | Covered (survey missed the existing Vertex tab) |
| A2A, two agents four hops | a2a-lab-LAB, privilege-a2a-anthropic-demo-LAB, meridian-a2a-hop-LAB, hostile-a2a-LAB | features 13, 14 | Covered |
| Non-human identity, workload tokens | federated-identity-LAB, ap-fed-identity-lab, spiffe-issuer-LAB, workload-identity-LAB | workload-identity doc | Covered |
| Self-Hosted Agents, node sensor | federated-identity-LAB, ap-self-hosted-lab (mock) | feature 21 + Docker and K8s sensor runbooks (real) | Covered |
| AI Platform Agents (13 sources, remediation, private network, AgentCore, Databricks/Vertex depth) | agent-governance-LAB, ap-platform-agents-lab, agentcore-pingone-demo-LAB | features 27, 28 | Covered (mock) |
| Cross-platform agent graph | none (inventory only) | none | **Gap** (WP3b) |
| Coding Agents | coding-agents-LAB (mock) | feature 24 | Covered; push-trailer provenance barely shown |
| AIGuard (47 / 411 / 364 / 23, streaming, indirect injection) | ai-guard-sidecar-LAB, ai-guard-demo-LAB, data-protection-LAB | features 2, 7 | Covered |
| Intent, Purpose, Behaviour | intent-purpose-behaviour-LAB, intent-console-lab-LAB | feature 22 | Covered |
| AI Policies, Cedar, HITL, PingID approvals | ai-policies-LAB, hitl-mfa-lab-LAB, ciba-hitl-lab, cedar-in-privilege-LAB | feature 8 | Covered |
| Slack approvals | ai-policies-LAB (simulated outbox only) | none | Blocked: needs a Slack tenant; stays simulated |
| Agent Insights, prompt logging, SIEM | observability-LAB, privilege-logging-LAB (real only), agent-audit-trail-LAB | features 10, 26 | Partial: Elastic and OpenSearch only; Splunk, Datadog, Sentinel and the setup health check not built (owner: skip logging for now) |
| SaaS Access | saas-access-LAB (mock), salesforce-privilege-LAB (real) | feature 29 | Covered (only Salesforce real) |
| Agent Governance | agent-governance-LAB | none | Covered |
| OWASP Agentic Top 10 | privilege-owasp-lab-LAB (real only), attack-gallery-LAB | feature 9 | Covered; memory-write and fingerprint-pinning rows not checked |
| **Personal Agents: discovery and enforcement** (Endpoint Controller, browser plugin, six sensors, off/audit/enforce, Jamf/Intune onboarding, artifact scanning) | mcp-discovery-LAB only (MCP servers) | Privilege Agent (19), personal-agent design doc | **Gap** (WP2) |
| Shared-demo architecture and enablement | privilege-k8-kits-LAB | SE1 docs, NEW-DEMO-ENVIRONMENT.md, `privilege-env-rebuild` skill | Covered; deck layout not yet in the SE1 docs (WP4); enabling Privilege in a brand-new environment undocumented |
| Q4 2026 targets (seven) | none | none | Mock preview (WP6), "Target, not shipped" |
| Competitive landscape, objection handling | n/a | n/a | Pitch material, not a demo feature |

Specific numbers in the deck (6 sensors, 184 signatures, 13 sources, 46 findings) were not compared with each lab's claims.
