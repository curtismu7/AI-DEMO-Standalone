// liveIndex.js: a read-only view of the latest hop on screen. runHops() is optional; this helper never sends a run, changes hops or asks the page to scroll.
// The host may expose actual demo-hop/1 records, or proof-shaped records ({ id, ran, decision, origin }); an unknown kind simply says "Executing".

export function readRunHops(host) {
  if (!host || typeof host.runHops !== 'function') return null;
  try {
    const hops = host.runHops();
    if (!Array.isArray(hops) || !hops.length || !hops.every((h) => h && typeof h === 'object' && !Array.isArray(h))) return null;
    return hops;
  } catch { return null; }
}

export function liveIndex(engine, host) {
  const current = engine && engine.current && typeof engine.current === 'object' ? engine.current : null;
  const supplied = current && Array.isArray(current.hops) && current.hops.length && current.hops.every((h) => h && typeof h === 'object' && !Array.isArray(h)) ? current.hops : null;
  const hops = supplied || readRunHops(host || engine);
  if (!hops?.length) return { hop: null, index: -1, hops: [] };
  const index = supplied && Number.isInteger(current?.index) ? Math.max(0, Math.min(hops.length - 1, current.index)) : hops.length - 1;
  return Object.freeze({ hop: Object.freeze({ ...hops[index] }), index, hops: Object.freeze(hops.map((h) => Object.freeze({ ...h }))) });
}
