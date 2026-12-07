// The checker treats byte-for-byte copies of shared/story and shared/run-observability as vendored pinned components (like JsonPane and diagram-kit):
// labs vendor web/src/story byte for byte (story.sha256 via checkPin.mjs), so the per-page rules
// must not judge those files. Regression: story.css's token-fallback literals tripped P7/P10 on
// allowlisted pages of a Story lab (cimd-LAB) once its pin was bumped.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runCheck } from '../scripts/check-ui-patterns.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FIX = path.join(HERE, 'fixtures', 'ui-patterns');
const CANON = path.resolve(HERE, '..', 'shared', 'standalone-ui.css');
const SHARED = path.resolve(HERE, '..', 'shared');

test('a story.css colour literal is not judged: web/src/story is vendored', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'uistory-'));
  try {
    const app = path.join(dir, 'story-lab');
    fs.cpSync(path.join(FIX, 'clean-static'), app, { recursive: true });
    fs.copyFileSync(CANON, path.join(app, 'public', 'standalone-ui.css'));
    fs.mkdirSync(path.join(app, 'public', 'story'), { recursive: true });
    // The real shared/story/story.css (token-fallback literals): vendored because its bytes equal shared/, not because of the folder.
    fs.copyFileSync(path.join(SHARED, 'story', 'story.css'), path.join(app, 'public', 'story', 'story.css'));
    fs.writeFileSync(path.join(app, 'public', 'index.html'),
      fs.readFileSync(path.join(app, 'public', 'index.html'), 'utf8')
        .replace('</head>', '<link rel="stylesheet" href="story/story.css"></head>'));
    let res = runCheck({ appDirs: [app], allowlist: [], canonicalCss: CANON });
    let hits = res.pages.flatMap((pg) => pg.results).filter((r) => r.status === 'DRIFT' && (r.rule === 'T1' || r.rule === 'P7'));
    assert.deepEqual(hits, [], `story.css literals must be exempt (vendored); got: ${hits.map((h) => h.msg).join('; ')}`);

    // run-observability.css, same property (pinned by run-observability.sha256)
    fs.mkdirSync(path.join(app, 'public', 'run-observability'), { recursive: true });
    fs.copyFileSync(path.join(SHARED, 'run-observability', 'run-observability.css'), path.join(app, 'public', 'run-observability', 'run-observability.css'));
    fs.writeFileSync(path.join(app, 'public', 'index.html'),
      fs.readFileSync(path.join(app, 'public', 'index.html'), 'utf8')
        .replace('</head>', '<link rel="stylesheet" href="run-observability/run-observability.css"></head>'));
    res = runCheck({ appDirs: [app], allowlist: [], canonicalCss: CANON });
    hits = res.pages.flatMap((pg) => pg.results).filter((r) => r.status === 'DRIFT' && r.rule === 'T1');
    assert.deepEqual(hits, [], `run-observability.css literals must be exempt (vendored); got: ${hits.map((h) => h.msg).join('; ')}`);

    // A lab's own sheet in the story/ folder (bytes no shared version had) is judged like any lab CSS.
    fs.writeFileSync(path.join(app, 'public', 'story', 'story.css'), '.story-chip{border:1px solid #d29a0e;color:#fde68a}\n');
    res = runCheck({ appDirs: [app], allowlist: [], canonicalCss: CANON });
    hits = res.pages.flatMap((pg) => pg.results).filter((r) => r.status === 'DRIFT' && (r.rule === 'T1' || r.rule === 'P7'));
    assert.ok(hits.length > 0, 'an edited story.css must be judged');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
