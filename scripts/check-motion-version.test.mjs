import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { motionProblems } from "./check-motion-version.mjs";

function workspace(version, { transitive = false } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "motion-version-"));
  const dep = version === null ? {} : { motion: version };
  fs.writeFileSync(path.join(root, "package.json"), JSON.stringify({ dependencies: dep }));
  fs.writeFileSync(path.join(root, "package-lock.json"), JSON.stringify({ packages: {
    "": { dependencies: dep },
    ...(version === null ? {} : { "node_modules/motion": { version: transitive ? "14.14.0" : version.replace(/^[\^~]/, "") } }),
  } }));
  return root;
}

test("a workspace web package uses the root lock and must actually resolve Motion", () => {
  const root = workspace("14.14.0");
  const lock = JSON.parse(fs.readFileSync(path.join(root, "package-lock.json"), "utf8"));
  fs.mkdirSync(path.join(root, "web", "src"), { recursive: true });
  fs.writeFileSync(path.join(root, "web", "package.json"), fs.readFileSync(path.join(root, "package.json"), "utf8"));
  fs.rmSync(path.join(root, "package.json"));
  lock.packages.web = lock.packages[""]; delete lock.packages[""];
  fs.writeFileSync(path.join(root, "package-lock.json"), JSON.stringify(lock));
  assert.deepEqual(motionProblems(root), []);
  delete lock.packages["node_modules/motion"];
  fs.writeFileSync(path.join(root, "package-lock.json"), JSON.stringify(lock));
  assert.match(motionProblems(root).join("\n"), /must resolve/);
});

test("direct framer-motion dependencies fail in every dependency field", () => {
  const root = workspace("14.14.0");
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  for (const field of ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies", "overrides"]) {
    pkg[field] = { "framer-motion": "14.14.0" };
    fs.writeFileSync(path.join(root, "package.json"), JSON.stringify(pkg));
    assert.match(motionProblems(root).join("\n"), /framer-motion/);
    delete pkg[field];
  }
});

test("the mocks use exactly motion 14.14.0", () => {
  assert.deepEqual(motionProblems(path.resolve("agent-ui-mocks/web")), []);
});

test("a range, another lockfile version, or a missing motion dependency fails", () => {
  for (const version of ["^14.14.0", "~14.14.0", "14.13.0", null]) {
    const root = workspace(version);
    try { assert.ok(motionProblems(root).length > 0, String(version)); } finally { fs.rmSync(root, { recursive: true, force: true }); }
  }
  const root = workspace("14.14.0", { transitive: true });
  try {
    const lock = JSON.parse(fs.readFileSync(path.join(root, "package-lock.json"), "utf8"));
    lock.packages["node_modules/motion"].version = "12.0.0";
    fs.writeFileSync(path.join(root, "package-lock.json"), JSON.stringify(lock));
    assert.match(motionProblems(root).join("\n"), /12\.0\.0/);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test("only diagram-kit/animation may import motion, and no source may use framer-motion", () => {
  const root = workspace("14.14.0");
  try {
    fs.mkdirSync(path.join(root, "src/agent-run"), { recursive: true });
    fs.writeFileSync(path.join(root, "src/agent-run/Bad.jsx"), 'import { animate } from "motion/react";');
    assert.match(motionProblems(root).join("\n"), /Bad\.jsx.*motion/);
    fs.writeFileSync(path.join(root, "src/agent-run/Bad.jsx"), 'import { animate } from "motion";');
    assert.match(motionProblems(root).join("\n"), /Bad\.jsx.*motion/);
    fs.writeFileSync(path.join(root, "src/agent-run/Bad.jsx"), 'import { animate } from "framer-motion";');
    assert.match(motionProblems(root).join("\n"), /framer-motion/);
    for (const id of ["motion", "framer-motion"]) {
      fs.writeFileSync(path.join(root, "src/agent-run/Bad.jsx"), `import "${id}";`);
      assert.match(motionProblems(root).join("\n"), new RegExp(`Bad\\.jsx.*${id}`));
    }
    fs.mkdirSync(path.join(root, "src/diagram-kit/animation"), { recursive: true });
    fs.writeFileSync(path.join(root, "src/diagram-kit/animation/Arrow.jsx"), 'import { animate } from "motion/react";');
    fs.rmSync(path.join(root, "src/agent-run"), { recursive: true });
    assert.deepEqual(motionProblems(root), []);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test("a transitive framer-motion at Motion's own version does not masquerade as motion", () => {
  const root = workspace("14.14.0");
  try {
    const lock = JSON.parse(fs.readFileSync(path.join(root, "package-lock.json"), "utf8"));
    lock.packages["node_modules/framer-motion"] = { version: "12.0.0" };
    fs.writeFileSync(path.join(root, "package-lock.json"), JSON.stringify(lock));
    assert.deepEqual(motionProblems(root), []);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});
