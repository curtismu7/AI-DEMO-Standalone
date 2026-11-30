// WCAG 2.x contrast for the one-palette tokens (PR #741 sheet + th-bridge) and hitl-mfa-lab-LAB's current tokens.css.
const hex = (h) => { h = h.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
const toHex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const L = (h) => { const [r, g, b] = hex(h); return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); };
const cr = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const mix = (a, pct, b) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => v * pct / 100 + B[i] * (1 - pct / 100))); };

const T = {
  light: { bg: '#fcfcfc', surface: '#ffffff', 'surface-2': '#eff0f1', text: '#051727', 'text-body': '#263746', muted: '#556070', border: '#556070',
    accent: '#d20e0f', 'accent-deep': '#aa0005', 'on-accent': '#ffffff', 'accent-soft': '#fde8e8', focus: '#12538d', 'danger-text': '#aa0005',
    'accent-inactive': '#636b74', 'status-ok': '#1d7a43', 'status-warn': '#8a5a00', 'status-info': '#12538d', 'box-dark': '#051727', 'on-box': '#fcfcfc',
    'control-bg': '#ffffff', 'primary-edge': null, 'dg-green': '#1d7a43' },
  dark: { bg: '#0b2238', surface: '#1b3450', 'surface-2': '#142c45', text: '#fcfcfc', 'text-body': '#e0e2e4', muted: '#a3b0b6', border: '#a3b0b6',
    accent: '#d20e0f', 'accent-deep': '#aa0005', 'on-accent': '#ffffff', 'accent-soft': '#3a1213', focus: '#fcfcfc', 'danger-text': '#fca5a5',
    'accent-inactive': '#6e7681', 'status-ok': '#7fd1a0', 'status-warn': '#f0b34c', 'status-info': '#8fbcff', 'box-dark': '#051727', 'on-box': '#fcfcfc',
    'control-bg': '#3b4149', 'primary-edge': '#a3b0b6', 'dg-green': '#4cc26b' },
};
// th-bridge derived (color-mix in srgb, X% over --surface)
for (const t of Object.values(T)) {
  t['ok-bg'] = mix(t['status-ok'], 14, t.surface);
  t['warn-bg'] = mix(t['status-warn'], 14, t.surface);
  t['info-bg'] = mix(t['status-info'], 12, t.surface);
  t['deny-bg'] = mix(t.accent, 12, t.surface);
  t['th-border'] = mix(t.border, 40, t.surface);
}

