// Relative branding assets under the lab's URL must reach the lab, not the Shelf's HTML fallback.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const conf = fs.readFileSync(new URL('../shared/lab-proxy/nginx.conf', import.meta.url), 'utf8');
const lines = conf.split('\n').filter((line) => !line.trim().startsWith('#'));

test('the MCP Elicitation prefix routes relative branding assets to the lab', () => {
  const routes = lines.filter((line) => /location \/mcp-elicitation-lab\/\s*\{/.test(line));
  assert.equal(routes.length, 1);
  assert.match(routes[0], /set \$up_mcp_elicitation_lab "mcp-elicitation-lab-mcp-elicitation-lab-1:6800";/);
  assert.match(routes[0], /rewrite \^\/mcp-elicitation-lab\(\/\.\*\)\$ \$1 break; proxy_pass http:\/\/\$up_mcp_elicitation_lab;/);
  assert.match(routes[0], /proxy_set_header Host mcp-elicitation-lab\.local\.ping-devops\.com:6800;/);
  assert.match(routes[0], /proxy_set_header X-Forwarded-Proto \$scheme;/);
});

test('the native MCP Elicitation landing entries retain their existing routes', () => {
  assert.equal(lines.filter((line) => /location = \/mcp-elicitation-lab\s*\{/.test(line)).length, 1);
  assert.equal(lines.filter((line) => /location = \/mcp-elicitation-lab\/\s*\{/.test(line)).length, 1);
});
