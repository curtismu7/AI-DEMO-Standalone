import { visible } from "./safeText";

const SECRET = /authorization|proxy-authorization|cookie|set-cookie|api[-_]?key|client[-_]?secret|password|secret|private[-_]?key/i;
const REQUEST_LINE = /^\s*(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\s+(\S+)(?:\s+HTTP\/\d(?:\.\d)?)?\s*$/i;
const RESPONSE_STATUS = /^\s*HTTP\/\d(?:\.\d)?\s+(\d{3})(?:\s+([^\r\n]+))?/i;

export const secretHeader = (name) => SECRET.test(String(name));
export const headerText = (headers) => Object.entries(headers || {}).map(([name, value]) => `${visible(name)}: ${secretHeader(name) ? "<hidden>" : visible(Array.isArray(value) ? value.join(", ") : value ?? "")}`).join(" · ");

// Detail JSON follows the same secret rule as the line, without changing a Mock run's deliberately visible token values.
export function recordedDetail(value) {
  if (!value || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map(recordedDetail);
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, secretHeader(key) ? "<hidden>" : recordedDetail(item)]));
}

function requestOf(hop = {}) {
  const request = hop.request;
  if (typeof request === "string") {
    if (!request.trim()) return null;
    const first = request.split(/\r?\n/, 1)[0];
    const match = first.match(REQUEST_LINE);
    return { method: match?.[1].toUpperCase(), url: match?.[2], text: visible(request) };
  }
  if (!request || typeof request !== "object" || !Object.keys(request).length) return null;
  return {
    method: typeof request.method === "string" ? request.method.toUpperCase() : undefined,
    url: typeof request.url === "string" ? request.url : undefined,
    headers: headerText(request.headers),
    body: request.body,
    text: !request.method && !request.url ? visible(request.text || "No recorded request line") : undefined,
  };
}

function responseOf(hop = {}) {
  const response = hop.response;
  if (typeof response === "string") {
    const match = response.match(RESPONSE_STATUS);
    return { status: match ? Number(match[1]) : undefined, statusText: match?.[2] };
  }
  if (!response || typeof response !== "object") return {};
  return { status: Number.isFinite(Number(response.status)) ? Number(response.status) : undefined };
}

// The only implicit pairing is an unambiguous reverse hop between the same two actors. A narrative, a route,
// an adjacent call or an actor's participation never establishes causality. The lab can always supply answers: n.
export function callOf(hop, hops = []) {
  const own = requestOf(hop);
  if (own) return { request: own, response: responseOf(hop), hop, kind: "recorded" };
  if (hop?.answers != null) {
    const source = hops.find((candidate) => candidate.n === hop.answers && candidate.from === hop.to && candidate.to === hop.from && requestOf(candidate));
    if (source) return { request: requestOf(source), response: responseOf(hop), originalResponse: responseOf(source), hop: source, answer: true, kind: "answer" };
    return { kind: "none" };
  }
  if (!hop || hop.from === hop.to) return { kind: "none" };
  // Later hops are never answers to earlier ones, and explicitly answered calls are not candidates again.
  const index = hops.indexOf(hop);
  const before = hops.filter((candidate) => candidate !== hop && candidate.from === hop.to && candidate.to === hop.from && requestOf(candidate) && (Number.isFinite(hop.n) && Number.isFinite(candidate.n) ? candidate.n < hop.n : hops.indexOf(candidate) < index));
  const answered = new Set(hops.map((candidate) => candidate.answers).filter((n) => n != null));
  const unique = before.filter((candidate) => !answered.has(candidate.n));
  if (before.length !== 1) return { kind: "none" };
  return { request: requestOf(unique[0]), response: responseOf(hop), originalResponse: responseOf(unique[0]), hop: unique[0], answer: true, inferred: true, kind: "answer" };
}

export const callText = (call, { compact = false } = {}) => {
  if (!call?.request) return "No recorded request";
  const { request } = call;
  let endpoint = request.url || "";
  if (compact && endpoint) {
    try { endpoint = new URL(endpoint).pathname + new URL(endpoint).search; } catch { endpoint = endpoint.split(" ")[0]; }
  }
  if (!call.request.method && !call.request.url) return visible(request.text || "No recorded request line");
  return visible([request.method, endpoint].filter(Boolean).join(" ") || "No recorded request line");
};

export const statusOf = (call) => call?.response?.status == null ? null : `${call.response.status}${call.response.statusText ? ` ${visible(call.response.statusText)}` : ""}`;
