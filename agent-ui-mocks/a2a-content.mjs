// Replaceable A2A content for the migration-reference artifact.
// Everything here is invented local Mock content: no tenant vocabulary, network,
// credential, token issuer, or live authorization decision belongs in this file.
// The incumbent production targets are ConsoleViews + the lab's run/graph adapters.

export const businesses = {
  airlines:{ brand:'Ping Air', specialist:'itinerary-specialist', unknown:'unknown-concierge', scope:'a2a:get_itinerary_summary', task:'itinerary', tool:'itinerary.get_summary', greeting:'Welcome to Ping Air Agent, how can I help?' },
  retail:{ brand:'Northstar Retail', specialist:'order-specialist', unknown:'unknown-concierge', scope:'a2a:get_order_summary', task:'order', tool:'order.get_summary', greeting:'Welcome to Northstar Retail Agent, how can I help?' },
  health:{ brand:'CareBridge Health', specialist:'appointment-specialist', unknown:'unknown-concierge', scope:'a2a:get_appointment_summary', task:'appointment', tool:'appointment.get_summary', greeting:'Welcome to CareBridge Health Agent, how can I help?' },
  finance:{ brand:'Harbor Finance', specialist:'portfolio-specialist', unknown:'unknown-concierge', scope:'a2a:get_portfolio_summary', task:'portfolio', tool:'portfolio.get_summary', greeting:'Welcome to Harbor Finance Agent, how can I help?' }
};

// A single, concrete Ping Air traveler story anchors every example. The prefixes
// retain the local runner's existing scenario discrimination; all flight data is invented.
export const scenarios = [
  { text:'MSG: Ping Air traveler: summarize flight PA 218 from San Francisco to New York through a registered itinerary specialist', note:'The traveler wants an itinerary summary without changing the booking. Two scoped exchanges preserve the traveler and nested agent identities before the read-only itinerary lookup. Expect PERMIT.', denial:false, category:'Delegation' },
  { text:'MSG: Ping Air traveler: request flight PA 218 with NOT A HANDOFF: a plain act={agent} token', note:'The traveler’s itinerary request reaches Ping Air with only a flat agent claim. Registration alone cannot prove nested delegation, so no itinerary is released and the booking is unchanged. Expect DENY.', denial:true, category:'Delegation' },
  { text:'Ping Air · SCOPE: request the PA 218 itinerary when the handoff did not grant itinerary-read scope', note:'The traveler’s delegated request names the registered itinerary specialist but lacks permission to read the itinerary. Ping Air releases no itinerary and changes no booking. Expect DENY.', denial:true, category:'Authorization' },
  { text:'MSG: Ping Air traveler: request flight PA 218 through UC2.6: an unregistered concierge', note:'The traveler is connected to an unknown concierge rather than the Ping Air itinerary specialist. The registry stops the request before any itinerary lookup or booking change. Expect PERMIT_THEN_DENY.', denial:true, category:'Authorization' },
  { text:'Ping Air traveler: show the itinerary specialist Agent Card and nested actor chain before returning PA 218', note:'The traveler can see who will read the itinerary, which agent acts for whom, and which narrow scope applies. The permitted result is the same read-only PA 218 itinerary; no booking changes. Expect PERMIT.', denial:false, category:'Protocol' }
];
