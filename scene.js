/* The 3D wedding mandap (three.js). Everything is modelled in code: no photos, no model files. */
{
const T = THREE, canvas = document.getElementById('scene');
const { calm, drag, light, diyas } = window.INVITE;
const V = (x, y, z) => new T.Vector3(x, y, z), TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
const smooth = t => t * t * (3 - 2 * t);
let gl;
try { gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch { canvas.remove(); }
if (gl) {
gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.15;
let dpr = Math.min(devicePixelRatio || 1, 1.75);
const scene = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, .1, 120);
const HAZE = new T.Color('#a8371d'); scene.fog = new T.FogExp2(HAZE, .021);

/* ---- canvas texture helper ---- */
const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
const glow = tex(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });

/* ---- evening sky and a far village skyline ---- */
scene.add(new T.Mesh(new T.SphereGeometry(70, 24, 24), new T.ShaderMaterial({
  side: T.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying float h;void main(){vec3 a=vec3(.66,.215,.114),b=vec3(.42,.055,.09),c=vec3(.13,.012,.06);
    vec3 k=mix(a,b,smoothstep(0.,.16,h));k=mix(k,c,smoothstep(.12,.42,h));gl_FragColor=vec4(k,1.);}`
})));
const skyline = tex(2048, 256, (g, w, h) => {
  g.fillStyle = '#6d1320'; g.beginPath(); g.moveTo(0, h);
  for (let x = 0; x <= w; x += 8) g.lineTo(x, h - 34 - 12 * Math.sin(x / w * TAU * 3) - 7 * Math.sin(x / w * TAU * 11));
  g.lineTo(w, h); g.fill();
  const shikhar = (x, s) => { g.beginPath(); g.moveTo(x - 34 * s, h); g.lineTo(x - 34 * s, h - 60 * s); g.bezierCurveTo(x - 30 * s, h - 130 * s, x - 10 * s, h - 160 * s, x - 5 * s, h - 176 * s); g.lineTo(x, h - 200 * s); g.lineTo(x + 5 * s, h - 176 * s); g.bezierCurveTo(x + 10 * s, h - 160 * s, x + 30 * s, h - 130 * s, x + 34 * s, h - 60 * s); g.lineTo(x + 34 * s, h); g.fill(); };
  const tree = (x, s) => { g.fillRect(x - 3 * s, h - 80 * s, 6 * s, 80 * s); for (const [a, b, r] of [[0, 96, 30], [-24, 80, 22], [24, 82, 23]]) { g.beginPath(); g.arc(x + a * s, h - b * s, r * s, 0, TAU); g.fill(); } };
  for (const x of [190, 860, 1500]) { shikhar(x, .95); shikhar(x + 56, .62); shikhar(x - 56, .62); }
  for (const [x, s] of [[60, 1], [360, .8], [470, 1.1], [620, .7], [1040, 1], [1180, .8], [1300, 1.15], [1700, .9], [1810, 1.1], [1960, .75]]) tree(x, s);
});
const far = new T.Mesh(new T.CylinderGeometry(42, 42, 11, 48, 1, true), new T.MeshBasicMaterial({ map: skyline, transparent: true, side: T.BackSide, fog: false, depthWrite: false, toneMapped: false }));
far.position.y = 4; skyline.wrapS = T.RepeatWrapping; skyline.repeat.x = 2; scene.add(far);

/* ---- light ---- */
const env = new T.Scene();
env.add(new T.Mesh(new T.SphereGeometry(10, 16, 16), new T.MeshBasicMaterial({ color: '#5a1a16', side: T.BackSide })));
for (const [x, y, z, s, c] of [[0, 7, 3, 4, '#ffe2a6'], [-7, 2, 3, 3, '#ff9a3c'], [7, 1, 4, 3, '#ffb95e'], [0, -4, 6, 4, '#c23a1a']]) { const m = new T.Mesh(new T.SphereGeometry(s * .5, 12, 12), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(3.5) })); m.position.set(x, y, z); env.add(m); }
const pm = new T.PMREMGenerator(gl); scene.environment = pm.fromScene(env, .05).texture; scene.environmentIntensity = .75;
const hemi = new T.HemisphereLight('#ffd9b0', '#7a1f1a', 1.15); scene.add(hemi);
const key = new T.DirectionalLight('#ffd9a0', 2.2); key.position.set(-5, 8, 9); scene.add(key);
const fireLight = new T.PointLight('#ff8a2a', 22, 11, 1.7); fireLight.position.set(0, 1.4, .3); scene.add(fireLight);

const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .7, metalness: 0, ...o });
const gold = mat('#f2a92b', { metalness: .85, roughness: .32 }), red = mat('#b3161c', { roughness: .8 }), ivory = mat('#ffe9cf', { roughness: .55 });
const mandap = new T.Group(); scene.add(mandap);
const put = (g, m, x = 0, y = 0, z = 0, p = mandap) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };
const lathe = (pts, seg = 24) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), seg);

/* ---- ground and rangoli ---- */
const ground = new T.Mesh(new T.CircleGeometry(60, 48), mat('#4d1016', { roughness: 1 })); ground.rotation.x = -Math.PI / 2; scene.add(ground);
const rangoli = tex(1024, 1024, (g, w) => {
  g.translate(w / 2, w / 2);
  const ring = (n, r, f) => { for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * TAU); g.translate(0, -r); f(); g.restore(); } };
  const petal = (l, b, c) => () => { g.fillStyle = c; g.beginPath(); g.moveTo(0, l / 2); g.quadraticCurveTo(b, 0, 0, -l / 2); g.quadraticCurveTo(-b, 0, 0, l / 2); g.fill(); };
  const dot = (r, c) => () => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); };
  const line = (r, b, c) => { g.strokeStyle = c; g.lineWidth = b; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); };
  ring(32, 470, petal(66, 34, '#ffc637')); ring(32, 474, dot(7, '#a81217')); line(432, 8, '#fff6e6');
  ring(48, 412, dot(8, '#ff7a1a')); line(392, 5, '#fff6e6');
  ring(16, 330, petal(126, 76, '#e8231f')); ring(16, 330, petal(84, 42, '#ffc637')); ring(16, 268, petal(70, 34, '#2f8a45')); line(228, 8, '#fff6e6');
  ring(12, 164, petal(116, 72, '#f28a0c')); ring(12, 160, petal(70, 34, '#fff6e6')); ring(24, 214, dot(6, '#ffc637')); line(94, 6, '#fff6e6'); dot(80, '#a81217')(); ring(8, 40, petal(66, 32, '#ffc637'));
});
const mkRangoli = (s, y, z, p) => { const m = new T.Mesh(new T.PlaneGeometry(s, s), new T.MeshStandardMaterial({ map: rangoli, transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 })); m.rotation.x = -Math.PI / 2; m.position.set(0, y, z); p.add(m); return m; };

/* ---- platform ---- */
for (const [r, h, y] of [[3.95, .2, .1], [3.55, .2, .3]]) { put(new T.CylinderGeometry(r, r + .06, h, 64), red, 0, y); const t = put(new T.TorusGeometry(r, .035, 8, 80), gold, 0, y + h / 2); t.rotation.x = Math.PI / 2; }
const FLOOR = .4;
mkRangoli(6.4, FLOOR + .012, 0, mandap);

/* ---- pillars, beams, roof ---- */
const P = 1.95, TOP = 4.0;
const pillar = lathe([[0, 0], [.3, 0], [.3, .12], [.22, .18], [.26, .3], [.17, .42], [.13, .6], [.13, 2.9], [.18, 3.0], [.13, 3.1], [.2, 3.25], [.27, 3.38], [.27, 3.5], [0, 3.5]]);
const band = new T.TorusGeometry(.15, .035, 8, 24), corners = [[-P, -P], [P, -P], [P, P], [-P, P]];
for (const [x, z] of corners) { put(pillar, ivory, x, FLOOR, z); for (const y of [.62, 1.5, 2.4, 2.98]) put(band, gold, x, FLOOR + y, z).rotation.x = Math.PI / 2; }
for (let i = 0; i < 4; i++) {
  const s = i % 2, sg = i < 2 ? -1 : 1, L = P * 2 + .7;
  const b = put(new T.BoxGeometry(s ? .26 : L, .26, s ? L : .26), red, s ? sg * P : 0, TOP, s ? 0 : sg * P);
  for (const dy of [-.15, .15]) put(new T.BoxGeometry(s ? .32 : L + .06, .05, s ? L + .06 : .32), gold, b.position.x, TOP + dy, b.position.z);
}
const roofPts = [[3.5, 0], [3.3, .1], [2.5, .42], [1.75, .85], [1.15, 1.4], [.8, 1.8], [.55, 1.95], [.5, 2.05], [0, 2.05]];
const square = 1; // four-sided roof
const roof = put(lathe(roofPts, 4).toNonIndexed(), mat('#c01a1f', { side: T.DoubleSide, flatShading: true, roughness: .75 }), 0, TOP + .16); roof.geometry.computeVertexNormals(); roof.rotation.y = Math.PI / 4 * square;
for (let i = 0; i < 4; i++) {
  const a = i * Math.PI / 2 + Math.PI / 4, c = roofPts.slice(0, 7).map(([r, y]) => V(Math.sin(a) * r, y + TOP + .18, Math.cos(a) * r));
  put(new T.TubeGeometry(new T.CatmullRomCurve3(c), 24, .06, 8), gold);
  const b = i * Math.PI / 2, k = Math.SQRT1_2, e = put(new T.BoxGeometry(3.5 * Math.SQRT2, .1, .1), gold, Math.sin(b) * 3.5 * k, TOP + .17, Math.cos(b) * 3.5 * k); e.rotation.y = b;
  for (const [r, y] of [[2.5, .42], [1.75, .85], [1.15, 1.4]]) { const m = put(new T.BoxGeometry(r * Math.SQRT2, .05, .05), gold, Math.sin(b) * r * k, TOP + .17 + y, Math.cos(b) * r * k); m.rotation.y = b; }
}
/* kalash on top */
const KY = TOP + 2.2;
put(lathe([[0, 0], [.28, 0], [.2, .08], [.36, .2], [.42, .38], [.32, .55], [.18, .62], [.26, .7], [0, .7]]), gold, 0, KY);
put(new T.SphereGeometry(.2, 16, 12), mat('#8a4a20'), 0, KY + .86).scale.set(1, 1.25, 1);
const leafShape = new T.Shape(); leafShape.moveTo(0, 0); leafShape.quadraticCurveTo(.2, -.35, 0, -1); leafShape.quadraticCurveTo(-.2, -.35, 0, 0);
const leafGeo = new T.ShapeGeometry(leafShape, 6), leafMat = mat('#3f8f3f', { side: T.DoubleSide, roughness: .6 });
for (let i = 0; i < 7; i++) { const l = put(leafGeo, leafMat, Math.sin(i / 7 * TAU) * .17, KY + .68, Math.cos(i / 7 * TAU) * .17); l.scale.setScalar(.42); l.rotation.set(2.4, i / 7 * TAU, 0, 'YXZ'); }

/* ---- marigold garlands: one ruffled flower drawn many times ---- */
const flower = new T.IcosahedronGeometry(1, 1), fp = flower.attributes.position;
for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), y = fp.getY(i), z = fp.getZ(i), n = 1 + .22 * Math.sin(x * 9 + y * 7) * Math.cos(z * 8 - y * 5); fp.setXYZ(i, x * n, y * n * .82, z * n); }
flower.computeVertexNormals();
const spots = [], leaves = [], ORANGE = ['#ff7a12', '#ff8c1a', '#f86a0a'], YELLOW = ['#ffc21f', '#ffd040', '#ffb400'], WHITE = ['#fff4e2'];
const add = (p, s, pal) => spots.push([p.clone(), s * rnd(.88, 1.12), pal[Math.random() * pal.length | 0]]);
for (const [x, z] of corners) for (let i = 0; i < 74; i++) { const t = i / 73, a = t * TAU * 4.5; add(V(x + Math.cos(a) * .22, FLOOR + .6 + t * 2.45, z + Math.sin(a) * .22), .092, i % 9 < 5 ? ORANGE : YELLOW); }
for (let s = 0; s < 4; s++) {
  const a = s * Math.PI / 2, out = V(Math.sin(a), 0, Math.cos(a)), side = V(Math.cos(a), 0, -Math.sin(a));
  const at = (u, y, o = P + .2) => out.clone().multiplyScalar(o).addScaledVector(side, u).setY(y);
  for (let k = 0; k < 3; k++) for (let i = 0; i <= 15; i++) { const t = i / 15, u = -P + (k + t) * P * 2 / 3; add(at(u, TOP - .12 - 4 * t * (1 - t) * .52), .088, k % 2 ? YELLOW : ORANGE); }
  for (let k = 0; k <= 3; k++) { const n = k % 3 ? 7 : 13; for (let i = 0; i < n; i++) add(at(-P + k * P * 2 / 3, TOP - .16 - i * .135), i === n - 1 ? .13 : .082, i === n - 1 ? WHITE : i % 4 < 2 ? YELLOW : ORANGE); }
  for (let i = 0; i < 22; i++) leaves.push([at(-P + (i + .5) * P * 2 / 22, TOP - .13, P + .16), a, .36]);
  const e = 3.5 * Math.SQRT1_2; for (let i = 0; i < 30; i++) add(at(-e + (i + .5) * e * 2 / 30, TOP + .06, e + .03), i % 3 ? .075 : .1, i % 3 ? YELLOW : ORANGE);
}
for (let i = 0; i < 120; i++) { const a = i / 120 * TAU; add(V(Math.cos(a) * 3.62, FLOOR + .06, Math.sin(a) * 3.62), .085, i % 6 < 3 ? ORANGE : YELLOW); }
const O = new T.Object3D(), C = new T.Color();
const flowers = new T.InstancedMesh(flower, new T.MeshStandardMaterial({ roughness: .85, flatShading: true, emissive: '#5a1c00', emissiveIntensity: .55 }), spots.length);
spots.forEach(([p, s, c], i) => { O.position.copy(p); O.rotation.set(rnd(0, 3), rnd(0, 3), rnd(0, 3)); O.scale.setScalar(s); O.updateMatrix(); flowers.setMatrixAt(i, O.matrix); flowers.setColorAt(i, C.set(c)); });
flowers.frustumCulled = false; mandap.add(flowers);
const lv = new T.InstancedMesh(leafGeo, leafMat, leaves.length);
leaves.forEach(([p, a, s], i) => { O.position.copy(p); O.rotation.set(0, a, rnd(-.12, .12)); O.scale.setScalar(s); O.updateMatrix(); lv.setMatrixAt(i, O.matrix); });
lv.frustumCulled = false; mandap.add(lv);

/* ---- Ganesh from the printed card, raised in gold, on both sides of a red disc ---- */
{
  const g = new T.Group(); g.position.set(0, 2.35, -P); mandap.add(g);
  const disc = put(new T.CylinderGeometry(1.12, 1.12, .1, 56), mat('#8c0d14'), 0, 0, 0, g); disc.rotation.x = Math.PI / 2;
  put(new T.TorusGeometry(1.14, .07, 10, 64), gold, 0, 0, 0, g);
  const ray = new T.ConeGeometry(.09, .3, 6); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, r = put(ray, gold, Math.cos(a) * 1.34, Math.sin(a) * 1.34, 0, g); r.rotation.z = a - Math.PI / 2; }
  put(new T.CylinderGeometry(.06, .09, 1.0, 12), gold, 0, -1.55, 0, g);
  const path = new T.SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path fill="#000" fill-rule="evenodd" d="${ART.ganesh.d}"/></svg>`).paths[0];
  const geo = new T.ExtrudeGeometry(T.SVGLoader.createShapes(path), { depth: 26, bevelEnabled: true, bevelThickness: 5, bevelSize: 2.2, bevelSegments: 2, curveSegments: 5 });
  const s = 1.58 / ART.ganesh.h; geo.translate(-ART.ganesh.w / 2, -ART.ganesh.h / 2, 0);
  const shiny = new T.MeshStandardMaterial({ color: '#ffc545', metalness: .7, roughness: .3, emissive: '#7a3a00', emissiveIntensity: .5, side: T.DoubleSide });
  for (const f of [1, -1]) { const h = new T.Group(); h.rotation.y = f > 0 ? 0 : Math.PI; const m = new T.Mesh(geo, shiny); m.scale.set(s, -s, s); m.position.z = .06; h.add(m); g.add(h); }
}

/* ---- havan kund, fire, two seats ---- */
[[.62, .16, .08], [.74, .16, .24], [.88, .14, .39]].forEach(([w, h, y], i) => put(new T.BoxGeometry(w, h, w), mat(['#a8431f', '#c4562a', '#a8431f'][i]), 0, FLOOR + y, .35));
put(new T.BoxGeometry(.7, .02, .7), new T.MeshBasicMaterial({ color: '#ff9a2a' }), 0, FLOOR + .465, .35);
for (const x of [-.55, .55]) { put(new T.BoxGeometry(.85, .16, .7), gold, x, FLOOR + .1, -.85); put(new T.BoxGeometry(.8, .14, .66), mat(x < 0 ? '#ffc637' : '#d0202a'), x, FLOOR + .24, -.85); }
const N = 70, fg = new T.BufferGeometry(), seed = new Float32Array(N * 3), zero = new Float32Array(N * 3);
for (let i = 0; i < N * 3; i++) seed[i] = Math.random();
fg.setAttribute('position', new T.BufferAttribute(zero, 3)); fg.setAttribute('s', new T.BufferAttribute(seed, 3));
const fireMat = new T.ShaderMaterial({
  transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, px: { value: 1 }, map: { value: glow } },
  vertexShader: `attribute vec3 s;uniform float t,px;varying float l;void main(){l=fract(s.x+t*(.55+s.y*.5));float a=s.z*6.283,r=.27*(1.-l)*sqrt(s.y);
    vec3 p=vec3(cos(a)*r+sin(t*3.+s.x*9.)*.07*l,l*(.75+s.z*.55),sin(a)*r);vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=px*(.62*(1.-l*.75))/-m.z;}`,
  fragmentShader: `uniform sampler2D map;varying float l;void main(){float a=texture2D(map,gl_PointCoord).a;vec3 c=mix(vec3(1.,.72,.25),vec3(.9,.16,.02),l);gl_FragColor=vec4(c,a*.5*smoothstep(0.,.1,l)*(1.-l));}`
});
const fire = new T.Points(fg, fireMat); fire.position.set(0, FLOOR + .42, .35); fire.frustumCulled = false; mandap.add(fire);

/* ---- strings of lamps from the roof out to eight posts ---- */
const bulbs = [];
for (let i = 0; i < 8; i++) {
  const a = i / 8 * TAU + .39, r = 8.6, e = V(Math.sin(a) * r, 4.4, Math.cos(a) * r - 1.5), s = V(0, KY + .3, 0);
  if (e.z < 3.5) { const p = put(new T.CylinderGeometry(.05, .07, 4.4, 8), mat('#7a1a1a'), e.x, 2.2, e.z, scene); p.material.roughness = 1; }
  const m = s.clone().lerp(e, .55); m.y -= 1.5; const c = new T.QuadraticBezierCurve3(s, m, e);
  if (e.z < 3.5) bulbs.push(...c.getSpacedPoints(24).slice(1));
}
const bulbMat = new T.PointsMaterial({ map: glow, color: '#ffcf7a', size: .36, transparent: true, opacity: .55, depthWrite: false, blending: T.AdditiveBlending, fog: false });
scene.add(new T.Points(new T.BufferGeometry().setFromPoints(bulbs), bulbMat));

/* ---- three diyas, one for each couple ---- */
const bowl = lathe([[0, 0], [.2, 0], [.24, .05], [.42, .2], [.5, .34], [.46, .35], [.36, .22], [0, .16]], 28), clay = mat('#d9622b', { roughness: .8 });
const flameTex = tex(64, 128, (g) => { const r = g.createRadialGradient(32, 92, 2, 32, 78, 56); r.addColorStop(0, '#fffbe0'); r.addColorStop(.35, '#ffd34d'); r.addColorStop(.7, '#ff8a1a'); r.addColorStop(1, 'rgba(255,90,0,0)'); g.fillStyle = r; g.beginPath(); g.moveTo(32, 2); g.bezierCurveTo(42, 40, 58, 66, 54, 94); g.bezierCurveTo(50, 122, 14, 122, 10, 94); g.bezierCurveTo(6, 66, 22, 40, 32, 2); g.fill(); });
const lamps = [0, 1, 2].map(i => {
  const g = new T.Group(); scene.add(g);
  put(bowl, clay, 0, 0, 0, g); put(new T.TorusGeometry(.48, .03, 8, 32), gold, 0, .345, 0, g).rotation.x = Math.PI / 2;
  put(new T.CircleGeometry(.4, 24), mat('#ffb52e', { roughness: .25, emissive: '#7a3a00', emissiveIntensity: .6 }), 0, .27, 0, g).rotation.x = -Math.PI / 2;
  put(new T.CylinderGeometry(.025, .025, .16, 6), mat('#fff0d8'), 0, .36, .06, g);
  for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, m = put(flower, mat(k % 2 ? '#ff8c1a' : '#ffc21f', { flatShading: true, emissive: '#5a1c00', emissiveIntensity: .5 }), Math.cos(a) * .62, .07, Math.sin(a) * .62, g); m.scale.setScalar(.12); }
  const f = new T.Sprite(new T.SpriteMaterial({ map: flameTex, transparent: true, depthWrite: false, toneMapped: false })); f.center.set(.5, .08); f.position.set(0, .4, .06); g.add(f);
  const h = new T.Sprite(new T.SpriteMaterial({ map: glow, color: '#ff9a30', transparent: true, depthWrite: false, blending: T.AdditiveBlending })); h.position.set(0, .65, .1); g.add(h);
  const L = new T.PointLight('#ff9a3a', 0, 6, 1.8); L.position.set(0, .9, .2); g.add(L);
  return { g, f, h, L, on: 0, goal: 0 };
});

/* ---- falling petals ---- */
const petalShape = new T.Shape(); petalShape.moveTo(0, -.5); petalShape.bezierCurveTo(.45, -.3, .4, .35, 0, .5); petalShape.bezierCurveTo(-.4, .35, -.45, -.3, 0, -.5);
const PN = innerWidth < 700 ? 90 : 150;
const petals = new T.InstancedMesh(new T.ShapeGeometry(petalShape, 5), new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .8, emissive: '#4a1200', emissiveIntensity: .5 }), PN);
petals.frustumCulled = false; petals.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(petals);
const ps = Array.from({ length: PN }, (_, i) => { petals.setColorAt(i, C.set(['#ff7a12', '#ffc21f', '#e01f2a', '#ff9db0'][i % 4])); return { x: rnd(-6, 6), y: rnd(0, 11), z: rnd(-2, 7), v: rnd(.45, .95), a: rnd(0, 6), w: rnd(.6, 1.6), s: rnd(.11, .2) }; });

