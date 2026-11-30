# OBO token exchange — Mermaid sequence diagrams

Privilege AI Gateway on-behalf-of (RFC 8693) flows. Mermaid versions of the two
Ping Identity sequence diagrams. Step numbers come from `autonumber`.

## 1. OBO — subject token only

The user acting alone. The gateway exchanges the caller's verified token for one
scoped to the backend MCP server.

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant C as MCP Client / Agent
    participant G as Privilege AI Gateway
    participant I as IdP (PingFederate)
    participant M as MCP Server
    participant T as Target System

    rect rgb(247,248,250)
        Note over U,I: One-time: establish the user session
        U->>C: Request action
        C->>G: MCP request with no session
        G-->>C: 401 + WWW-Authenticate<br/>resource_metadata, authorization_uri
        C->>G: OAuth register + authorize (PKCE)
        G->>I: Authorization code flow (OIDC)
        U->>I: Authenticate
        I-->>G: Code redeemed for user access / id token
        G-->>C: Gateway session token (opaque)
    end

    Note over G: The session holds the user's verified IdP tokens.<br/>The opaque session token is never sent to a backend.

    C->>G: MCP tool call<br/>Authorization: Bearer {gateway session token}
    G->>G: Resolve session to subject candidates<br/>OIDC access token / id_token / workload assertion
    G->>I: RFC 8693 token exchange<br/>grant_type = token-exchange<br/>subject_token = verified user token<br/>subject_token_type = ...:access_token<br/>client auth = gateway OAuth client
    Note over G,I: actor_token and actor_token_type are<br/>BOTH absent (RFC 8693 section 2.1)
    I-->>G: access_token + issued_token_type + token_type
    G->>G: token_type decides forwardability<br/>N_A, or non-bearer with no redeem leg, is refused (502)
    G->>G: Cache per (caller, app),<br/>validity keyed on the subject-token hash
    G->>G: Policy authorization, in-process in the gateway<br/>user + app + tool, Deny returns 403 to the client
    G->>M: Invoke tool<br/>Authorization: Bearer {exchanged token}<br/>caller's session token stripped
    M->>M: Validate iss / aud / scope
    opt Target system needs its own credential
        M->>T: Authorized API call
        T-->>M: Response
    end
    M-->>G: Tool result
    G-->>C: Result
    C-->>U: Display result
```

## 2. OBO — subject token plus actor token

An agent acting on the user's behalf. The agent's SPIFFE JWT-SVID rides the same
exchange as the RFC 8693 `actor_token`.

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant C as MCP Client / Agent
    participant S as SPIRE (SPIFFE)
    participant G as Privilege AI Gateway
    participant I as IdP (PingFederate)
    participant M as MCP Server
    participant T as Target System

    rect rgb(247,248,250)
        Note over U,I: One-time: establish the user session (as in the subject-only flow)
        U->>C: Request action
        C->>G: OAuth authorize (PKCE) then code redemption
        G->>I: Authorization code flow (OIDC)
        U->>I: Authenticate
        I-->>G: User access / id token
        G-->>C: Gateway session token (opaque)
    end

    C->>S: Request a JWT-SVID, audience = PingFederate
    S-->>C: SPIFFE JWT-SVID<br/>sub = spiffe://trust-domain/agent (the acting party)
    C->>G: MCP tool call<br/>Authorization: Bearer {gateway session token}<br/>X-Actor-Token: Bearer {SPIFFE JWT-SVID}<br/>X-Actor-Token-Type: ...:jwt (required for an SVID)
    G->>G: Parse the declared actor<br/>malformed declaration returns 400, never a silent downgrade
    G->>G: Strip X-Actor-Token and X-Actor-Token-Type<br/>so they can never reach a backend
    G->>G: Resolve session to subject candidates
    G->>I: RFC 8693 token exchange<br/>subject_token = verified user token<br/>subject_token_type = ...:access_token<br/>actor_token = SPIFFE JWT-SVID<br/>actor_token_type = ...:jwt<br/>relayed as received - the gateway does not validate it
    Note over G,I: Both actor parameters travel together<br/>or neither is sent (RFC 8693 section 2.1)
    I->>I: Validate the user token, and the JWT-SVID against the<br/>SPIRE trust bundle (must be configured as trusted),<br/>then enforce delegation and scope restrictions
    I-->>G: Delegated JWT<br/>sub = user, act = spiffe://trust-domain/agent, aud = MCP, scope = tool
    G->>G: token_type decides forwardability
    G->>G: Cache per (caller, app), validity keyed on<br/>subject AND actor, so one actor's delegated token<br/>is never served to another actor of the same user
    G->>G: Policy authorization, in-process in the gateway<br/>user + agent + app + tool, permit with bounded permissions
    G->>M: Invoke tool<br/>Authorization: Bearer {delegated token}
    M->>M: Validate JWT - act names the agent that acted
    opt Target system needs its own credential
        M->>T: Authorized API call
        T-->>M: Response
    end
    M-->>G: Tool result
    G-->>C: Result
    C-->>U: Display result
```
