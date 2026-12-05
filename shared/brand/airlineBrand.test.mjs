// Tests for the shared airline brand (node:test). Labs copy this file next to airlineBrand.js; the parent repo's
// CI runs it through test/brand.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AIRLINE, airlineEmail, flightNumber, RETIRED_AIRLINE_NAMES } from './airlineBrand.js';

test('the airline is PingAir Airlines, short name PingAir, vertical airlines', () => {
  assert.deepEqual({ ...AIRLINE }, {
    vertical: 'airlines', name: 'PingAir Airlines', shortName: 'PingAir', host: 'pingair',
    emailDomain: 'pingair.example', flightPrefix: 'PGA', loyaltyProgram: 'PingAir Miles',
  });
});

test('the brand cannot be changed at run time', () => {
  assert.ok(Object.isFrozen(AIRLINE) && Object.isFrozen(RETIRED_AIRLINE_NAMES));
  assert.throws(() => { 'use strict'; AIRLINE.name = 'Other'; });
});

test('emails use the .example domain and refuse bad local parts', () => {
  assert.equal(airlineEmail('emma.hartley'), 'emma.hartley@pingair.example');
  for (const bad of ['', 'a@b', 'x y', 'a'.repeat(65), null, 7]) assert.throws(() => airlineEmail(bad), TypeError);
});

test('flight numbers carry the prefix and refuse out-of-range numbers', () => {
  assert.equal(flightNumber(101), 'PGA101');
  for (const bad of [0, -1, 10000, 1.5, '101']) assert.throws(() => flightNumber(bad), TypeError);
});

test('no retired name is part of the current brand', () => {
  const current = Object.values(AIRLINE).join(' ').toLowerCase();
  for (const old of RETIRED_AIRLINE_NAMES) assert.ok(!current.includes(old.toLowerCase()), old);
  assert.ok(RETIRED_AIRLINE_NAMES.includes('AirGuard Airlines') && RETIRED_AIRLINE_NAMES.includes('SkyMiles'));
});
