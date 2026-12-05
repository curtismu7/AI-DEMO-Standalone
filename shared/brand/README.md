# brand: the family's fictional airline, in one file

`airlineBrand.js` holds the airline's name and the values built from it: **PingAir Airlines** (full name, for titles and the
first mention on a page), **PingAir** (short name, everywhere else), host `pingair`, emails `@pingair.example`, flight
numbers `PGA101`, loyalty programme **PingAir Miles**. Vertical id `airlines`. Spec: [docs/specs/2026-12-05-pingair-brand.md](../../docs/specs/2026-12-05-pingair-brand.md).

## Rules

- **A lab never types the airline name.** Server and web code read `AIRLINE.name` / `AIRLINE.shortName`; templated stories use
  the lab's `{{castBrand}}` token filled from `AIRLINE`; generated files (`content-pack.json`, `mockTable.json`, talk track)
  are regenerated from that. Prose docs (README, CLAUDE.md) may name it in text.
- **Copy unchanged.** Copy `airlineBrand.js`, `airlineBrand.test.mjs` and `brand.sha256` into `server/src/brand/` (and
  `web/src/brand/` if the web app needs the name), byte for byte. Put the parent commit you copied from on the sha256 file's
  first line. `node scripts/fleet-drift.mjs --package brand` reports stale or edited copies.
- **Retired names.** `RETIRED_AIRLINE_NAMES` is the list a lab's retired-names test sweeps its rendered airline run for.

## Use

```js
import { AIRLINE, airlineEmail, flightNumber } from './brand/airlineBrand.js';

const cast = { brand: AIRLINE.name, short: AIRLINE.shortName, host: AIRLINE.host, user: airlineEmail('emma.hartley') };
flightNumber(101); // 'PGA101'
```

## Renaming the airline later

Edit `airlineBrand.js` (and its test), move the old names into `RETIRED_AIRLINE_NAMES`, re-pin `brand.sha256`, then re-copy
the three files into each lab and regenerate its generated files. No lab text edits.
