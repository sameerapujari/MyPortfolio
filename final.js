// Load AFTER app.js
document.addEventListener('DOMContentLoaded', () => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.body.insertAdjacentHTML('beforeend',
    '<canvas id="sky" aria-hidden="true"></canvas><div id="flash"></div>' +
    '<div id="weather"><button id="rain" aria-pressed="true">Rain: on</button>' +
    '<small>P.S. I love rains.</small></div>');

  // Click open sky for lightning (at most once every 3 seconds)
  const flash = document.getElementById('flash');
  let last = 0;
  function strike() {
    last = Date.now();
    flash.classList.remove('strike'); void flash.offsetWidth; flash.classList.add('strike');
  }
  document.addEventListener('click', e => {
    if (calm || e.target.closest('a,button,.glass-card,.explore-card,.floating-tech-chip,.modal-backdrop')) return;
    if (!e.target.closest('.hero-stack-panel') || Date.now() - last < 3000) return;
    strike();
  });

  // Lamp light on cards
  document.addEventListener('pointermove', e => {
    const card = e.target.closest('.glass-card,.explore-card');
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--x', `${e.clientX - r.left}px`);
    card.style.setProperty('--y', `${e.clientY - r.top}px`);
  });

  // Travel route fills as you scroll the timeline
  const route = document.querySelector('.timeline-container');
  const travel = () => {
    const r = route.getBoundingClientRect();
    const p = Math.min(Math.max((innerHeight * 0.7 - r.top) / r.height, 0), 1);
    route.style.setProperty('--route', `${p * 100}%`);
  };
  addEventListener('scroll', travel, { passive: true });
  travel();

  const rainButton = document.getElementById('rain');
  if (calm) { rainButton.hidden = true; return; }
  // Rain
  const sky = document.getElementById('sky'), ctx = sky.getContext('2d');
  let w, h, drops;
  const resize = () => {
    w = sky.width = innerWidth; h = sky.height = innerHeight;
    drops = Array.from({ length: Math.min(w / 9, 160) }, () => ({
      x: Math.random() * w, y: Math.random() * h, s: 3 + Math.random() * 3
    }));
  };
  addEventListener('resize', resize);
  resize();
  let raining = true;
  const setRain = value => {
    raining = value;
    sky.style.opacity = value ? 1 : 0;
    rainButton.textContent = value ? 'Rain: on' : 'Rain: off';
    rainButton.setAttribute('aria-pressed', value);
  };
  // Opening storm: two strikes, then the sky clears
  const timers = [setTimeout(strike, 6000), setTimeout(strike, 10000), setTimeout(() => setRain(false), 20000)];
  rainButton.addEventListener('click', () => {
    timers.forEach(clearTimeout); // the visitor's choice wins
    setRain(!raining);
  });
  (function rain() {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(36,72,143,.2)';
    ctx.beginPath();
    for (const d of drops) {
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - d.s * 0.3, d.y + d.s * 4);
      d.y += d.s; d.x -= d.s * 0.15;
      if (d.y > h) { d.y = -30; d.x = Math.random() * (w + 100); }
    }
    ctx.stroke();
    requestAnimationFrame(rain);
  })();
});
// Load AFTER app.js
// three.js: a service network with request packets
function initNetwork() {
  const canvas = document.getElementById('net');
  if (!window.THREE) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  const group = new THREE.Group();
  scene.add(group);

  const edges = new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(2.8, 1));
  group.add(new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0x1c2e5c, transparent: true, opacity: 0.18 })));
  const e = edges.attributes.position;
  const dot = new THREE.SphereGeometry(0.07, 12, 12);
  const ink = new THREE.MeshBasicMaterial({ color: 0x1c2e5c });
  const lime = new THREE.MeshBasicMaterial({ color: 0x7d8f35 });
  for (let i = 0; i < e.count; i += 2) {
    const node = new THREE.Mesh(dot, ink);
    node.position.fromBufferAttribute(e, i);
    group.add(node);
  }

  const packets = [];
  function send(n) {
    for (let k = 0; k < n && packets.length < 90; k++) {
      const i = Math.floor(Math.random() * (e.count / 2)) * 2;
      const mesh = new THREE.Mesh(dot, lime);
      mesh.scale.setScalar(1.8);
      const a = new THREE.Vector3().fromBufferAttribute(e, i);
      mesh.position.copy(a);
      group.add(mesh);
      packets.push({ mesh, a, b: new THREE.Vector3().fromBufferAttribute(e, i + 1), t: 0 });
    }
  }

  let mx = 0, my = 0, visible = true, frame = 0;
  addEventListener('pointermove', ev => { mx = ev.clientX / innerWidth - 0.5; my = ev.clientY / innerHeight - 0.5; });
  canvas.parentElement.addEventListener('click', () => send(15));
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = w < 700 ? 13 : 8;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  addEventListener('resize', resize);
  resize();
  new IntersectionObserver(([x]) => visible = x.isIntersecting).observe(canvas);
  if (still) return;
  (function loop() {
    requestAnimationFrame(loop);
    if (!visible || scrollY > innerHeight * 2) return; // hero is covered
    if (++frame % 25 === 0) send(2);
    group.rotation.y += 0.002 + mx * 0.01;
    group.rotation.x += (my * 0.8 - group.rotation.x) * 0.05;
    for (let i = packets.length - 1; i >= 0; i--) {
      const p = packets[i];
      p.t += 0.02;
      p.mesh.position.lerpVectors(p.a, p.b, p.t);
      if (p.t >= 1) { group.remove(p.mesh); packets.splice(i, 1); }
    }
    renderer.render(scene, camera);
  })();
}

// Vertical scroll moves projects sideways on large screens
function initPinnedProjects() {
  const section = document.getElementById('projects');
  if (!matchMedia('(min-width: 993px) and (min-height: 720px) and (prefers-reduced-motion: no-preference)').matches) return;
  const pin = document.createElement('div');
  pin.className = 'pin';
  pin.appendChild(section.querySelector('.container'));
  section.appendChild(pin);
  section.classList.add('pinned');
  const grid = document.getElementById('projects-grid');
  let distance = 0;
  const move = () => {
    const p = Math.min(Math.max(-section.getBoundingClientRect().top, 0), distance);
    grid.style.transform = `translateX(${-p}px)`;
  };
  const measure = () => {
    distance = Math.max(grid.scrollWidth - innerWidth * 0.9, 0);
    section.style.height = `${innerHeight + distance}px`;
    move();
  };
  addEventListener('scroll', move, { passive: true });
  addEventListener('resize', measure);
  grid.addEventListener('focusin', ev => { // keyboard users
    pin.scrollLeft = 0;
    const card = ev.target.closest('.project-card');
    scrollTo({ top: section.offsetTop + Math.min(card.offsetLeft, distance) });
  });
  measure();
}

document.addEventListener('DOMContentLoaded', () => { initNetwork(); initPinnedProjects(); });
