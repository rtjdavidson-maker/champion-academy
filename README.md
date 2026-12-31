# champion-academy
An interactive, adaptive educational platform designed to develop foundational academics, scientific reasoning, critical thinking, leadership, entrepreneurship, and independent life skills through personalized, mastery-based learning.

## Interactive Piano Studio

Open `discovery-preview.html` and choose **Interactive Piano Studio**, or visit
`piano-studio.html` directly. The older main page also links to the studio.

- Touch/mouse keys and desktop shortcuts; all 88 piano pitches via range selection.
- On-device Web Audio additive piano synthesis (no samples, accounts, paid API or network audio).
- Watch & listen, self-paced guided note matching, and free exploration.
- Simplified single-hand historical themes, synchronized sheet music, tempo
  (changes apply on the next note), volume, pause and reset.
- Historical score editions are linked beside each song. The notation is a learning
  arrangement, not a facsimile of the original orchestral/piano scores.

Validation: `node --check piano-studio.js` and
`node tests/piano-studio.unit.cjs`. For browser tests, install Playwright and a
browser locally, start `python3 -m http.server 8765`, and run
`node tests/piano-studio.spec.cjs` (set `PIANO_BROWSER=webkit` for WebKit).
The unit harness simulates DOM, touch pointers, audio API and playback clock;
the browser suite is separate. iPad emulation does not replace testing on a
physical iPad/Safari.
