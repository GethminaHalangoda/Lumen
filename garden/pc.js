/* The garden on a computer: only what is in view is sent to the graphics chip. Phones do not use this file.
   Trees, rocks, plants and pebbles are drawn as "many copies of one shape"; three.js draws all copies when one of them is in view.
   Here each copy is looked at by itself: outside the view, or smaller than about two pixels, it is left out. */
(function () {
  "use strict";
  const T = THREE, W = window.GW; if (W.coarse) return;
  const sets = [], fr = new T.Frustum(), pm = new T.Matrix4(), s = new T.Sphere(), v = new T.Vector3(), at = new T.Vector3(1e9, 0, 0), dir = new T.Vector3(9, 9, 9), d = new T.Vector3(); let fov = 0, asp = 0;
  /** Takes over the copies that never move. Called once, after everything is built. */
  W.pcInit = scene => {
    scene.updateMatrixWorld(true);
    scene.traverse(m => {
      if (!m.isInstancedMesh || m.count < 4 || m.castShadow || !m.frustumCulled || m.instanceMatrix.usage === T.DynamicDrawUsage) return; for (let p = m; p; p = p.parent) if (p === W.treeGroup || p === W.labRoot) return;
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); const n = m.count, b = m.geometry.boundingSphere, c = new Float32Array(n * 4), mat = m.instanceMatrix.array.slice(), col = m.instanceColor && m.instanceColor.array.slice();
      for (let i = 0; i < n; i++) { pm.fromArray(mat, i * 16).premultiply(m.matrixWorld); v.copy(b.center).applyMatrix4(pm); c[i * 4] = v.x; c[i * 4 + 1] = v.y; c[i * 4 + 2] = v.z; c[i * 4 + 3] = b.radius * pm.getMaxScaleOnAxis(); }
      m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); if (m.instanceColor) m.instanceColor.setUsage(T.DynamicDrawUsage); sets.push({ m, n, c, mat, col, last: "" });
    });
  };
  /** Looks again only after the view has turned about two degrees or moved half a metre; the edges of the view are widened by a little more than that. */
  W.pcStep = cam => {
    cam.getWorldDirection(d); if (d.dot(dir) > .9994 && cam.position.distanceToSquared(at) < .25 && Math.abs(cam.fov - fov) < 1.5 && cam.aspect === asp) return; dir.copy(d); at.copy(cam.position); fov = cam.fov; asp = cam.aspect;
    cam.updateMatrixWorld(); fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const px = 2 * Math.tan(fov * Math.PI / 360) / 1000, P = fr.planes;
    for (const q of sets) {
      const c = q.c, a = q.m.instanceMatrix.array, k = q.col && q.m.instanceColor.array; let o = 0, same = true; const ids = q.ids || (q.ids = new Int32Array(q.n).fill(-1));
      for (let i = 0; i < q.n; i++) {
        const x = c[i * 4], y = c[i * 4 + 1], z = c[i * 4 + 2], r = c[i * 4 + 3], D = Math.hypot(x - at.x, y - at.y, z - at.z); if (r < D * px) continue; const e = -(r + .6 + D * .05); let inn = true;
        for (let j = 0; j < 5; j++) { const p = P[j], n = p.normal; if (n.x * x + n.y * y + n.z * z + p.constant < e) { inn = false; break; } } if (!inn) continue;
        if (ids[o] !== i) { same = false; ids[o] = i; const t = i * 16, u = o * 16; for (let j = 0; j < 16; j++) a[u + j] = q.mat[t + j]; if (k) { k[o * 3] = q.col[i * 3]; k[o * 3 + 1] = q.col[i * 3 + 1]; k[o * 3 + 2] = q.col[i * 3 + 2]; } } o++;
      }
      q.m.visible = o > 0; q.m.count = o; if (!same) { const im = q.m.instanceMatrix, ic = q.m.instanceColor; im.clearUpdateRanges && (im.clearUpdateRanges(), im.addUpdateRange(0, o * 16)); im.needsUpdate = true; if (k) { ic.clearUpdateRanges && (ic.clearUpdateRanges(), ic.addUpdateRange(0, o * 3)); ic.needsUpdate = true; } }
    }
  };
  /** Everything again; used to test that nothing in view goes missing. */
  W.pcAll = () => { sets.forEach(q => { q.m.instanceMatrix.array.set(q.mat); if (q.col) { q.m.instanceColor.array.set(q.col); q.m.instanceColor.clearUpdateRanges(); q.m.instanceColor.needsUpdate = true; } q.m.instanceMatrix.clearUpdateRanges(); q.m.instanceMatrix.needsUpdate = true; q.m.count = q.n; q.m.visible = true; q.ids && q.ids.fill(-1); }); at.x = 1e9; };
  W.pcStats = () => sets.map(q => [q.n, q.m.visible ? q.m.count : 0]);
})();
