// Soldados: malha-base MakeHuman (CC0) vestida por ferramentas/soldado.py; esqueleto e cinemática inversa próprios.
import * as THREE from '../vendor/three.js';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion; let HEAD, END, PAR, meta, geos, HIP; const PUNHO = {};
const basis = (d, h) => { const y = d.clone().normalize(), n = h.clone().addScaledVector(y, -h.dot(y)).normalize(); return new Q4().setFromRotationMatrix(new THREE.Matrix4().makeBasis(n, y, new V3().crossVectors(n, y))); };
const X = new V3(1, 0, 0), NX = new V3(-1, 0, 0), rest = {};
export async function carregarCorpo(){
  meta = await (await fetch('bomba/a/soldado.json')).json(); const buf = await (await fetch('bomba/a/soldado.bin')).arrayBuffer();
  HEAD = Object.fromEntries(meta.bones.map((b) => [b.name, new V3(...b.head)])); END = Object.fromEntries(Object.entries(meta.ends).map(([k, v]) => [k, new V3(...v)])); PAR = Object.fromEntries(meta.bones.map((b) => [b.name, b.parent]));
  for (const s of 'LR') {
  const seg = (a, b) => END[b] && !HEAD[b] ? END[b].clone().sub(HEAD[a]) : HEAD[b].clone().sub(HEAD[a]), ua = seg('uarm' + s, 'farm' + s), fa = seg('farm' + s, 'hand' + s), an = new V3().crossVectors(ua, fa).normalize();
  const th = seg('thigh' + s, 'shin' + s), sh = seg('shin' + s, 'foot' + s);
  rest['uarm' + s] = [ua.length(), basis(ua, an).invert()]; rest['farm' + s] = [fa.length(), basis(fa, an).invert()]; rest['thigh' + s] = [th.length(), basis(th, X).invert()]; rest['shin' + s] = [sh.length(), basis(sh, X).invert()];
}
  HIP = HEAD.hips.y; geos = Object.fromEntries(meta.parts.map(p => { const g = new THREE.BufferGeometry(), f = ([o, n], A = Float32Array) => new A(buf, o, n), b = (v, k) => new THREE.BufferAttribute(v, k); g.setAttribute('position', b(f(p.p), 3)); g.setAttribute('normal', b(f(p.n), 3)); g.setAttribute('uv', b(f(p.uv), 2)); g.setAttribute('color', b(f(p.c), 3)); g.setAttribute('skinIndex', b(f(p.si, Uint16Array), 4)); g.setAttribute('skinWeight', b(f(p.sw), 4)); g.setIndex(b(f(p.i, Uint32Array), 1)); return [p.name, [g, p.mat]] }));
  const q = geos.luvas[0].attributes.position; for (const [s, k] of [['L', 1], ['R', -1]]) { const c = new V3(); let n = 0; for (let i = 0; i < q.count; i++) if (q.getX(i) * k > 0 && HEAD['hand' + s].distanceTo(new V3().fromBufferAttribute(q, i)) > .05) { c.add(new V3().fromBufferAttribute(q, i)); n++ } PUNHO[s] = c.divideScalar(n).sub(HEAD['hand' + s]) }
}
const pano = (color, tx, esc = 3) => { const m = new THREE.MeshStandardMaterial({ color, vertexColors:true, roughness:.95, side:THREE.DoubleSide, normalMap:tx, normalScale:new THREE.Vector2(.35, .35) }); return m };
// cores por time: 0 atacantes, 1 defensores
export function fardas(tx){ const pele = new THREE.MeshStandardMaterial({ color:0xc98f68, vertexColors:true, roughness:.6 }), olho = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.2 }); return [[0x8a7a52, 0x4a4632, 0x7a6a48, 0x3a3226, 0x2b2b28, 0x5a4630], [0x2c3a50, 0x1d2530, 0x2a3446, 0x1c1f24, 0x1b1d20, 0x20252c]].map(([jacket, vest, pants, mask, glove, boot]) => ({ skin:pele, eye:olho, jacket:pano(jacket, tx), vest:pano(vest, tx), pants:pano(pants, tx), mask:pano(mask, tx), glove:pano(glove, tx), boot:pano(boot, tx) })) }
export class Corpo {
  constructor(pai, mat, lado, so){ // so: só estas partes (braços da primeira pessoa)
    this.g = new THREE.Group(); pai.add(this.g); this.b = {}; const bones = meta.bones.map(b => { const o = new THREE.Bone(), p = b.parent ? HEAD[b.parent] : new V3(); o.position.copy(HEAD[b.name]).sub(p); (b.parent ? this.b[b.parent] : this.g).add(o); return this.b[b.name] = o }); this.g.updateMatrixWorld(true); const sk = new THREE.Skeleton(bones);
    for (const [n, [g, m]] of Object.entries(geos)) { if (so ? !so.includes(n) : n === 'touca' && false) continue; const k = new THREE.SkinnedMesh(g, mat[m]); k.parte = m; k.frustumCulled = false; k.castShadow = !so; k.receiveShadow = true; this.g.add(k); k.bind(sk, new THREE.Matrix4()) }
    if (!so) { const e = meta.eye, H = HEAD.head, põe = (osso, geo, m, x, y, z) => { const k = new THREE.Mesh(geo, m); k.castShadow = true; k.position.set(x, y, z).sub(HEAD[osso]); this.b[osso].add(k); return k }, liso = (c, r = .8) => new THREE.MeshStandardMaterial({ color:c, roughness:r });
      if (lado) { const perfil = [[.128, -.035], [.134, -.03], [.131, .03], [.118, .075], [.085, .108], [.045, .123], [0, .127]].map(p => new THREE.Vector2(...p)), cap = põe('head', new THREE.LatheGeometry(perfil, 20), liso(0x252d38, .7), 0, e[1] + .035, e[2] - .085); cap.scale.set(.92, 1, 1.08); cap.material.side = 2; const oc = põe('head', new THREE.BoxGeometry(.165, .055, .05, 4, 1, 1), new THREE.MeshStandardMaterial({ color:0x15191f, roughness:.15, metalness:.4 }), 0, e[1] + .002, e[2] + .012); const q = oc.geometry.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, q.getZ(i) - q.getX(i) ** 2 * 6) }
      else { const faixa = põe('head', new THREE.CylinderGeometry(.108, .105, .04, 20, 1, true), liso(0x7c2f24, .95), 0, e[1] + .062, e[2] - .083); faixa.scale.set(.86, 1, 1.05); faixa.material.side = 2 }
      for (const x of [-.11, -.035, .04, .115]) põe('chest', new THREE.BoxGeometry(.062, .11, .045), mat.vest, x, 1.17, .175); põe('chest', new THREE.BoxGeometry(.26, .34, .13), mat.vest, 0, 1.28, -.165); põe('hips', new THREE.BoxGeometry(.06, .16, .1), liso(0x1a1a1a), -.2, .84, .02) }
    this.gp = {}; this.gr = {};
  }
  // Pose sagital. Ângulos em rad; 0 = membro para baixo, + = para a frente.
  solve(p) {
    const { gp, gr, b } = this, hipR = new Q4().setFromEuler(new THREE.Euler(p.lean * 0.55, p.twist || 0, p.roll || 0, 'YXZ')), set = (n, q) => { gr[n] = q; const P = PAR[n]; b[n].quaternion.copy(P ? gr[P].clone().invert().multiply(q) : q); }, pos = (n) => { const P = PAR[n]; gp[n] = P ? HEAD[n].clone().sub(HEAD[P]).applyQuaternion(gr[P]).add(gp[P]) : new V3(p.x || 0, HIP + p.y, p.z || 0); };
    const eul = (x, y, z = 0) => new Q4().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')), tw = p.twist || 0;
    pos('hips'); set('hips', hipR); b.hips.position.copy(gp.hips); pos('spine'); set('spine', eul(p.lean * 0.8 + p.bend * 0.4, tw * 0.3, (p.roll || 0) * 0.6)); pos('chest'); set('chest', eul(p.lean + p.bend, -tw * 0.9, 0)); pos('neck'); set('neck', eul(p.lean * 0.6 + p.bend * 0.5 + p.head * 0.4, -tw * 0.4 + (p.look || 0) * 0.4)); pos('head'); set('head', eul(p.lean * 0.2 + p.head, p.look || 0));
    for (const s of 'LR') {
      const k = s === 'L' ? 1 : -1, dir = (a, ab) => new V3(k * Math.sin(ab), -Math.cos(a) * Math.cos(ab), Math.sin(a) * Math.cos(ab));
      const seg = (n, d, h) => set(n, basis(d, h).multiply(rest[n][1]));
      pos('clav' + s); set('clav' + s, gr.chest.clone().multiply(eul(0, 0, k * (p['sh' + s] || 0)))); pos('uarm' + s);
      const T = p['hand' + s], nh = new V3(-1, 0, -k * 0.35);
      if (T) this.ik('uarm' + s, 'farm' + s, T, p.elbow || new V3(k * 0.5, -0.4, -0.8), seg, pos, nh, 1); else { const a = p['arm' + s], e = p['elb' + s], ab = p['ab' + s] ?? 0.16; seg('uarm' + s, dir(a, ab), nh); pos('farm' + s); seg('farm' + s, dir(a + e, ab * 0.4 - 0.08), nh); }
      pos('hand' + s); set('hand' + s, gr['farm' + s].clone().multiply(eul(0, 0, 0)));
      pos('thigh' + s); const F = p['footT' + s]; let shA;
      if (F) { this.ik('thigh' + s, 'shin' + s, F, new V3(k * 0.12, 0.1, 1), seg, pos, X, -1); const d = F.clone().sub(gp['shin' + s]); shA = Math.atan2(d.z, -d.y); } else { const a = p['leg' + s], kn = p['knee' + s], ab = p['lab' + s] ?? 0.05; seg('thigh' + s, dir(a, ab), X); pos('shin' + s); shA = a - kn; seg('shin' + s, dir(shA, ab * 0.3), X); }
      pos('foot' + s); set('foot' + s, eul(p['toe' + s] ?? -shA * 0.7, k * 0.12));
    }
  }
  // como solve, mas handL e handR dizem onde fica o centro do punho, não o pulso
  segurar(p, vezes = 3){ const alvo = { L:p.handL.clone(), R:p.handR.clone() }, e = new V3(); for (let n = 0; n < vezes; n++) { this.solve(p); for (const s of 'LR') { const h = 'hand' + s; e.copy(PUNHO[s]).applyQuaternion(this.gr[h]).add(this.gp[h]); p[h].add(alvo[s]).sub(e) } } this.solve(p) }
  ik(u, l, T, pole, seg, pos, h) { const A = this.gp[u], a = rest[u][0], c = rest[l][0], d = T.clone().sub(A), L = Math.min(d.length(), (a + c) * 0.999), n = d.clone().normalize(), ca = (a * a + L * L - c * c) / (2 * a * L), pl = pole.clone().addScaledVector(n, -pole.dot(n)).normalize(), ang = Math.acos(Math.max(-1, Math.min(1, ca))), m = A.clone().addScaledVector(n, Math.cos(ang) * a).addScaledVector(pl, Math.sin(ang) * a), e = A.clone().addScaledVector(n, L), d1 = m.clone().sub(A), d2 = e.sub(m); seg(u, d1, h); pos(l); seg(l, d2, h); }
}
const S = Math.sin, C = Math.cos;
// pose de quem segura arma. v: { vel, frente, lado (relativos ao corpo), fase, baixo, mira, arma:{ x, y, z }, punho, apoio, olha }
export function posar(B, v){
  const b = v.baixo, a = Math.min(1, v.vel / 4), f = v.fase, p = { x:0, z:0, y:-.045 - b * .42 + Math.abs(S(f)) * .03 * a - a * .02, lean:.08 + a * .1 + b * .18, bend:.08, head:-.1 - v.mira * .5 - b * .1, twist:-.35, roll:0, look:.28, handL:v.apoio, handR:v.punho };
  for (const [s, k] of [['L', 1], ['R', -1]]) { const ph = f + (k > 0 ? 0 : Math.PI), passo = S(ph) * .34 * a, sobe = Math.max(0, C(ph)) * .17 * a; p['footT' + s] = new V3(k * (.13 + b * .03) - passo * v.lado, .085 + sobe, passo * v.frente + (k > 0 ? .13 + b * .14 : -.13 - b * .2) * (1 - a * .6)); p['toe' + s] = sobe * 2 + (k < 0 ? b * .5 : 0) }
  B.segurar(p, 2);
}
