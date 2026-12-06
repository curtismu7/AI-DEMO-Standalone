// Explicit PMA paths must work even when the request has no PMA cookie or Referer.
// Native /api paths still use ambient proxy routing and direct Docker keeps its native paths.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const conf = fs.readFileSync(new URL('../shared/lab-proxy/nginx.conf', import.meta.url), 'utf8');
const lines = conf.split('\n').filter((l) => !l.trim().startsWith('#'));

test('the explicit PMA prefix serves PMA API paths rather than falling through to Shelf HTML', () => {
  const routes = lines.filter((l) => /location \/privilege-model-armor-lab\/\s*\{/.test(l));
  assert.equal(routes.length, 1);
  assert.match(routes[0], /set \$up_privilege_model_armor_lab "privilege-model-armor-lab-privilege-model-armor-lab-1:7846";/);
  assert.match(routes[0], /rewrite \^\/privilege-model-armor-lab\(\/\.\*\)\$ \$1 break; proxy_pass http:\/\/\$up_privilege_model_armor_lab;/);
  assert.match(routes[0], /proxy_set_header Host privilege-model-armor-lab\.local\.ping-devops\.com:7846;/);
  assert.match(routes[0], /proxy_set_header X-Forwarded-Proto \$scheme;/);
});

test('the native PMA landing entry and other labs retain their existing routes', () => {
  assert.equal(lines.filter((l) => /location = \/privilege-model-armor-lab\/\s*\{/.test(l)).length, 1);
  assert.equal(lines.filter((l) => /location \/verify-transactions\/\s*\{/.test(l)).length, 1);
});
