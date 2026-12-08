# Consumer agent placement and prompt drafts

**Status:** built; browser verification in progress  **Owner:** curtismu7

## Goal
Let a visitor move the consumer site agent and edit a picked prompt before sending, without changing the lab's run API or the original Poppy service.

## Acceptance criteria
1. In the consumer site and full-page views at desktop widths, Float and pop-out are visible; Float releases the panel, dragging moves it, and Put back restores the dock.
2. Picking a site prompt or greeting suggestion opens the panel, puts the exact prompt into the composer and focuses it; it does not call the lab's `onAsk` or add a turn.
3. Pressing Send submits the edited or picked text through the lab's existing `onAsk`, once.
4. Existing view switching, one-agent mounting, prompt filtering and busy-state behavior remain unchanged. Narrow screens retain the existing docked full-screen panel; navigation draft-fill, close/reopen and Send continue to work without horizontal overflow.

## Unhappy paths
- A busy agent still refuses prompt picks and sends.
- A header-button press does not begin a drag; Float/pop-out remain unavailable during Story or a take.
- Missing or stale drafts cannot be sent as an accidental run.

## Out of scope
Real mode, tenant work, new prompt content, Poppy lab-specific CSS, deployment, publication or merge.