const pairs = [
  // [label, fg, bg, min]
  ['body text', 'text-body', 'bg', 4.5], ['body text on surface', 'text-body', 'surface', 4.5], ['heading', 'text', 'surface', 4.5],
  ['text on surface-2', 'text', 'surface-2', 4.5], ['muted on surface', 'muted', 'surface', 4.5], ['muted on surface-2', 'muted', 'surface-2', 4.5], ['muted on bg', 'muted', 'bg', 4.5],
  ['link/accent text = danger-text on surface', 'danger-text', 'surface', 4.5], ['danger-text on surface-2', 'danger-text', 'surface-2', 4.5],
  ['raw --accent as text on surface', 'accent', 'surface', 4.5],
  ['label on primary (accent)', 'on-accent', 'accent', 4.5], ['label on primary deep end', 'on-accent', 'accent-deep', 4.5],
  ['label on disabled primary', 'on-accent', 'accent-inactive', 4.5],
  ['label on --control-bg', 'text', 'control-bg', 4.5], ['placeholder on --control-bg', 'muted', 'control-bg', 4.5],
  ['text on accent-soft', 'text', 'accent-soft', 4.5], ['danger-text on accent-soft', 'danger-text', 'accent-soft', 4.5],
  ['ok text on ok-bg', 'status-ok', 'ok-bg', 4.5], ['deny text on deny-bg', 'danger-text', 'deny-bg', 4.5],
  ['wait text on warn-bg', 'status-warn', 'warn-bg', 4.5], ['info text on info-bg', 'status-info', 'info-bg', 4.5],
  ['ok text on surface', 'status-ok', 'surface', 4.5], ['warn text on surface', 'status-warn', 'surface', 4.5], ['info text on surface', 'status-info', 'surface', 4.5],
  ['on-box text on box-dark', 'on-box', 'box-dark', 4.5],
  // UI / graphics 3:1
  ['border on surface', 'border', 'surface', 3], ['border on bg', 'border', 'bg', 3], ['control border vs control-bg', 'border', 'control-bg', 3],
  ['control fill vs surface (edge)', 'control-bg', 'surface', 3], ['th-border separator on surface', 'th-border', 'surface', 3],
  ['primary edge vs surface', 'primary-edge', 'surface', 3], ['accent fill vs surface', 'accent', 'surface', 3], ['accent-deep vs surface', 'accent-deep', 'surface', 3],
  ['focus ring on surface', 'focus', 'surface', 3], ['focus ring on bg', 'focus', 'bg', 3], ['focus ring on control-bg', 'focus', 'control-bg', 3], ['focus ring on accent', 'focus', 'accent', 3],
  ['beam idle (muted) on surface', 'muted', 'surface', 3], ['beam idle on bg', 'muted', 'bg', 3],
  ['beam/packet INFO on surface', 'status-info', 'surface', 3], ['packet ALLOW (status-ok) on surface', 'status-ok', 'surface', 3],
  ['packet DENY (danger-text) on surface', 'danger-text', 'surface', 3], ['packet DENY (accent) on surface', 'accent', 'surface', 3],
  ['packet WAIT (status-warn) on surface', 'status-warn', 'surface', 3],
  ['beam INFO on box-dark', 'status-info', 'box-dark', 3], ['ALLOW on box-dark', 'status-ok', 'box-dark', 3], ['DENY danger-text on box-dark', 'danger-text', 'box-dark', 3],
  ['DENY accent on box-dark', 'accent', 'box-dark', 3], ['WAIT on box-dark', 'status-warn', 'box-dark', 3],
  ['dg-green stripe on surface', 'dg-green', 'surface', 3], ['ok dot on ok-bg', 'status-ok', 'ok-bg', 3],
];

const out = [];
for (const [label, f, b, min] of pairs) {
  const row = [label, min];
  for (const th of ['light', 'dark']) {
    const fg = T[th][f], bg = T[th][b];
    if (!fg || !bg) { row.push('n/a'); continue; }
    const r = cr(fg, bg);
    row.push(`${fg}/${bg} ${r.toFixed(2)} ${r >= min ? 'PASS' : 'FAIL'}`);
  }
  out.push(row.join(' | '));
}
console.log('label | min | light | dark');
console.log(out.join('\n'));
console.log('\nderived:', JSON.stringify(Object.fromEntries(['light', 'dark'].map((t) => [t, { ok: T[t]['ok-bg'], warn: T[t]['warn-bg'], info: T[t]['info-bg'], deny: T[t]['deny-bg'], thb: T[t]['th-border'] }]))));

