// The catch on its own, for the test bench in finalelab.js: the same scene the episode plays (skycatch.js), with its sky and its sun.
import { v3 } from './engine.js';
import { A } from './audio.js';
import { skyCatch } from './skycatch.js';

export default function catches({ X, V, S, sword, take, point, hands, stage, over, tip }) {
  async function inflight() {
    stage(); X.use(X.dome('end', { vTop: .55, y: -420, rot: .37 })); X.smokes(false); X.mood('sun'); for (const a of [V, S]) { X.actor(a); X.root.add(a.root); } X.root.add(sword.root); S.root.scale.setScalar(.95);
    const { k, fx } = X, sun = fx.glow(v3(-20, 26, -110), 90, '#ffb050', 0, .8); sun.material.depthTest = true; sun.renderOrder = -20; X.e.shadowFocus.set(0, 5, 0); X.e.post.fade = 0; X.music('final', { fade: .1 });
    const r = await skyCatch(X, { V, S, sword, seize: () => take([0, 0, -1]), aim: point, hands }); if (!over()) { fx.glint(tip(), 12, '#fff', .8); A.sfx('eyes', 1, 1.3); await k.wait(1.2); } r.done(); sun.parent?.remove(sun); S.root.scale.setScalar(.95); if (over()) return null;
    return { v: { perfect: 2, good: 1, miss: 0 }[r.grade], s: { perfect: 'His hand never left it', good: `Caught after ${r.secs.toFixed(1)} s`, miss: 'Caught in the tops of the clouds' }[r.grade] };
  }
  return [{ id: 'inflight', set: 0, n: 'In flight', d: 'Nagisa lets it go over your head. Dive after it and keep his hand on the hilt.', c: '<b>ARROWS</b> steer', f: inflight }];
}
