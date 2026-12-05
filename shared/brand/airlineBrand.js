// The family's fictional airline: the one place its name lives. Labs copy this file unchanged into
// server/src/brand/ and/or web/src/brand/ (pinned by brand.sha256) and read every brand string from it.
// A rename is an edit here, a re-pin and a re-copy; never a text edit in a lab.
// Spec: docs/specs/2026-12-05-pingair-brand.md. No dependencies; ES module for Node and Vite alike.

/** The airline. `name` is the full name (titles, first mention); `shortName` is for everyday use;
 *  `loyaltyProgram` names the miles account ("PingAir Miles account"). */
export const AIRLINE = Object.freeze({
  vertical: 'airlines',
  name: 'PingAir Airlines',
  shortName: 'PingAir',
  host: 'pingair',
  emailDomain: 'pingair.example',
  flightPrefix: 'PGA',
  loyaltyProgram: 'PingAir Miles',
});

/** A fictional email address at the airline: airlineEmail('emma.hartley') -> 'emma.hartley@pingair.example'. */
export function airlineEmail(localPart) {
  if (typeof localPart !== 'string' || !/^[a-z0-9._-]{1,64}$/i.test(localPart)) {
    throw new TypeError(`airlineEmail: bad local part ${JSON.stringify(localPart)}`);
  }
  return `${localPart}@${AIRLINE.emailDomain}`;
}

/** A flight number: flightNumber(101) -> 'PGA101'. */
export function flightNumber(n) {
  if (!Number.isInteger(n) || n < 1 || n > 9999) throw new TypeError(`flightNumber: bad number ${JSON.stringify(n)}`);
  return `${AIRLINE.flightPrefix}${n}`;
}

/**
 * Earlier airline names. A lab's retired-names test checks that none appears in its rendered airline run.
 * Repo, folder, container and proxy-path names (airguard-LAB, /airguard/, aeroguard-agent-governance) are not brand
 * text and stay out of that test's scope.
 */
export const RETIRED_AIRLINE_NAMES = Object.freeze([
  'AirGuard Airlines', 'AirGuard', 'airguard.example', 'AeroGuard Air', 'Larkspur Air', 'larkspur-air',
  'Meridian Air', 'Meridian Journeys', 'Skyline Air', 'Northwind Air', 'Contoso Air', 'Aurelia Airways', 'Mock Air',
  'SkyMiles',
]);
