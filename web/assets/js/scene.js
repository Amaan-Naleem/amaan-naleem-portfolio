/* ═══════════════════════════════════════
   3D SCENE — morphing iridescent orb, wire shell, orbit ring
   and star dust behind the page. Reacts to mouse and scroll.
   • Skipped if WebGL is unavailable (page still works).
   • Renders a single still frame under prefers-reduced-motion.
   • Pauses while the tab is hidden.
═══════════════════════════════════════ */
(function () {
  const canvas = document.getElementById('scene');
  if (!canvas || !window.THREE) return;
  const T = window.THREE;
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = () => innerWidth < 820;
  /* home = portfolio (reacts to scroll) · signin = orb behind the sign-in card · admin = quiet backdrop */
  const MODE = canvas.dataset.mode || 'home';

  let renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { canvas.remove(); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setClearColor(0x000000, 0);

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0, 8);

  const rig = new T.Group();           // moves with scroll
  const tilt = new T.Group();          // follows the mouse
  rig.add(tilt);
  scene.add(rig);

  /* ---------- noise (Ashima simplex 3D) ---------- */
  const NOISE = `
    vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
    vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
    vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);}
    vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-.85373472095314*r;}
    float snoise(vec3 v){
      const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);
      vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
      vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
      vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
      i=mod289(i);
      vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
      float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;
      vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);
      vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);
      vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
      vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));
      vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
      vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
      vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
      p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
      vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;
      return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
    }`;

  /* ---------- the orb ---------- */
  const uniforms = {
    uTime:   { value: 0 },
    uAmp:    { value: 0.24 },
    uHover:  { value: 0 },
    uScroll: { value: 0 },
    uDim:    { value: 1 }
  };
  const orbMat = new T.ShaderMaterial({
    uniforms,
    vertexShader: NOISE + `
      uniform float uTime, uAmp, uHover, uScroll;
      varying vec3 vPos; varying vec3 vNrm; varying vec3 vView; varying float vN;
      float field(vec3 p){
        float t = uTime * .2;
        return snoise(p * .75 + vec3(t, t * .6, -t)) + .3 * snoise(p * 1.7 - vec3(0., t * 1.2, t));
      }
      vec3 displace(vec3 p, float amp){ return p + normalize(p) * field(p) * amp; }
      void main(){
        float amp = uAmp + uHover * .08 + uScroll * .06;
        vec3 n0 = normalize(position);
        vec3 tg = normalize(cross(n0, abs(n0.y) < .99 ? vec3(0., 1., 0.) : vec3(1., 0., 0.)));
        vec3 bt = cross(n0, tg);
        float e = .02;
        vec3 p  = displace(position, amp);
        vec3 pa = displace(position + tg * e, amp);
        vec3 pb = displace(position + bt * e, amp);
        vec3 nrm = normalize(cross(pa - p, pb - p));
        if (dot(nrm, n0) < 0.) nrm = -nrm;
        vN = field(position);
        vec4 wp = modelMatrix * vec4(p, 1.);
        vPos = wp.xyz;
        vNrm = normalize(mat3(modelMatrix) * nrm);
        vView = cameraPosition - wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform float uTime, uScroll, uDim;
      varying vec3 vPos; varying vec3 vNrm; varying vec3 vView; varying float vN;
      vec3 pal(float t){ return mix(vec3(.30, .55, .22), vec3(.78, .86, .42), .5 + .5 * sin(6.28318 * t)); }
      void main(){
        vec3 n = normalize(vNrm);
        vec3 v = normalize(vView);
        float fr = pow(1. - abs(dot(n, v)), 2.4);
        vec3 deep  = vec3(.02, .06, .035);
        vec3 ice   = vec3(.55, .80, .42);
        vec3 warm  = vec3(.98, .80, .42);
        vec3 irid  = pal(fr * .8 + vN * .25 + uTime * .03 + uScroll * .4);
        vec3 col = mix(deep, mix(ice, irid, .45), fr);
        col += warm * pow(fr, 5.) * .9;
        vec3 L = normalize(vec3(-.6, .8, .7));
        float spec = pow(max(dot(reflect(-L, n), v), 0.), 28.);
        col += spec * .35;
        col += ice * .06 * (vN * .5 + .5);
        gl_FragColor = vec4(col * uDim, 1.);
      }`
  });
  const detail = small() ? 36 : 56;
  const orb = new T.Mesh(new T.IcosahedronGeometry(1.55, detail), orbMat);
  tilt.add(orb);

  /* ---------- wire shell ---------- */
  const shell = new T.LineSegments(
    new T.EdgesGeometry(new T.IcosahedronGeometry(2.15, 2)),
    new T.LineBasicMaterial({ color: 0xa8d488, transparent: true, opacity: 0.09 })
  );
  tilt.add(shell);

  /* ---------- orbit rings + satellite ---------- */
  const ringMat = new T.MeshBasicMaterial({ color: 0xd6e8a8, transparent: true, opacity: 0.22 });
  const ring = new T.Mesh(new T.TorusGeometry(2.75, 0.006, 8, 260), ringMat);
  ring.rotation.set(1.25, 0.25, 0);
  tilt.add(ring);
  const ring2 = new T.Mesh(new T.TorusGeometry(3.3, 0.004, 8, 260), ringMat.clone());
  ring2.material.opacity = 0.1;
  ring2.rotation.set(1.6, -0.5, 0.3);
  tilt.add(ring2);

  const sat = new T.Mesh(new T.SphereGeometry(0.07, 24, 24), new T.MeshBasicMaterial({ color: 0xffe08a }));
  const satGlow = new T.Sprite(new T.SpriteMaterial({ map: glowTexture('255,214,120'), transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
  satGlow.scale.setScalar(0.45);
  sat.add(satGlow);
  ring.add(sat);

  /* ---------- halo behind the orb ---------- */
  const halo = new T.Sprite(new T.SpriteMaterial({ map: glowTexture('120,190,100'), transparent: true, opacity: 0.55, depthWrite: false, blending: T.AdditiveBlending }));
  halo.scale.setScalar(9);
  halo.position.z = -1.5;
  tilt.add(halo);

  /* ---------- star dust ---------- */
  const COUNT = small() ? 900 : 2200;
  const pos = new Float32Array(COUNT * 3), seed = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    const r = 5 + Math.random() * 22, th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    pos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th) * 0.7;
    pos[i * 3 + 2] = r * Math.cos(ph) - 6;
    seed[i] = Math.random();
  }
  const dustGeo = new T.BufferGeometry();
  dustGeo.setAttribute('position', new T.BufferAttribute(pos, 3));
  dustGeo.setAttribute('aSeed', new T.BufferAttribute(seed, 1));
  const dust = new T.Points(dustGeo, new T.ShaderMaterial({
    uniforms: { uTime: uniforms.uTime, uPR: { value: renderer.getPixelRatio() } },
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `
      uniform float uTime, uPR; attribute float aSeed; varying float vA; varying float vS;
      void main(){
        vec3 p = position + vec3(sin(uTime * .3 + aSeed * 20.), cos(uTime * .25 + aSeed * 13.), 0.) * .35;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (1.2 + aSeed * 2.6) * uPR * (16. / -mv.z);
        float blink = .5 + .5 * sin(uTime * (.4 + aSeed * 1.2) + aSeed * 40.);
        vA = step(.8, aSeed) > 0. ? pow(blink, 3.) * 1.3 : .25 + .45 * blink;
        vS = aSeed;
      }`,
    fragmentShader: `
      varying float vA; varying float vS;
      void main(){
        float d = length(gl_PointCoord - .5);
        float a = smoothstep(.5, 0., d) * vA;
        vec3 c = mix(vec3(.72, .86, .62), vec3(1., .86, .40), step(.8, vS));
        gl_FragColor = vec4(c, a * .9);
      }`
  }));
  scene.add(dust);


  /* ---------- falling leaves ---------- */
  const leafShape = new T.Shape();
  leafShape.moveTo(0, -0.5);
  leafShape.bezierCurveTo(0.42, -0.25, 0.38, 0.3, 0, 0.55);
  leafShape.bezierCurveTo(-0.38, 0.3, -0.42, -0.25, 0, -0.5);
  const LEAVES = small() ? 18 : 42;
  const leafMesh = new T.InstancedMesh(
    new T.ShapeGeometry(leafShape, 8),
    new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, side: T.DoubleSide, depthWrite: false }),
    LEAVES
  );
  const leafPalette = [0x4e7c45, 0x6b9c4e, 0x9ccc65, 0xc9a96e, 0x3d6b3a, 0xd9b45a];
  const leafData = [];
  const tmpM = new T.Matrix4(), tmpQ = new T.Quaternion(), tmpE = new T.Euler(), tmpS = new T.Vector3(), tmpP = new T.Vector3();
  const leafColor = new T.Color();
  for (let i = 0; i < LEAVES; i++) {
    leafData.push({
      x: (Math.random() - 0.5) * 18, y: (Math.random() - 0.5) * 12, z: -2 - Math.random() * 8,
      vy: 0.25 + Math.random() * 0.45, sway: Math.random() * Math.PI * 2, s: 0.12 + Math.random() * 0.18,
      rx: Math.random() * 6, ry: Math.random() * 6, rs: 0.4 + Math.random() * 0.9
    });
    leafMesh.setColorAt(i, leafColor.setHex(leafPalette[i % leafPalette.length]));
  }
  scene.add(leafMesh);
  function updateLeaves(t, dt) {
    for (let i = 0; i < LEAVES; i++) {
      const L = leafData[i];
      L.y -= L.vy * dt;
      if (L.y < -7) { L.y = 7; L.x = (Math.random() - 0.5) * 18; }
      tmpP.set(L.x + Math.sin(t * 0.6 + L.sway) * 0.8, L.y, L.z);
      tmpE.set(L.rx + t * L.rs, L.ry + t * L.rs * 0.7, Math.sin(t + L.sway) * 0.8);
      tmpQ.setFromEuler(tmpE);
      tmpS.setScalar(L.s);
      leafMesh.setMatrixAt(i, tmpM.compose(tmpP, tmpQ, tmpS));
    }
    leafMesh.instanceMatrix.needsUpdate = true;
  }

  function glowTexture(rgb) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, `rgba(${rgb},.9)`);
    grad.addColorStop(0.25, `rgba(${rgb},.25)`);
    grad.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }

  /* ---------- layout ---------- */
  let W = 0, H = 0;
  function resize() {
    W = innerWidth; H = innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    if (reduce) render();
  }
  addEventListener('resize', resize, { passive: true });
  resize();

  /* ---------- input ---------- */
  let mx = 0, my = 0, tx = 0, ty = 0, hover = 0, hoverT = 0;
  addEventListener('pointermove', e => {
    mx = (e.clientX / W) * 2 - 1;
    my = (e.clientY / H) * 2 - 1;
    hoverT = 1;
  }, { passive: true });
  document.addEventListener('mouseleave', () => { mx = my = 0; hoverT = 0; });

  let sp = 0, spT = 0, dimK = 1;
  function readScroll() {
    const h = document.documentElement.scrollHeight - H;
    spT = h > 0 ? Math.min(1, scrollY / h) : 0;
    if (reduce) render();
  }
  addEventListener('scroll', readScroll, { passive: true });
  readScroll();

  /* ---------- frame ---------- */
  const clock = new T.Clock();
  let t = 0;
  function update(dt) {
    t += dt;
    uniforms.uTime.value = t;
    tx += (mx - tx) * 0.05;
    ty += (my - ty) * 0.05;
    sp += (spT - sp) * 0.06;
    hover += (hoverT - hover) * 0.03;
    hoverT *= 0.985;
    uniforms.uHover.value = hover;
    uniforms.uScroll.value = sp;
    /* full strength in the hero, quieter behind the content sections */
    const heroK = MODE === 'home' ? Math.min(1, scrollY / (H * 0.9)) : (MODE === 'admin' ? 1 : 0);
    const dimTarget = MODE === 'admin' ? 0.38 : MODE === 'signin' ? 0.7 : 1 - heroK * 0.55;
    dimK += (dimTarget - dimK) * 0.08;
    uniforms.uDim.value = dimK;
    shell.material.opacity = 0.09 * dimK;
    halo.material.opacity = 0.55 * dimK;
    ringMat.opacity = 0.22 * dimK * dimK;
    ring2.material.opacity = 0.1 * dimK * dimK;
    satGlow.material.opacity = dimK;

    const m = small();
    if (MODE === 'signin') {
      rig.position.set(m ? 0 : -3.4, m ? 2.4 : -0.4, m ? -4 : -2);
      rig.scale.setScalar(m ? 0.7 : 0.9);
    } else if (MODE === 'admin') {
      rig.position.set(m ? 1.5 : 3.6, m ? 2 : -1.1, -3);
      rig.scale.setScalar(1.1);
    } else {
      /* the orb sits right of the hero text, then drifts side to side as the page scrolls */
      const baseX = m ? 0 : 2.6;
      rig.position.x = m ? Math.sin(sp * Math.PI * 4) * 0.6 : baseX * Math.cos(sp * Math.PI * 3) * (1 + Math.min(1, scrollY / H) * 0.35);
      rig.position.y = m ? 1.9 - sp * 1.2 : Math.sin(sp * Math.PI * 2) * 0.5;
      rig.position.z = m ? -2.5 : -Math.min(1, scrollY / H) * 2 - sp * 1.5;
      rig.scale.setScalar(m ? 0.82 : 1);
    }
    if (MODE !== 'home') sp = 0;

    tilt.rotation.y = tx * 0.35 + sp * Math.PI * 2.2;
    tilt.rotation.x = ty * 0.25 + sp * 0.8;
    orb.rotation.y = t * 0.08;
    shell.rotation.y = -t * 0.05;
    shell.rotation.x = t * 0.03;
    ring.rotation.z = t * 0.12;
    ring2.rotation.z = -t * 0.07;
    sat.position.set(Math.cos(t * 0.6) * 2.75, Math.sin(t * 0.6) * 2.75, 0);
    dust.rotation.y = t * 0.012 + sp * 0.6;
    dust.rotation.x = sp * 0.25;
    updateLeaves(t, dt);
    leafMesh.position.y = sp * 3;

    camera.position.x = tx * 0.35;
    camera.position.y = -ty * 0.25;
    camera.lookAt(0, 0, 0);
  }
  function render() { update(0); renderer.render(scene, camera); }

  if (reduce) { render(); return; }

  let running = true;
  function loop() {
    if (!running) return;
    update(Math.min(clock.getDelta(), 0.05));
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }
  document.addEventListener('visibilitychange', () => {
    const was = running;
    running = !document.hidden;
    if (running && !was) { clock.getDelta(); requestAnimationFrame(loop); }
  });
  canvas.classList.add('is-live');
  requestAnimationFrame(loop);
})();
