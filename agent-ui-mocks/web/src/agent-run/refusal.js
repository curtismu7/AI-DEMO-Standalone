// A kind is routing metadata, not proof of who refused. Self-hops name their actor;
// cross-actor self-checks name the checked resource. A local gateway refusal can
// override that with refusalActor. Ordinary cross-actor denials name the receiver.
export const refusalActorOf = (hop) => {
  if (!hop) return undefined;
  if (hop.refusalActor) return hop.refusalActor;
  if (hop.from === hop.to) return hop.from;
  if (hop.kind === "self-check") return hop.to;
  return hop.to;
};
