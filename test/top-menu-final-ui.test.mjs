// shared/top-menu: the sheet (standalone-ui.css) hides every .tbtn__label between 600px and 1199px, so a button whose label is its only content is
// blank there (Talk track, Reset and Postman were, after #782). And the phone sheet must hang under the whole bar: positioned against the small
// .top-menu wrapper it opened off-screen and made the page scroll sideways (120px at 375px in a2a-lab-LAB).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (f) => fs.readFileSync(new URL(f, root), 'utf8');
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const jsx = read('shared/top-menu/TopMenu.jsx');
const css = strip(read('shared/top-menu/top-menu.css'));
const rules = (sel) => [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter((m) => m[1].split(',').map((x) => x.trim()).includes(sel)).map((m) => m[2]).join(';');

test('the sheet still hides .tbtn__label between 600px and 1199px (the reason for the next test)', () => {
  assert.match(strip(read('shared/standalone-ui.css')), /@container shell \(min-width: 600px\) and \(max-width: 1199px\) \{\s*\.tbtn__label \{[^}]*width: 1px/);
});

test('every bar control whose label can be hidden also carries an icon', () => {
  const labels = [...jsx.matchAll(/<span className="tbtn__label">/g)];
  assert.ok(labels.length >= 4, 'expected the Present, Talk track, Shelf and Reset labels');
  for (const m of labels) {
    const before = jsx.slice(0, m.index).trimEnd();
    assert.match(before, /<Icon d=\{ICONS\.[a-z]+\} \/>$/, `no icon before the label at ${jsx.slice(m.index, m.index + 60)}`);
  }
});

test('the phone sheet and the View popover are positioned against the bar, not the .top-menu wrapper', () => {
  assert.doesNotMatch(rules('.top-menu'), /position:\s*relative/);
  assert.match(rules('.top-menu .sheet'), /left:\s*0/);
  assert.match(rules('.top-menu .sheet'), /right:\s*0/);
  assert.match(rules('.top-menu .pop'), /right:\s*16px/);
});

test('the shelf prop supports an explicit same-lab endpoint and preserves the native default', () => {
  assert.match(jsx, /const askShelf = Boolean\(shelf\) && !shelfUrl;/);
  assert.match(jsx, /if \(!askShelf \|\| typeof fetch !== "function"\) return undefined;/);
  assert.match(jsx, /fetch\(opts\.apiUrl \|\| "\/api\/shelf", \{ credentials: opts\.credentials \|\| "same-origin", headers: \{ Accept: "application\/json", \.\.\.\(extra \|\| \{\}\) \} \}\)/);
  assert.doesNotMatch(jsx, /labCookie|document\.cookie|headers\.referer|setCookie/i, 'the host path is supplied; proxy cookie/referer lookup is not recreated');
});

test('the phone sheet gives its Shelf and Help links the same box as its buttons, and only in the sheet', () => {
  const r = rules('.top-menu .sheet a.tbtn');
  for (const decl of [/padding:\s*0 0\.7rem/, /border-radius:\s*var\(--r-smd\)/, /font-size:\s*var\(--fs-xs\)/]) assert.match(r, decl); // 8px and 0.8125rem, tokens since kit round 6 A0
  assert.doesNotMatch(rules('.top-menu .sheet a.tbtn'), /(^|;)\s*height:/, 'no fixed height: a link stretches to its row like the buttons (44px on a phone)');
  assert.equal(rules('.top-menu a.tbtn'), '', 'a bar-row link keeps the shared .shell-bar .tbtn look');
});

test('ShelfLink sends cookies, so behind the lab-proxy the lab itself answers /api/shelf', () => {
  const link = read('shared/shelf-link/ShelfLink.jsx');
  assert.match(link, /const init = \{ credentials: "same-origin",/);
  assert.doesNotMatch(link, /credentials: "omit"/);
});

// Criterion 28 (one top menu): the layout rules live in top-menu.css, scoped to ShellBar's .shell-bar--std, so a lab that has
// not moved to ShellBar keeps its old bar's layout after a re-vendor. Its controls still change (Help and View menus, S/M/L, no
// centred Sign in): re-vendor TopMenu only in the sweep PR that moves the lab to ShellBar. The shared sheet is not changed (a change would turn every
// converted lab red on V1 until it re-copies).
test('criterion 28: the collapse steps are scoped to .shell-bar--std and keyed on the container and on data-fit', () => {
  const raw = read('shared/top-menu/top-menu.css');
  assert.match(raw, /@container shell \(min-width: 1200px\) and \(max-width: 1299px\)\s*\{[^}]*\.shell-bar--std \.tbtn__label/);
  assert.match(raw, /@container shell \(max-width: 1099px\)[\s\S]*?\.shell-bar--std \.top-menu__story-one \{ display: inline-flex/);
  assert.match(raw, /@container shell \(max-width: 899px\)[\s\S]*?\.shell-bar--std \.shell-bar__nav \{ display: none/);
  for (const f of ['1', '2', '3', '4', '5']) assert.match(raw, new RegExp(`\\.shell-bar--std\\[data-fit="${f}"\\]`), `data-fit ${f}`);
  assert.match(raw, /\.shell-bar--std\[data-fit="5"\] \.top-menu__row \.hide-sm/);
});

test('criterion 28: ShellBar draws its own box, so a lab needs no CSS on the bar', () => {
  const raw = read('shared/top-menu/top-menu.css');
  const m = raw.match(/\.shell-bar\.shell-bar--std \{([^}]*)\}/);
  assert.ok(m, 'a .shell-bar.shell-bar--std block');
  assert.match(m[1], /background: var\(--box-dark\)/);
  assert.match(m[1], /color: var\(--on-box\)/);
  assert.match(m[1], /border-image: var\(--accent-gradient\) 1/);
  // The shared sheet pads body by max(16px, safe area); the bar cancels it to run edge to edge.
  assert.match(m[1], /margin-inline: calc\(-1 \* max\(var\(--s-4\), env\(safe-area-inset-left, 0px\)\)\) calc\(-1 \* max\(var\(--s-4\), env\(safe-area-inset-right, 0px\)\)\)/); // --s-4 = 16px
});

test('criterion 28: the Menu button shows from 600 up only when the bar has a nav, and the row pads by each side\'s safe area', () => {
  const raw = read('shared/top-menu/top-menu.css');
  assert.match(raw, /@container shell \(max-width: 899px\)[\s\S]*?\.shell-bar--std\.shell-bar--nav \.tbtn\.shell__menu \{ display: inline-flex/);
  assert.match(raw, /\.shell-bar--std\.shell-bar--nav\[data-fit="4"\] \.tbtn\.shell__menu/);
  assert.doesNotMatch(raw, /\.shell-bar--std\[data-fit="4"\] \.tbtn\.shell__menu/);
  assert.match(raw, /padding-inline: max\(var\(--s-4\), env\(safe-area-inset-left, 0px\)\) max\(var\(--s-4\), env\(safe-area-inset-right, 0px\)\)/); // --s-4 = 16px
});

test('criterion 28: a link in the bar takes the buttons\' type and box, at low specificity', () => {
  assert.match(css, /:where\(\.shell-bar--std \.top-menu__row\) a\.tbtn \{[^}]*font: inherit[^}]*font-size: var\(--fs-xs\)/); // 0.8125rem
  // In the phone sheet a link is as tall as the sheet's buttons (44px touch target below a 600px bar). Only in ShellBar's bar.
  assert.match(css, /@container shell \(max-width: 599px\) \{\s*\.shell-bar--std \.top-menu \.sheet a\.tbtn \{ min-height: 44px; \}/);
});

test('criterion 28: no centred sign-in slot and no red sign-in button remain', () => {
  assert.doesNotMatch(css, /\.top-menu__signin/);
  assert.doesNotMatch(jsx, /top-menu__signin/);
});

test('criterion 28: the pin covers every file TopMenu needs, and matches', async () => {
  const crypto = await import('node:crypto');
  const pin = read('shared/top-menu/top-menu.sha256').trim().split('\n').filter((l) => !l.startsWith('#')).map((l) => l.trim().split(/\s+/));
  const names = pin.map(([, n]) => n);
  for (const f of ['TopMenu.jsx', 'ShellBar.jsx', 'top-menu.css', 'ReleaseNotes.jsx']) assert.ok(names.includes(f), `${f} pinned`);
  for (const [h, n] of pin) assert.equal(crypto.createHash('sha256').update(fs.readFileSync(new URL(`shared/top-menu/${n}`, root))).digest('hex'), h, `${n} pin`);
});

test('criterion 28: the mocks harness carries a byte-equal copy of shared/top-menu', () => {
  for (const f of ['TopMenu.jsx', 'ShellBar.jsx', 'top-menu.css', 'ReleaseNotes.jsx', 'top-menu.sha256']) {
    assert.deepEqual(fs.readFileSync(new URL(`agent-ui-mocks/web/src/top-menu/${f}`, root)), fs.readFileSync(new URL(`shared/top-menu/${f}`, root)), f);
  }
});

test('the page-scroll gesture has one standard cursor: page-scroll-cursor.svg, used byte for byte wherever the chord is styled (criterion 27)', () => {
  const svg = read('shared/top-menu/page-scroll-cursor.svg').trim();
  const cursorOf = (file) => {
    const m = read(file).match(/html\.rds-dragging \*\s*\{\s*cursor: url\("data:image\/svg\+xml,([^"]+)"\) 16 16, all-scroll !important;/);
    assert.ok(m, `${file}: the chord's cursor rule is missing`);
    return decodeURIComponent(m[1]);
  };
  for (const file of ['shared/top-menu/top-menu.css', 'shared/agent-run/agent-run.css', 'agent-ui-mocks/web/src/top-menu/top-menu.css', 'agent-ui-mocks/web/src/agent-run/agent-run.css']) assert.equal(cursorOf(file), svg, `${file}: re-encode page-scroll-cursor.svg; never draw a second cursor`);
  assert.match(read('shared/top-menu/TopMenu.jsx'), /useEffect\(\(\) => installPageScroll\(\), \[\]\)/);
});

// 2026-12-06: a TopMenu.jsx change (a7d10b7a) landed without re-pinning, and the mocks copy was left behind; labs that re-vendored copied a
// pin that did not match the file. Every line of both top-menu pins must match its file, and the mocks' TopMenu.jsx and pageScroll.js equal shared.
test('top-menu pins match their files, and the mocks copy of TopMenu.jsx and pageScroll.js equals shared', async () => {
  const { createHash } = await import('node:crypto');
  for (const dir of ['shared/top-menu/', 'agent-ui-mocks/web/src/top-menu/']) {
    const lines = read(dir + 'top-menu.sha256').split('\n').filter((l) => /^[0-9a-f]{64}\s/.test(l));
    assert.ok(lines.length >= 3, `${dir}top-menu.sha256 lists its files`);
    for (const l of lines) {
      const [hash, file] = l.split(/\s+/);
      const actual = createHash('sha256').update(fs.readFileSync(new URL(dir + file, root))).digest('hex');
      assert.equal(actual, hash, `${dir}${file} does not match its pin: re-pin with shasum -a 256`);
    }
  }
  for (const f of ['TopMenu.jsx', 'pageScroll.js']) assert.equal(read('agent-ui-mocks/web/src/top-menu/' + f), read('shared/top-menu/' + f), `mocks ${f} differs from shared`);
});
