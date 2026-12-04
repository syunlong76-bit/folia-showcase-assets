// Shared probe instrument for the papercraft A/B probe: samples frames over the tour window,
// then splits draw calls (shadow pass counted from casters), estimates overdraw with an
// additive-coverage render, and reports memory. Writes JSON into #probe-result.
export function instrument(H, label) {
  window.__H = H;
  const R = H.renderer, THREE = H.THREE;
  R.info.autoReset = false;
  const dts = [], calls = [], tris = [];
  let lastT = performance.now(); const t0 = lastT; let done = false;
  const avg = (a) => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);

  function shadowCasters() {
    // shadow-pass draws: one per geometry group of every castShadow mesh (depth material per group)
    let n = 0; H.scene.traverse((o) => { if (o.isMesh && o.castShadow) n += (o.geometry.groups?.length || 1); });
    return n;
  }
  function textureBytes() {
    const seen = new Map();
    H.scene.traverse((o) => { if (o.isMesh) { const ms = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of ms) { if (m && m.map && !seen.has(m.map.uuid)) seen.set(m.map.uuid, (m.map.image?.width || 0) * (m.map.image?.height || 0) * 4); } } });
    let sum = 0; for (const v of seen.values()) sum += v;
    return { textures: seen.size, texMB: +(sum / 1048576).toFixed(1) };
  }
  function overdrawEstimate() {
    // one low-res render with an additive constant material: mean pixel / step = avg fragment layers.
    // the clear colour / background MUST be zeroed first, or the sky tone reads as ~35 phantom layers.
    const w = 233, h = 108, step = 4 / 255;
    const rt = new THREE.WebGLRenderTarget(w, h);
    const prevRT = R.getRenderTarget();
    const prevOverride = H.scene.overrideMaterial;
    const prevBg = H.scene.background, prevClear = R.getClearColor(new THREE.Color()), prevAlpha = R.getClearAlpha();
    H.scene.background = null; R.setClearColor(0x000000, 0);
    H.scene.overrideMaterial = new THREE.MeshBasicMaterial({ color: new THREE.Color(step, step, step), blending: THREE.AdditiveBlending, depthWrite: false });
    R.setRenderTarget(rt); R.render(H.scene, H.camera);
    const buf = new Uint8Array(w * h * 4);
    R.readRenderTargetPixels(rt, 0, 0, w, h, buf);
    H.scene.overrideMaterial = prevOverride; H.scene.background = prevBg;
    R.setClearColor(prevClear, prevAlpha); R.setRenderTarget(prevRT);
    let sum = 0; for (let i = 0; i < buf.length; i += 4) sum += buf[i] / 255;
    rt.dispose();
    return +(sum / (w * h) / step).toFixed(2);
  }

  const tick = (now) => {
    const dt = now - lastT; lastT = now;
    const inf = R.info.render; const c = inf.calls, tr = inf.triangles; R.info.reset();
    const el = now - t0;
    if (el > 5000 && el < 26000 && dt > 0 && dt < 2500) { dts.push(dt); calls.push(c); tris.push(tr); }
    if (el >= 26000 && !done) {
      done = true;
      const sorted = [...dts].sort((a, b) => a - b);
      const totalCalls = Math.round(avg(calls));
      const shadowCalls = shadowCasters();
      const tex = textureBytes();
      let od = null; try { od = overdrawEstimate(); } catch (e) { od = 'err:' + e.message; }
      R.info.reset();
      const out = { label, dpr: window.devicePixelRatio, frames: dts.length,
        fps: dts.length ? +(1000 / avg(dts)).toFixed(1) : 0,
        frameMsAvg: +avg(dts).toFixed(2),
        frameMsP95: sorted.length ? +sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))].toFixed(2) : 0,
        callsTotal: totalCalls, callsShadow: shadowCalls, callsMain: totalCalls - shadowCalls - 2, callsPost: 2,
        trisAvg: Math.round(avg(tris)), overdraw: od,
        heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
        geoCount: R.info.memory.geometries, ...tex,
        pieces: window.__papercraft?.pieces ?? null, buildMs: window.__papercraft?.buildMs ?? null };
      document.getElementById('probe-result').textContent = JSON.stringify(out);
      console.log('PROBE ' + JSON.stringify(out));
    }
    if (!done) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
