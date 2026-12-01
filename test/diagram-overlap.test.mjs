import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const script = await readFile(fileURLToPath(new URL('../scripts/diagram-overlap.js', import.meta.url)), 'utf8');
const rect = (left = 0, top = 0, width = 100, height = 100) => ({ left, top, width, height, right: left + width, bottom: top + height });

// Just the DOM surface the detector uses; deliberately not a second implementation of its geometry.
function fixture({ ownNode }) {
  const element = (text, bounds, parent) => ({
    textContent: text,
    parent,
    getBoundingClientRect: () => bounds,
    closest: (selector) => {
      for (let el = parent; el; el = el.parent) if (selector === '.react-flow' && el.canvas) return el;
      return null;
    },
    contains: (other) => {
      for (let el = other; el; el = el.parent) if (el === this) return true;
      return false;
    },
  });
  const first = { canvas: true, getBoundingClientRect: () => rect(0, 0, 500, 500) };
  const second = { canvas: true, getBoundingClientRect: () => rect(0, 0, 500, 500) };
  const badge = element('First badge', rect(0, 0, 100, 40), first);
  const nodes = ownNode ? [element('First node', rect(), first)] : [];
  nodes.push(element('Other canvas node', rect(), second));
  globalThis.document = { querySelectorAll: (selector) => selector.includes('data-testid') ? [badge] : selector === '.react-flow__node' ? nodes : selector === '.react-flow' ? [first, second] : [] };
}

function measure(options) {
  const old = globalThis.document;
  let result;
  try {
    fixture(options);
    result = new Function(`return (${script})`)();
  } finally {
    if (old === undefined) delete globalThis.document;
    else globalThis.document = old;
  }
  assert.equal(globalThis.document, old);
  return result;
}

test('badge overlap detection scopes node hits to the diagram that owns each label', () => {
  assert.equal(measure({ ownNode: true }).nodeHits.length, 1);
  const otherNode = measure({ ownNode: false });
  assert.equal(otherNode.nodeHits.length, 0);
  assert.equal(otherNode.pass, true);
});