/* ---- framing ---- */
let W, H, dist, lookY, portrait, foot;
function size() {
  W = innerWidth; H = document.querySelector('.hero').offsetHeight || innerHeight; portrait = W / H < .85;
  canvas.style.height = H + 'px';
  gl.setPixelRatio(dpr); gl.setSize(W, H, false); cam.aspect = W / H;
  const k = Math.tan(cam.fov * Math.PI / 360);
  dist = Math.max(3.55 / (k * cam.aspect), 7.1 / k); lookY = 3.35; cam.updateProjectionMatrix();
  fireMat.uniforms.px.value = H * dpr / (2 * k);
  const gap = Math.min(3, .66 * dist * k * cam.aspect * (1 - 4.6 / dist));
  lamps.forEach((l, i) => { l.g.position.set((i - 1) * gap, 0, 4.6); l.g.scale.setScalar(portrait ? .82 : .95); });
}
const q = V(0, 0, 0);
function place() { // names sit under their own lamps
  cam.position.set(0, 3.9, dist); cam.lookAt(0, lookY, 0); cam.updateMatrixWorld();
  lamps.forEach((l, i) => { l.g.getWorldPosition(q).project(cam); l.sx = (q.x + 1) / 2 * W; l.sy = (1 - q.y) / 2 * H; diyas[i].style.left = l.sx / W * 100 + '%'; });
  q.set(0, -.05, .8); lamps[1].g.localToWorld(q).project(cam); foot = (1 - q.y) / 2 * H;
  const box = document.getElementById('diyas'); box.style.bottom = 'auto'; box.style.top = Math.min(foot + 8, H - (W < 560 ? 108 : 128)) + 'px';
}

