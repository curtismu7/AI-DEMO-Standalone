import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { flowSteps, flowCast, flowGraph, toneOf } from '../shared/agent-run/flowSteps.js';
import { restoreArrow } from '../shared/diagram-kit/animation/arrowPlayer.js';

test('revealed hops are drawable in order: no self hops or skipped evidence', () => {
  const hops = [{ n: 1, from: 'a', to: 'b' }, { n: 2, from: 'a', to: 'a' }, { n: 3, from: 'b', to: 'c', verdict: 'skip' }, { n: 4, from: 'b', to: 'd' }];
  assert.deepEqual(flowSteps(hops, 3).map((h) => h.n), [1]);
  assert.deepEqual(flowSteps(hops).map((h) => h.n), [1, 4]);
});
test('unknown actors remain nodes and hop ref mapping is stable', () => {
  const hops = [{ n: 7, from: 'u', to: 'unregistered', kind: 'consent', verdict: 'held' }];
  const graph = flowGraph(hops, { nodes: [{ id: 'u', label: 'User', group: 'user' }] });
  assert.deepEqual(graph.nodes.map((n) => n.id), ['u', 'unregistered']);
  assert.equal(graph.nodes[1].label, 'unregistered');
  assert.equal(graph.edges[0].id, 'h7');
  assert.equal(graph.edges[0].hop, hops[0]);
  assert.deepEqual(flowCast(hops), ['u', 'unregistered']);
});
test('outcome words map to tones and earlier arrows stay neutral', () => {
  assert.equal(toneOf({ verdict: 'ok' }), 'ok');
  assert.equal(toneOf({ verdict: 'error' }), 'deny');
  assert.equal(toneOf({ verdict: 'held' }), 'wait');
  assert.equal(toneOf({ verdict: 'unknown' }), 'info');
  assert.equal(toneOf(), '');
});
test('restoring an interrupted arrow removes exactly the player styles', () => {
  for (const key of ['animation', 'strokeDasharray', 'strokeDashoffset', 'stroke', 'markerEnd']) {
    const styles = { animation: '', strokeDasharray: '', strokeDashoffset: '', stroke: '', markerEnd: '', [key]: 'temporary' };
    restoreArrow({ style: styles });
    assert.deepEqual(styles, { animation: '', strokeDasharray: '', strokeDashoffset: '', stroke: '', markerEnd: '' });
  }
});
test('the animation selector is keyed by actual hop ID', () => {
  const source = fs.readFileSync(new URL('../shared/agent-run/FlowView.jsx', import.meta.url), 'utf8');
  assert.match(source, /data-id="h\$\{steps\[i\]\?\.n\}/);
});
