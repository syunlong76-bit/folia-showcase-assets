// B-tier batching for the papercraft probe (DeepSeek review E1 spec):
//  - static cards merged into a texture atlas (per-page single-material meshes; the shared
//    paper-sheet edge slot merges separately with per-card tints baked into vertex colours)
//  - repeated shared-print cards become InstancedMesh (grouped by geometry/material signature)
//  - fake blob shadows (one merged mesh) replace real shadow casting for everything except
//    the hero pieces; batched pieces lose their sway (their hinges are detached) — by design,
//    and recorded as the visual cost of this tier.
export function batchWorld(H, { heroes = [], instanced = [], merged = [], swayOnly = [], blobFor = [] } = {}) {
  const THREE = H.THREE, scene = H.scene;
  // snap every batched hinge fully open first: the capture must see final poses even where the
  // rise choreography has not settled yet (headless dt is clamped, so scene time crawls there;
  // on a real device the rise is long done by the time this runs and the snap is invisible)
  for (const h of [...instanced, ...merged]) { try { h.reset?.(1); } catch {} }
  scene.updateMatrixWorld(true);
  const heroSet = new Set(heroes);

  // ---- blob shadow footprints (measure before anything is removed) -------------------------
  const blobs = [];
  for (const h of blobFor) {
    if (heroSet.has(h)) continue;
    const box = new THREE.Box3().setFromObject(h.group);
    if (!isFinite(box.min.x)) continue;
    const sx = box.max.x - box.min.x, sz = box.max.z - box.min.z;
    blobs.push({ x: (box.min.x + box.max.x) / 2, z: (box.min.z + box.max.z) / 2, y: box.min.y + 0.04, r: Math.max(sx, sz) * 0.34 + 0.4 });
  }

  // ---- classify meshes ----------------------------------------------------------------------
  const meshHinge = new Map();
  const collect = (list) => { const out = []; for (const h of list) { h.group.traverse((o) => { if (o.isMesh) { out.push(o); meshHinge.set(o, h); } }); } return out; };
  const instMeshes = collect(instanced), mergeMeshes = collect(merged);

  // identify the shared paper-sheet texture (edge slot of the first multi-material card)
  let sheetUuid = null;
  scene.traverse((o) => { if (!sheetUuid && o.isMesh && Array.isArray(o.material) && o.material.length > 1 && o.material[1]?.map) sheetUuid = o.material[1].map.uuid; });

  // ---- instancing: group by signature -------------------------------------------------------
  const sigOf = (m) => { const ms = Array.isArray(m.material) ? m.material : [m.material];
    return ms.map((x) => x?.map?.uuid || x?.uuid || 'n').join('|') + '#' + m.geometry.attributes.position.count; };
  const sigGroups = new Map();
  for (const m of instMeshes) { const s = sigOf(m); if (!sigGroups.has(s)) sigGroups.set(s, []); sigGroups.get(s).push(m); }
  const instancedMeshes = [], consumed = new Set();
  let instCount = 0;
  for (const [, group] of sigGroups) {
    if (group.length < 2) continue;                       // singletons fall through to the atlas merge
    const g0 = group[0];
    const im = new THREE.InstancedMesh(g0.geometry, g0.material, group.length);
    group.forEach((m, i) => { im.setMatrixAt(i, m.matrixWorld); consumed.add(m); });
    im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false;
    scene.add(im); instancedMeshes.push(im); instCount += group.length;
  }
  const mergeList = mergeMeshes.concat(instMeshes.filter((m) => !consumed.has(m)));

  // ---- atlas merge --------------------------------------------------------------------------
  // pass 1: gather jobs (one per geometry group) and the textures they need
  const jobs = []; const texSet = new Map();
  const keepMeshes = new Set();
  for (const m of mergeList) {
    const ms = Array.isArray(m.material) ? m.material : [m.material];
    const groups = m.geometry.groups?.length ? m.geometry.groups : [{ start: 0, count: m.geometry.attributes.position.count, materialIndex: 0 }];
    let ok = true;
    for (const g of groups) { const mat = ms[g.materialIndex]; if (!mat || !mat.map || mat.emissiveMap) { ok = false; break; } }
    if (!ok) { keepMeshes.add(m); continue; }
    for (const g of groups) { const mat = ms[g.materialIndex]; const tex = mat.map;
      if (tex.uuid !== sheetUuid && !texSet.has(tex.uuid)) texSet.set(tex.uuid, tex);
      tex.updateMatrix();
      jobs.push({ mesh: m, group: g, mat, edge: tex.uuid === sheetUuid, mtx: tex.matrix.elements }); }
  }
  // pack the atlas (shelf packing, tallest first, 4096px pages)
  const PAGE = 4096, PAD = 8;
  const entries = [...texSet.values()].map((t) => ({ tex: t, w: t.image.width, h: t.image.height }))
    .sort((a, b) => b.h - a.h);
  const pages = [];
  const entryOf = new Map();
  const newPage = () => { const pg = { canvas: document.createElement('canvas'), x: PAD, y: PAD, rowH: 0 };
    pg.canvas.width = PAGE; pg.canvas.height = PAGE; pg.ctx = pg.canvas.getContext('2d'); pages.push(pg); return pg; };
  const place = (pg, e, x, y) => { pg.ctx.drawImage(e.tex.image, x, y);
    entryOf.set(e.tex.uuid, { page: pages.indexOf(pg), x, y, w: e.w, h: e.h }); };
  for (const e of entries) {
    let donePlacing = false;
    for (const pg of pages) {
      if (pg.x + e.w + PAD <= PAGE && pg.y + e.h + PAD <= PAGE) {          // current row
        place(pg, e, pg.x, pg.y); pg.x += e.w + PAD; pg.rowH = Math.max(pg.rowH, e.h); donePlacing = true; break;
      }
      const ny = pg.y + pg.rowH + PAD;                                     // next row on this page
      if (e.w + PAD * 2 <= PAGE && ny + e.h + PAD <= PAGE) {
        place(pg, e, PAD, ny); pg.x = PAD + e.w + PAD; pg.y = ny; pg.rowH = e.h; donePlacing = true; break;
      }
    }
    if (!donePlacing) { const pg = newPage(); place(pg, e, PAD, PAD); pg.x = PAD + e.w + PAD; pg.rowH = e.h; }
  }
  const pageTex = pages.map((p) => { const t = new THREE.CanvasTexture(p.canvas);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; });
  // pass 2: expand groups into per-page buckets (+ one edge bucket with vertex colours)
  const buckets = pages.map(() => ({ pos: [], nor: [], uv: [] }));
  const edge = { pos: [], nor: [], uv: [], col: [] };
  const v = new THREE.Vector3(), nv = new THREE.Vector3();
  for (const { mesh, group, mat, edge: isEdge, mtx } of jobs) {
    const geo = mesh.geometry, pA = geo.attributes.position, nA = geo.attributes.normal, uA = geo.attributes.uv;
    const nm = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
    const ent = isEdge ? null : entryOf.get(mat.map.uuid);
    const B = isEdge ? edge : buckets[ent.page];
    const tint = mat.color || new THREE.Color(1, 1, 1);
    for (let i = group.start; i < group.start + group.count; i++) {
      v.fromBufferAttribute(pA, i).applyMatrix4(mesh.matrixWorld); B.pos.push(v.x, v.y, v.z);
      nv.fromBufferAttribute(nA, i).applyMatrix3(nm).normalize(); B.nor.push(nv.x, nv.y, nv.z);
      // card UVs live in shape units; the print's own repeat/offset (tex.matrix) maps them into
      // 0..1 first — bake that transform in, THEN remap into the atlas entry
      const ru = uA ? uA.getX(i) : 0, rv = uA ? uA.getY(i) : 0;
      const su = mtx[0] * ru + mtx[3] * rv + mtx[6], sv = mtx[1] * ru + mtx[4] * rv + mtx[7];
      if (isEdge) { B.uv.push(su, sv); B.col.push(tint.r, tint.g, tint.b); }
      else B.uv.push((ent.x + su * ent.w) / PAGE, 1 - (ent.y + (1 - sv) * ent.h) / PAGE);
    }
  }
  const buildMesh = (B, material) => { const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(B.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(B.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(B.uv, 2));
    if (B.col) g.setAttribute('color', new THREE.Float32BufferAttribute(B.col, 3));
    const mesh = new THREE.Mesh(g, material); mesh.castShadow = false; mesh.receiveShadow = true; mesh.frustumCulled = false;
    scene.add(mesh); return mesh; };
  const mergedMeshes = buckets.map((B, i) => B.pos.length ? buildMesh(B, new THREE.MeshLambertMaterial({ map: pageTex[i] })) : null).filter(Boolean);
  if (edge.pos.length) {
    let sheetMat = null;
    scene.traverse((o) => { if (!sheetMat && o.isMesh && Array.isArray(o.material) && o.material[1]?.map?.uuid === sheetUuid) sheetMat = o.material[1]; });
    // edge UVs already carry the sheet's repeat/offset baked in: the merged material must sample
    // the sheet with an identity transform, so clone the texture and reset its matrix
    const rawSheet = sheetMat?.map || null;
    const sheetId = rawSheet ? rawSheet.clone() : null;
    if (sheetId) { sheetId.repeat.set(1, 1); sheetId.offset.set(0, 0); sheetId.rotation = 0; sheetId.needsUpdate = true; }
    mergedMeshes.push(buildMesh(edge, new THREE.MeshLambertMaterial({ map: sheetId, vertexColors: true })));
  }

  // ---- sway-only pieces: keep the sway, lose the real shadow --------------------------------
  for (const h of swayOnly) h.group.traverse((o) => { if (o.isMesh) o.castShadow = false; });

  // ---- remove batched hinges (unprocessed meshes are re-attached so nothing vanishes) ------
  const batchedHinges = new Set([...instanced, ...merged]);
  const disposedTex = new Set();
  for (const h of batchedHinges) {
    if (heroSet.has(h)) continue;
    for (const m of [...h.group.getObjectsByProperty('isMesh', true)]) {
      if (keepMeshes.has(m)) { scene.attach(m); continue; }
      if (!consumed.has(m)) { // merged away: free its print + geometry (instanced ones stay referenced)
        m.geometry.dispose();
        const ms = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of ms) { if (mat?.map && mat.map.uuid !== sheetUuid && !disposedTex.has(mat.map.uuid)) { disposedTex.add(mat.map.uuid); mat.map.dispose(); } }
      }
    }
    h.group.removeFromParent(); h.swayAmp = 0;
  }

  // ---- fake blob shadows ---------------------------------------------------------------------
  if (blobs.length) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g2 = c.getContext('2d'); const grad = g2.createRadialGradient(64, 64, 6, 64, 64, 62);
    grad.addColorStop(0, 'rgba(26,32,18,0.85)'); grad.addColorStop(0.7, 'rgba(26,32,18,0.4)'); grad.addColorStop(1, 'rgba(26,32,18,0)');
    g2.fillStyle = grad; g2.fillRect(0, 0, 128, 128);
    const bTex = new THREE.CanvasTexture(c);
    const pos = [], uvA = [];
    const plane = new THREE.PlaneGeometry(1, 1); plane.rotateX(-Math.PI / 2);
    const pp = plane.attributes.position, pu = plane.attributes.uv;
    for (const b of blobs) { for (let i = 0; i < pp.count; i++) { pos.push(pp.getX(i) * b.r * 2 + b.x, b.y, pp.getZ(i) * b.r * 2 + b.z); uvA.push(pu.getX(i), pu.getY(i)); } }
    // plane is indexed; expand manually via its index
    const idx = plane.index.array; const posE = [], uvE = [];
    for (let i = 0; i < idx.length; i++) { const k = idx[i]; posE.push(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]); uvE.push(uvA[k * 2], uvA[k * 2 + 1]); }
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.Float32BufferAttribute(posE, 3));
    bg.setAttribute('uv', new THREE.Float32BufferAttribute(uvE, 2));
    const bm = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ map: bTex, transparent: true, depthWrite: false, opacity: 0.55 }));
    bm.renderOrder = 2; bm.frustumCulled = false; scene.add(bm);
  }

  const stats = { mergedMeshes: mergedMeshes.length, instancedMeshes: instancedMeshes.length, instancedCards: instCount,
    atlasPages: pages.length, blobs: blobs.length, keptUnmerged: keepMeshes.size };
  window.__batch = stats;
  console.log('BATCH ' + JSON.stringify(stats));
  return stats;
}
