import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { flowSteps, planSteps } from '../shared/agent-run/flowSteps.js';
import { layoutFlow, LANES } from '../shared/agent-run/flowLayout.js';
import { edgeId, drawArrow } from '../shared/agent-run/drawArrow.js';

test('flowSteps skips nothing, preserves unknown actors and never loses a hop', () => {
  const hops = [
    { id: 'a', actor: 'u', target: 's', kind: 'sign-in', verdict: 'PERMIT', ref: 'R1' },
    { id: 'b', actor: 'a', target: 'a', kind: 'consent', verdict: 'PENDING', hold: true },
    { id: 'c', actor: 'new', target: 's', kind: 'exchange', verdict: 'DENY' },
  ];
  const out = flowSteps(hops, [{ id: 's', label: 'Server', group: 'system' }]);
  assert.equal(out.steps.length, 3);
  assert.ok(out.nodes.some((n) => n.id === 'u'));
  assert.ok(out.nodes.some((n) => n.id === 'a'));
  assert.ok(out.nodes.some((n) => n.id === 'new'));
  assert.equal(out.steps[1].self, true);
  assert.equal(out.steps[0].verdict, 'PERMIT');
  assert.equal(out.steps[1].hold, true);
  assert.equal(out.nodes.find((n) => n.id === 's').label, 'Server');
  assert.ok(out.nodes.every((n) => n.ref));
});

test('draw plans describe connected lanes as rails and self hops as arcs', () => {
  const linear = flowSteps([{ actor: 'u', target: 'a', kind: 'sign-in' }]).steps[0];
  assert.equal(planSteps(linear).rail, true);
  assert.equal(planSteps(flowSteps([{ actor: 'u', target: 'u', kind: 'consent' }]).steps[0]).arc, true);
  assert.equal(planSteps(null).rail, false);
});

test('all lane ranks remain inside fit view, including paddings and unknown actor', () => {
  const hops = Array.from({ length: 10 }, (_, i) => ({ actor: `new-${i}`, target: `new-${i + 1}`, kind: 'sign-in' }));
  const { nodes, edges } = layoutFlow(flowSteps(hops));
  assert.equal(nodes.length, 11);
  assert.ok(nodes.every((n) => n.position.x >= 0 && n.position.x < 620));
  assert.ok(edges.length >= 10);
  assert.equal(LANES[1], 'u');
});

test('edge ids use the shared encoding and v-positive rounding rule', () => {
  assert.equal(edgeId('hop:1', 2), 'hop:1|2');
  const paths = [
    { id: edgeId('first', 0), d: 'M0 0', len: 10, rev: false },
    { id: edgeId('self:0', 0), d: 'M0 0', len: 20, rev: true },
  ];
  assert.equal(paths[1].id, 'self:0|0');
  assert.equal(paths[0].len, 10);
});

test('drawArrow cancels on a missing path without throwing', () => {
  let cancelled = false;
  const ctrl = drawArrow(null, () => ({ setAttribute() { throw new Error('must not be reached'); } }), () => {}, () => { cancelled = true; }, () => {}, { id: 'missing', len: 1 });
  ctrl.cancel();
  assert.equal(cancelled, true);
});
