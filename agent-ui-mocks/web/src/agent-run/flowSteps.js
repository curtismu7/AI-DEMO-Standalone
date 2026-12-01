import { actorOf, actorsIn } from '../evidence/lanes.js';

// The animation layer indexes these drawable steps; the original n is the shared selection ID.
// Unknown actors are added, never renamed or discarded.
export function flowSteps(hops = [], shown = hops.length) {
  return hops.slice(0, shown).filter((hop) => hop.from !== hop.to && hop.verdict !== 'skip');
}

export function flowCast(hops = [], graph) {
  const known = actorsIn(hops);
  for (const node of graph?.nodes || []) if (node.id && !known.includes(node.id)) known.push(node.id);
  return known;
}

export function toneOf(hop) {
  if (!hop) return '';
  if (hop.verdict === 'ok') return 'ok';
  if (hop.verdict === 'deny' || hop.verdict === 'error') return 'deny';
  if (hop.verdict === 'held' || hop.verdict === 'obligation') return 'wait';
  return 'info';
}

export function flowGraph(hops = [], graph, shown = hops.length) {
  const cast = flowCast(hops, graph);
  const supplied = new Map((graph?.nodes || []).map((node) => [node.id, node]));
  return {
    nodes: cast.map((id) => ({ ...(supplied.get(id) || actorOf(id)), id, label: supplied.get(id)?.label || actorOf(id).label, group: supplied.get(id)?.group || actorOf(id).lane })),
    edges: flowSteps(hops, shown).map((hop) => ({ id: `h${hop.n}`, source: hop.from, target: hop.to, label: `${hop.n}. ${hop.title || hop.label || hop.kind}`, hop })),
  };
}
