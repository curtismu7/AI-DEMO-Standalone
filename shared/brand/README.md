# brand: the family's fictional airline, in one file

`airlineBrand.js` holds the airline's name and the values built from it: **PingAir Airlines** (full name, for titles and the
first mention on a page), **PingAir** (short name, everywhere else), host `pingair`, emails `@pingair.example`, flight
numbers `PGA101`, loyalty programme **PingAir Miles**. Vertical id `airlines`. Spec: [docs/specs/2026-12-05-pingair-brand.md](../../docs/specs/2026-12-05-pingair-brand.md).

## Rules

- **A lab never types the airline name.** Server and web code read `AIRLINE.name` / `AIRLINE.shortName`; templated stories use
  the lab's `{{castBrand}}` token filled from `AIRLINE`; generated files (`content-pack.json`, `mockTable.json`, talk track)
  are regenerated from that. Prose docs (README, CLAUDE.md) may name it in text.
- **Copy unchanged.** Copy `airlineBrand.js`, `airlineBrand.test.mjs` and `brand.sha256` into `server/src/brand/` (and
  `web/src/brand/` if the web app needs the name), byte for byte; do not edit `brand.sha256`. Name the shared commit you
  copied from in the lab PR's description.
- **The copied test must run.** `airlineBrand.test.mjs` runs under `node --test` and Vitest alike, and fails if any of the
  three files was edited. Make sure the lab's test command collects it (Vitest's default include does; a server
  `node --test test/` needs `src/brand/*.test.mjs` added) and show it in the test output.
- **Drift.** `node scripts/fleet-drift.mjs` (brand is a default package) reports stale or edited copies of
  `airlineBrand.js`; the copied test covers the other two files.
- **Retired names.** `findRetiredNames(text)` returns the earlier names (`RETIRED_AIRLINE_NAMES`) found in a text,
  case-sensitively and as whole words, so lowercase repo and proxy-path names (`airguard-LAB`, `/airguard/`) do not count.
  A lab's retired-names test runs it over the rendered airline run.

## Use

```js
import { AIRLINE, airlineEmail, flightNumber, findRetiredNames } from './brand/airlineBrand.js';

const cast = { brand: AIRLINE.name, short: AIRLINE.shortName, host: AIRLINE.host, user: airlineEmail('emma.hartley') };
flightNumber(101); // 'PGA101'
findRetiredNames(renderedText); // [] when the run is clean
```

## Renaming the airline later

Edit `airlineBrand.js` (and its test), move the old names into `RETIRED_AIRLINE_NAMES`, re-pin `brand.sha256`, then re-copy
the three files into each lab and regenerate its generated files. No lab text edits.
