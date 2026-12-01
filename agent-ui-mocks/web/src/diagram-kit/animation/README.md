# diagram-kit animation

One animation layer for a diagram built with the shared diagram-kit. It draws the evidence's revealed arrows, sends one packet along the current arrow and pulses the box it reaches. The diagram's own markup, passports, labels and positions remain the kit's.

## Vendor it

Copy `arrowPlayer.js`, `ArrowAnimation.jsx`, `arrowPlayer.test.js`, `ArrowAnimation.test.js` and `animation.sha256` into `web/src/diagram-kit/animation/` unchanged. Pin `motion` to exactly `14.14.0` in the lab's `web/package.json`; the animations import `motion/react`, not a component library.

The consuming diagram supplies `edgeSelector(index)` and `boxSelector(id)`. Flow uses the actual hop id in `.react-flow__edge[data-id="h<hop.n>"] path.react-flow__edge-path` and `[data-testid="tp-node-<id>"]`. The player restores the arrow styles it borrows when an animation ends or is cancelled, including unmount, Reset and reduced motion. Only this folder may import framer-motion or motion.

Run the tests in the mock harness with `npm test -- src/diagram-kit/animation/`. Regenerate the pins with:

```sh
cd shared/diagram-kit/animation
shasum -a 256 ArrowAnimation.jsx ArrowAnimation.test.js arrowPlayer.js arrowPlayer.test.js > animation.sha256
```
