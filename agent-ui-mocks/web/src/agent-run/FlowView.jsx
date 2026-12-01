import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Background, BackgroundVariant, Controls, MarkerType, ReactFlow, ReactFlowProvider, useNodesState } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { ArrowNoLabel, EdgeLabels, FitOpen, PassportActions } from '../diagram-kit/DiagramKit.jsx';
import { boxPassport, sidePoint } from '../diagram-kit/diagramKit.js';
import '../diagram-kit/diagram-kit.css';
import ArrowAnimation, { usePrefersReducedMotion } from '../diagram-kit/animation/ArrowAnimation.jsx';
import FlowControls from './FlowControls.jsx';
import { laneVar } from '../evidence/lanes.js';
import { Box } from './TopologyView.jsx';
import { flowGraph, flowSteps, toneOf } from './flowSteps.js';

const FIT = { padding: 0.12 };
const nodeTypes = { box: Box };
const edgeTypes = { arrow: ArrowNoLabel };

const sides = (a, b) => {
  const dx = b.x - a.x, dy = b.y - a.y;
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? ['r', 'l'] : ['l', 'r']) : (dy > 0 ? ['b', 't'] : ['t', 'b']);
};

const layout = (nodes, compact, positions) => Object.fromEntries(nodes.map((node, n) => [node.id, node.x != null && node.y != null
  ? { x: node.x, y: node.y }
  : { x: compact ? 0 : n * (positions?.length ? 1500 / Math.max(positions.length - 1, 1) : 215), y: compact ? n * 90 : Math.sin(n / Math.max(nodes.length - 1, 1) * Math.PI * 2) * 65 },
]));