/* ---- interaction ---- */
let yaw = -.42, vel = 0, grab = null, zoom = calm ? 1 : 0, zoomGoal = 0, party = 0, bright = 0;
const hero = document.getElementById('hero'), closing = document.getElementById('closing');
for (const el of [hero, closing]) {
  let last = 0;
  drag(el, {
    start: e => { grab = yaw; last = e.clientX; },
    move: (dx, dy, e) => { if (grab === null) return; hero.classList.add('drag'); yaw = grab + dx * .0085; vel = (e.clientX - last) * .0085; last = e.clientX; },
    end: () => { grab = null; hero.classList.remove('drag'); },
    tap: e => { grab = null; if (el !== hero || e.target.closest('button')) return; const r = hero.getBoundingClientRect(); lamps.forEach((l, i) => { if (Math.hypot(e.clientX - r.left - l.sx, e.clientY - r.top - l.sy + 18) < 52) light(i); }); }
  });
}
addEventListener('diya', e => { const { i, lit, all } = e.detail; lamps[i].goal = lit ? 1 : 0; if (all) party = 1; kick(); });
addEventListener('envelope-open', () => { zoomGoal = 1; kick(); });
addEventListener('envelope-close', () => { zoomGoal = 0; kick(); });

/* ---- draw loop: runs only while the mandap is on screen ---- */
let raf = 0, prev = 0, time = 0, slow = 0, frames = 0;
const visible = () => !document.hidden && (scrollY < H || closing.getBoundingClientRect().top < innerHeight);
function kick() { if (!raf && visible()) { prev = performance.now(); raf = requestAnimationFrame(loop); } }
function draw(dt) {
  time += dt;
  const atEnd = scrollY > H, ends = lamps.reduce((s, l) => s + l.goal, 0) / 3;
  zoom += (zoomGoal - zoom) * Math.min(1, dt * 1.8); const z = smooth(Math.max(0, Math.min(1, zoom)));
  if (grab === null) { yaw += vel; vel *= Math.pow(.04, dt); if (!calm) yaw += dt * .06 * (z > .5 ? 1 : 0); }
  mandap.rotation.y = yaw;
  cam.position.set(0, 3.9 + (1 - z) * 4, dist + (1 - z) * 9); cam.lookAt(0, lookY + (atEnd ? .3 : 0) - (1 - z) * 1.2, 0);
  const fl = Math.sin(time * 11) * .5 + Math.sin(time * 17.3) * .5;
  fireMat.uniforms.t.value = time; fireLight.intensity = 22 + fl * 5;
  bright += ((atEnd ? 1 : ends) - bright) * Math.min(1, dt * 2);
  bulbMat.opacity = .5 + bright * .5; bulbMat.size = .34 + bright * .2 + Math.sin(time * 2) * .02; hemi.intensity = 1.05 + bright * .75;
  lamps.forEach((l, i) => {
    l.on += ((atEnd ? 1 : l.goal) - l.on) * Math.min(1, dt * 5); const w = 1 + Math.sin(time * 9 + i * 2) * .06 + Math.sin(time * 15 + i) * .04;
    l.f.visible = l.h.visible = l.on > .02; l.f.scale.set(.42 * l.on, .92 * l.on * w, 1); l.h.scale.setScalar(2.3 * l.on * w); l.h.material.opacity = .55 * l.on; l.L.intensity = 7 * l.on * w;
  });
  party = Math.max(0, party - dt / 7);
  ps.forEach((p, i) => {
    p.y -= p.v * dt * (1 + party * 2.2); p.a += dt * p.w; if (p.y < 0) { p.y = rnd(9.5, 11.5); p.x = rnd(-6, 6); }
    O.position.set(p.x + Math.sin(p.a) * .5, p.y, p.z); O.rotation.set(p.a * 1.3, p.a, p.a * .7); O.scale.setScalar(p.s * (i < PN * .3 || atEnd ? 1 : Math.min(1, party * 4))); O.updateMatrix(); petals.setMatrixAt(i, O.matrix);
  });
  petals.instanceMatrix.needsUpdate = true;
  gl.render(scene, cam);
}
function loop(now) {
  raf = 0; const ms = now - prev; prev = now; draw(Math.min(ms / 1000, .12));
  if (ms < 26) slow = Math.max(0, slow - 1);
  if (++frames > 20 && ms > 30 && ms < 400 && dpr > 1 && ++slow > 40) { dpr = Math.max(1, dpr - .4); slow = 0; size(); } // slower phones get fewer pixels
  if (calm && Math.abs(vel) < .0005 && grab === null && frames % 20 === 0 && lamps.every(l => Math.abs(l.goal - l.on) < .02) && Math.abs(zoomGoal - zoom) < .01) return;
  if (visible()) raf = requestAnimationFrame(loop);
}
size(); place(); draw(0); kick();
let lastW = innerWidth;
addEventListener('resize', () => { if (innerWidth === lastW && Math.abs(innerHeight - H) < 120) return; lastW = innerWidth; size(); place(); draw(0); kick(); });
addEventListener('scroll', kick, { passive: true }); document.addEventListener('visibilitychange', kick); addEventListener('pointerdown', kick);
window.SCENE = { draw, gl, info: () => ({ dpr, tris: gl.info.render.triangles, calls: gl.info.render.calls }) };
}
}