// hitl-mfa-lab-LAB web/src/tokens.css as it is today (what ArrowAnimation's --th-* resolve to without the bridge)
const H = {
  light: { card: '#ffffff', page: '#f6f7f9', inset: '#eff0f1', text: '#051727', muted: '#4a5a6a', border: '#dbe2ea', bstrong: '#c3cdd9', info: '#12538d', infoText: '#051727', infoBg: '#fcfcfc',
    warn: '#f59e0b', warnText: '#78350f', warnBg: '#fef3c7', accent: '#b5231a', ok: '#1a7f37', okText: '#14532d', okBg: '#dcfce7', deny: '#b5231a', denyText: '#7f1d1d', denyBg: '#fee2e2' },
  dark: { card: '#131c2e', page: '#0b1220', inset: '#1b2540', text: '#ffffff', muted: '#b6c2d2', border: '#2a3550', bstrong: '#34405e', info: '#12538d', infoText: '#93c5fd', infoBg: '#16233c',
    warn: '#f59e0b', warnText: '#fcd34d', warnBg: '#3a2a10', accent: '#ef6b61', ok: '#4ade80', okText: '#bbf7d0', okBg: '#12301f', deny: '#ef6b61', denyText: '#fecaca', denyBg: '#3b1414' },
};
const hp = [
  ['muted on card', 'muted', 'card', 4.5], ['ok-text on ok-bg', 'okText', 'okBg', 4.5], ['deny-text on deny-bg', 'denyText', 'denyBg', 4.5], ['warn-text on warn-bg', 'warnText', 'warnBg', 4.5],
  ['info-text on info-bg', 'infoText', 'infoBg', 4.5], ['--th-border on card', 'border', 'card', 3], ['--th-border-strong on card', 'bstrong', 'card', 3],
  ['packet INFO (--th-status-info) on card', 'info', 'card', 3], ['packet ALLOW (--th-ok) on card', 'ok', 'card', 3], ['packet DENY (--th-deny) on card', 'deny', 'card', 3],
  ['packet WAIT (--th-status-warning) on card', 'warn', 'card', 3], ['verdict border ok vs ok-bg', 'ok', 'okBg', 3], ['verdict border deny vs deny-bg', 'deny', 'denyBg', 3],
];
console.log('\nHITL tokens.css today | min | light | dark');
for (const [label, f, b, min] of hp) {
  const row = [label, min];
  for (const th of ['light', 'dark']) { const r = cr(H[th][f], H[th][b]); row.push(`${H[th][f]}/${H[th][b]} ${r.toFixed(2)} ${r >= min ? 'PASS' : 'FAIL'}`); }
  console.log(row.join(' | '));
}
// candidate fixes
const c = (a, b) => cr(a, b).toFixed(2);
console.log('\ncandidates:',
  'dark accent #d20e0f on surface', c('#d20e0f', '#1b3450'), '| on bg', c('#d20e0f', '#0b2238'), '| on box-dark', c('#d20e0f', '#051727'),
  '| #ef4444 on dark surface', c('#ef4444', '#1b3450'), '| #f05252', c('#f05252', '#1b3450'), '| #ff5a4f', c('#ff5a4f', '#1b3450'),
  '| fca5a5 on deny-bg dark', c('#fca5a5', mix('#d20e0f', 12, '#1b3450')),
  '| light warn bg text', c('#8a5a00', mix('#8a5a00', 14, '#ffffff')),
  '| info #12538d on box-dark', c('#12538d', '#051727'), '| #8fbcff on box-dark', c('#8fbcff', '#051727'),
  '| muted a3b0b6 on surface-2 dark', c('#a3b0b6', '#142c45'),
  '| light th-border 40%', c(mix('#556070', 40, '#ffffff'), '#ffffff'), '| dark th-border 40%', c(mix('#a3b0b6', 40, '#1b3450'), '#1b3450'),
  '| dark border 60%', c(mix('#a3b0b6', 60, '#1b3450'), '#1b3450'), mix('#a3b0b6', 60, '#1b3450'), '| light border 60%', c(mix('#556070', 60, '#ffffff'), '#ffffff'), mix('#556070', 60, '#ffffff'),
  '| light dg-green white', c('#1d7a43', '#ffffff'),
  '| accent-inactive dark vs surface', c('#6e7681', '#1b3450'),
  '| white on 3b4149', c('#fcfcfc', '#3b4149'),
  '| control-bg vs bg', c('#3b4149', '#0b2238'),
  '| text on dark accent-soft', c('#fcfcfc', '#3a1213'),
  '| ok on box-dark', c('#7fd1a0', '#051727'),
  '| light box-dark nodes text', c('#fcfcfc', '#051727'),
  '| light info on box-dark', c('#12538d', '#051727'), '| light ok on box-dark', c('#1d7a43', '#051727'), '| light warn on box-dark', c('#8a5a00', '#051727'), '| light deny aa0005 on box-dark', c('#aa0005', '#051727'),
);