function Canvas({ hops, shown, graph, selected, onSelect, runKey, replaySignal, controls }) {
  const [open, setOpen] = useState(null);
  const [compact, setCompact] = useState(true);
  const canvas = useRef(null);
  const g = useMemo(() => flowGraph(hops, graph), [hops, graph]);
  const steps = useMemo(() => flowSteps(hops, shown.length), [hops, shown.length]);
  const positions = useMemo(() => layout(g.nodes, compact, g.nodes), [g.nodes, compact]);
  useEffect(() => {
    const id = new URL(window.location.href).searchParams.get('box');
    if (id && g.nodes.some((node) => node.id === id)) setOpen(id);
  }, [g.nodes]);
  const step = steps.length - 1;
  const current = steps[step];
  // A self-hop has no drawable arrow but still participates in the reveal and selects its box.
  const lastDrawable = shown.filter((hop) => hop.from !== hop.to && hop.verdict !== 'skip').at(-1);
  const lastHop = shown.filter((hop) => hop.verdict !== 'skip').at(-1);
  const selectedHop = hops.find((hop) => hop.n === selected);
  const stateOf = (id) => {
    if (!steps.length) return 'idle';
    if (lastHop && lastHop.to === id) {
      const tone = toneOf(lastHop);
      if (tone === 'ok') return 'ok';
      if (tone === 'deny') return 'deny';
      if (tone === 'wait') return 'wait';
    }
    if (shown.length < hops.length && lastDrawable && (lastDrawable.from === id || lastDrawable.to === id)) return 'active';
    return 'idle';
  };
  const nodes = useMemo(() => g.nodes.map((node) => ({ id: node.id, type: 'box', className: 'flow-node', position: positions[node.id], draggable: true, zIndex: node.id === open ? 10 : undefined,
    data: { id: node.id, label: node.label, flow: true, lane: laneVar(node.id), on: !!selectedHop && (selectedHop.from === node.id || selectedHop.to === node.id), state: stateOf(node.id), toggle: () => setOpen((id) => id === node.id ? null : node.id), passport: node.id === open ? boxPassport(g, node.id) : null },
  })), [g, open, positions, selectedHop, lastHop, lastDrawable, steps.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const [flowNodes, setFlowNodes, onNodesChange] = useNodesState(nodes);
  const layoutKey = useMemo(() => `${compact}|${g.nodes.map(({ id, x, y }) => `${id}:${x ?? ''}:${y ?? ''}`).join('|')}`, [compact, g.nodes]);
  const previousLayout = useRef(layoutKey);
  const placed = flowNodes.length === nodes.length ? flowNodes : nodes;
  const edges = steps.map((hop, i) => {
    const point = (id) => placed.find((node) => node.id === id)?.position || positions[id];
    const [a, b] = sides(point(hop.from), point(hop.to));
    return { id: `h${hop.n}`, source: hop.from, target: hop.to, sourceHandle: `s-${a}`, targetHandle: `t-${b}`, type: 'arrow', a,
      animated: false, className: `flow-arrow flow-arrow--${i === step ? 'now' : 'seen'} flow-arrow--${i === step ? toneOf(hop) : 'info'}`, data: { hop },
      markerEnd: { type: MarkerType.ArrowClosed, color: i === step ? ({ ok: 'var(--status-ok)', deny: 'var(--status-deny)', wait: 'var(--status-warn)', info: 'var(--flow-info)' }[toneOf(hop)]) : 'var(--flow-beam-seen)' },
    };
  });
  useEffect(() => {
    const relayout = previousLayout.current !== layoutKey;
    previousLayout.current = layoutKey;
    setFlowNodes((current) => nodes.map((node) => {
      const previous = current.find(({ id }) => id === node.id);
      return previous ? { ...node, position: relayout ? node.position : previous.position, dragging: previous.dragging, ...(previous.measured ? { measured: previous.measured } : {}) } : node;
    }));
  }, [nodes, layoutKey, setFlowNodes]);
  const labels = steps.map((hop, i) => ({ id: `h${hop.n}`, text: `${hop.n}. ${hop.title || hop.label || hop.kind}`, source: hop.from, target: hop.to, sourceHandle: edges[i].sourceHandle, targetHandle: edges[i].targetHandle, active: selected === hop.n, dim: false }));
  const actions = useMemo(() => ({ open: setOpen, close: () => setOpen(null), link: (id) => { const url = new URL(window.location.href); url.searchParams.set('box', id); return url.toString(); } }), []);
  const pick = useCallback((item) => onSelect?.(Number(String(item.id).slice(1))), [onSelect]);
  useEffect(() => {
    const root = canvas.current;
    if (!root || typeof ResizeObserver !== 'function') return undefined;
    const observer = new ResizeObserver(([entry]) => setCompact(entry.contentRect.width < 600));
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  return <div ref={canvas} className={`tp-canvas flow-canvas${compact ? " flow-canvas--vertical" : ""}`} data-testid="flow-canvas">
    <PassportActions.Provider value={actions}>
      <ReactFlow nodes={flowNodes} onNodesChange={onNodesChange} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes} fitView fitViewOptions={FIT} nodesConnectable={false} nodesFocusable={false} minZoom={0.25}
        onNodeClick={(_, node) => setOpen((id) => id === node.id ? null : node.id)} onPaneClick={() => setOpen(null)} proOptions={{ hideAttribution: true }}>
        <Background variant={BackgroundVariant.Dots} gap={18} />
        <Controls showInteractive={false} fitViewOptions={FIT} />
        <EdgeLabels items={labels} pointFor={(box, handle) => sidePoint(box, String(handle).split('-')[1])} fallback={{ w: 150, h: 56 }} onSelect={pick} />
        <FitOpen open={open} closePadding={FIT.padding} fitKey={compact} maxZoom={compact ? 1.5 : 1} />
        <ArrowAnimation steps={steps} step={step} tone={toneOf(lastDrawable)} stepMs={controls?.speed} replaySignal={replaySignal} runKey={runKey} hidePacket={!!open}
          edgeSelector={(i) => `.react-flow__edge[data-id="h${steps[i]?.n}"] path.react-flow__edge-path`}
          boxSelector={(id) => `[data-testid="tp-node-${id}"]`} />
      </ReactFlow>
    </PassportActions.Provider>
  </div>;
}

export default function FlowView({ hops = [], shown, graph, selected, onSelect, runKey = 0, replaySignal = 0, flowControls = true, ...controls }) {
  const reduce = usePrefersReducedMotion();
  if (!hops.length) return <p className="ev-muted ev-starter__line" data-testid="flow-starter">The flow draws here, hop by hop, when the agent runs.</p>;
  return <>
    {flowControls && <FlowControls {...controls} held={controls.held ?? shown?.at(-1)?.verdict === 'held'} replay={reduce ? undefined : controls.replay} />}
    <ReactFlowProvider><Canvas hops={hops} shown={shown || hops} graph={graph} selected={selected} onSelect={onSelect} runKey={runKey} replaySignal={replaySignal} controls={controls} /></ReactFlowProvider>
  </>;
}
