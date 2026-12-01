import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { JSDOM } from '../agent-ui-mocks/web/node_modules/jsdom/lib/api.js';

const script = await readFile(fileURLToPath(new URL('../scripts/diagram-overlap.js', import.meta.url)), 'utf8');
const rect = (left = 0, top = 0, width = 100, height = 100) => ({ left, top, width, height, right: left + width, bottom: top + height });

function measure(markup) {
  const dom = new JSDOM(markup, { runScripts: 'outside-only' });
  const { document } = dom.window;
  for (const el of document.querySelectorAll('[data-testid]')) el.getBoundingClientRect = () => rect(0, 0, 100, 40);
  for (const el of document.querySelectorAll('.react-flow__node')) el.getBoundingClientRect = () => rect();
  for (const el of document.querySelectorAll('.react-flow')) el.getBoundingClientRect = () => rect(0, 0, 500, 500);
  return dom.window.eval(script);
}

test('badge overlap detection scopes node hits to the diagram that owns each label', () => {
  const ownNode = measure('<div class="react-flow"><div class="react-flow__node">First node</div><span data-testid="dk-label-one">First badge</span></div><div class="react-flow"><div class="react-flow__node">Other canvas node</div></div>');
  assert.equal(ownNode.nodeHits.length, 1);
  const otherNode = measure('<div class="react-flow"><span data-testid="dk-label-one">First badge</span></div><div class="react-flow"><div class="react-flow__node">Other canvas node</div></div>');
  assert.equal(otherNode.nodeHits.length, 0);
  assert.equal(otherNode.pass, true);
});
