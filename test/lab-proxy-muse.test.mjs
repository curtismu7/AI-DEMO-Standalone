// muse (the Personal Agent) runs as the hand-started container muse-local on 5100; its compose file would publish 5101 under another name. It accepts the
// Host local.ping-devops.com and refuses muse.local.ping-devops.com (403), so every place the proxy names muse must use both. 2026-11-30: the link was a 502.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const conf = fs.readFileSync(new URL('../shared/lab-proxy/nginx.conf', import.meta.url), 'utf8');
const lines = conf.split('\n').filter((l) => !l.trim().startsWith('#'));

test('the cookie maps and the referer maps send muse to muse-local with a Host it accepts', () => {
  // 2026-12-06: the proxy routes /api by the Referer's lab segment first, cookie second — the
  // referer maps (lab_upstream_r / lab_host_r) mirror the cookie maps, so muse appears in each pair.
  const rows = lines.filter((l) => /^\s+muse\s+\S+;/.test(l)).map((l) => l.trim().split(/\s+/)[1]);
  assert.deepEqual(rows, ['muse-local:5100;', 'local.ping-devops.com:5100;', 'muse-local:5100;', 'local.ping-devops.com:5100;']);
});

test('both muse entry routes use the same upstream and Host, resolved at request time', () => {
  const routes = lines.filter((l) => /location = \/muse\/? \{/.test(l));
  assert.equal(routes.length, 2);
  for (const r of routes) { assert.match(r, /set \$up_muse "muse-local:5100"; proxy_pass http:\/\/\$up_muse\/; proxy_set_header Host local\.ping-devops\.com:5100;/); assert.match(r, /lab=muse;/); }
});

test('nothing in the proxy still names the container that does not exist or the Host muse refuses', () => {
  assert.doesNotMatch(lines.join('\n'), /muse-lab-muse-1|muse\.local\.ping-devops\.com/);
});
