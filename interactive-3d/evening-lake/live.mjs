import * as T from 'three';
import { materialVS, materialFS, skyVS, skyFS } from './cel.mjs';
import { atmosphere } from './weather.mjs';
import { clamp, move, solar, poses, clock } from './walk.mjs';
const $ = (id) => document.getElementById(id),
  canvas = $('world'),
  body = document.body;
async function boot() {
  const gl = canvas.getContext('webgl2', {
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false,
  });
  if (!gl) throw Error('需要 WebGL 2。请用 Edge 或 Chrome 打开，并启用图形加速。');
  const renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: false });
  renderer.autoClear = true;
  const scene = new T.Scene(),
    shadowScene = new T.Scene();
  const camera = new T.PerspectiveCamera(60, 1, 0.018, 120);
  camera.rotation.order = 'YXZ';
  const sunCam = new T.OrthographicCamera(-4.6, 4.6, 4.6, -4.6, 0.1, 23);
  const res = Math.min(innerWidth < 700 ? 2048 : 3072, gl.getParameter(gl.MAX_TEXTURE_SIZE));
  const atlas = new T.WebGLRenderTarget(res, res, {
    depthTexture: new T.DepthTexture(res, res, T.UnsignedIntType),
    depthBuffer: true,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  });
  const decode = async (data) => {
    const bin = Uint8Array.from(atob(data), (v) => v.charCodeAt(0));
    return new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  };
  const [binary, horizon] = await Promise.all([
    decode(DATA),
    new T.TextureLoader().loadAsync('data:image/webp;base64,' + COAST),
  ]);
  horizon.flipY = false;
  const hdrSz = new DataView(binary).getUint32(0, true);
  const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(binary, 4, hdrSz)));
  let ofs = 4 + hdrSz;
  const table = new Uint8Array(33 * 3 * 4);
  Object.values(meta.palette).forEach((pal, i) =>
    pal.forEach((v, j) => table.set([...v, 255], 4 * (i + 33 * j))),
  );
  const dyes = new T.DataTexture(table, 33, 3);
  dyes.needsUpdate = true;
  const uniforms = {};
  for (const [key, value] of Object.entries({
    tm: 0,
    minutes: 1055,
    day: 1,
    gold: 1,
    cover: 0,
    wet: 0,
    snow: 0,
    bulbs: 0,
    sun: new T.Vector3(),
    sunMat: new T.Matrix4(),
    depthTex: atlas.depthTexture,
    px: 1 / res,
    dyes,
    horizon,
    orb: new T.Vector2(),
    moon: new T.Vector2(),
    sunRise: 1,
  }))
    uniforms[key] = { value };
  const U = uniforms,
    codes = {
      cel: 0,
      curtain: 1,
      chime: 2,
      petals: 3,
      leaves: 4,
      minute: 5,
      hour: 6,
      shell: 7,
      lamp: 8,
      deck: 9,
    };
  let triangles = 0;
  const black = new T.MeshBasicMaterial({ side: T.DoubleSide, color: 0x0 });
  black.colorWrite = false;
  for (const [name, [nv, ni]] of Object.entries(meta.groups)) {
    const geom = new T.BufferGeometry(),
      pos = new Float32Array(nv * 3),
      norm = new Int8Array(nv * 3),
      mid = new Uint8Array(nv),
      seed = new Uint8Array(nv),
      wood = new Uint8Array(nv);
    const shorts = new Int16Array(binary, ofs, nv * 6),
      attrs = new Uint8Array(binary, ofs, nv * 12);
    ofs += 12 * nv;
    for (let i = 0; i < nv; i++) {
      for (let j = 0; j < 3; j++) {
        pos[i * 3 + j] = shorts[i * 6 + j] * 0.0002;
        norm[i * 3 + j] = attrs[12 * i + 6 + j];
      }
      mid[i] = attrs[i * 12 + 9];
      seed[i] = attrs[i * 12 + 10];
      wood[i] = attrs[12 * i + 11];
    }
    geom.setAttribute('position', new T.BufferAttribute(pos, 3));
    geom.setAttribute('normal', new T.BufferAttribute(norm, 3, true));
    geom.setAttribute('mid', new T.BufferAttribute(mid, 1));
    geom.setAttribute('seed', new T.BufferAttribute(seed, 1, true));
    geom.setAttribute('grain', new T.BufferAttribute(wood, 1));
    geom.setIndex(new T.BufferAttribute(new Uint32Array(binary, ofs, ni), 1));
    ofs += 4 * ni;
    const mat = new T.ShaderMaterial({
      vertexShader: materialVS,
      fragmentShader: materialFS,
      uniforms: { ...U, kind: { value: codes[name] } },
      side: name === 'shell' ? T.FrontSide : T.DoubleSide,
    });
    const obj = new T.Mesh(geom, mat);
    obj.name = name;
    obj.frustumCulled = false;
    scene.add(obj);
    triangles += ni / 3;
    if (['cel', 'deck', 'curtain', 'lamp', 'leaves'].includes(name)) {
      const cast = new T.Mesh(geom, black);
      cast.frustumCulled = false;
      shadowScene.add(cast);
    }
  }
  if (ofs !== binary.byteLength) throw Error('几何数据不完整，请重新打开文件');
  const outside = new T.Mesh(
    new T.SphereGeometry(54, 64, 32),
    new T.ShaderMaterial({
      vertexShader: skyVS,
      fragmentShader: skyFS,
      side: T.BackSide,
      uniforms: U,
      depthWrite: false,
    }),
  );
  outside.frustumCulled = false;
  outside.renderOrder = 2;
  scene.add(outside);
  const weatherFX = atmosphere(scene, U);
  let minutes = 1055,
    running = false,
    weather = 'clear',
    lamp = null,
    drag = null,
    stickId = null,
    joyX = 0,
    joyY = 0,
    zen = false,
    shot = false,
    tipTimer = 0,
    mark = -1;
  const rig = { x: 0, y: 1.4, z: 5, yaw: 0, tilt: 0, zoom: 1 },
    held = new Set();
  function place(i) {
    const [x, y, z, yaw, tilt, zoom] = poses[i];
    Object.assign(rig, { x, y, z, yaw, tilt, zoom });
    showHelp(false);
    held.clear();
    resize();
  }
  function resize() {
    let w = innerWidth,
      h = innerHeight;
    camera.aspect = w / h;
    const a = w / h;
    camera.fov = clamp(
      (a < 1 ? 74 + (1 - a) * 19 : a < 1.55 ? 70 - (a - 1) * 15 : 61.75 - (a - 1.55) * 6) * rig.zoom,
      30,
      94,
    );
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(1.65, devicePixelRatio, Math.sqrt(3100000 / (w * h))));
    renderer.setSize(w, h);
  }
  function aim(x, y) {
    rig.yaw += x * 0.00365 * rig.zoom;
    rig.tilt = clamp(rig.tilt - y * 0.00365 * rig.zoom, -1.47, 1.47);
  }
  function walk(dt) {
    const on = (k) => (held.has(k) ? 1 : 0);
    rig.yaw += (on('ArrowRight') - on('ArrowLeft')) * dt * 1.63;
    rig.tilt = clamp(rig.tilt + (on('ArrowUp') - on('ArrowDown')) * dt * 1.25, -1.47, 1.47);
    rig.y = clamp(rig.y + (on('KeyE') - on('KeyQ')) * 0.85 * dt, 0.79, 1.93);
    const f = on('KeyW') - on('KeyS') - joyY,
      r = on('KeyD') - on('KeyA') + joyX;
    if (!r && !f) return;
    const speed = (dt * (on('ShiftLeft') || on('ShiftRight') ? 2.57 : 1.36)) / Math.max(1, Math.hypot(r, f));
    let s = Math.sin(rig.yaw),
      c = Math.cos(rig.yaw);
    move(rig, (s * f + c * r) * speed, (-c * f + s * r) * speed);
  }
  function tip(text, ms = 2150) {
    clearTimeout(tipTimer);
    $('tip').textContent = text;
    $('tip').classList.remove('fade');
    tipTimer = setTimeout(() => $('tip').classList.add('fade'), ms);
  }
  function showHelp(open) {
    $('sheet').hidden = !open;
    $('help').setAttribute('aria-expanded', open);
  }
  function hide() {
    release();
    zen = !zen;
    body.classList.toggle('hidden', zen);
    showHelp(false);
  }
  function auto(on) {
    running = on;
    $('run').setAttribute('aria-pressed', on);
    $('run')
      .querySelector('path')
      .setAttribute('d', on ? 'M7 4v16m10-16v16' : 'M6 3l14 9-14 9Z');
    $('run').setAttribute('aria-label', on ? '暂停时间' : '自动流逝');
    $('run').title = on ? '暂停时间' : '自动流逝 · 一天约两分钟';
  }
  function full() {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen)
      document.documentElement.requestFullscreen().catch(() => {
        if (!zen) hide();
      });
    else if (!zen) hide();
  }
  function lampPress() {
    lamp = !(lamp ?? lampAuto());
    tip(lamp ? '灯已打开 · 双击恢复自动' : '灯已关闭 · 双击恢复自动');
  }
  function lampAuto() {
    return solar(minutes / 60).day < 0.63 || weather === 'rain' || weather === 'snow';
  }
  function take() {
    shot = true;
  }
  function release() {
    held.clear();
    drag = stickId = null;
    joyX = joyY = 0;
    $('stick').firstElementChild.style.transform = '';
  }
  $('home').onclick = () => place(0);
  $('save').onclick = take;
  $('lamp').onclick = lampPress;
  $('lamp').ondblclick = () => {
    lamp = null;
    tip('自动灯光');
  };
  $('help').onclick = () => showHelp($('sheet').hidden);
  $('collapse').onclick = () => body.classList.add('fold');
  $('expand').onclick = () => body.classList.remove('fold');
  $('immersive').onclick = $('restore').onclick = hide;
  $('full').onclick = full;
  $('sync').onclick = () => {
    const d = new Date();
    minutes = d.getHours() * 60 + d.getMinutes();
    auto(false);
    showHelp(false);
    tip('已调至本机时间');
  };
  $('time').oninput = () => {
    auto(false);
    minutes = +$('time').value;
  };
  $('run').onclick = () => auto(!running);
  for (const b of document.querySelectorAll('[data-w]'))
    b.onclick = () => {
      weather = b.dataset.w;
      for (const x of document.querySelectorAll('[data-w]')) x.setAttribute('aria-pressed', x === b);
    };
  [...$('hot').children].slice(0, 5).forEach((b, i) => (b.onclick = () => place(i)));
  window.addEventListener('blur', release);
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', release);
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const c = e.code;
    if (c === 'Escape') {
      if (zen) hide();
      showHelp(false);
      return;
    }
    if (c.startsWith('Arrow') && e.target === $('time')) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(c)) e.preventDefault();
    held.add(c);
    if (e.repeat) return;
    if (c === 'KeyR') place(0);
    if (c === 'KeyH') hide();
    if (c === 'KeyP') take();
    if (c === 'KeyL') lampPress();
    if (c === 'KeyF') full();
    if (c === 'Space') auto(!running);
    if (c === 'Slash') showHelp($('sheet').hidden);
    if (/^Digit[1-5]$/.test(c)) place(+c[5] - 1);
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 || drag || document.pointerLockElement) return;
    showHelp(false);
    canvas.focus();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (document.pointerLockElement === canvas || !drag || drag.id !== e.pointerId) return;
    aim(e.clientX - drag.x, e.clientY - drag.y);
    drag.x = e.clientX;
    drag.y = e.clientY;
  };
  canvas.onlostpointercapture =
    canvas.onpointercancel =
    canvas.onpointerup =
      (e) => {
        if (drag && e.pointerId === drag.id) drag = null;
      };
  canvas.ondblclick = () => {
    if (document.pointerLockElement) document.exitPointerLock();
    else
      try {
        canvas.requestPointerLock()?.catch(() => tip('请按住鼠标拖动环顾'));
      } catch {
        tip('请按住鼠标拖动环顾');
      }
  };
  document.addEventListener('pointerlockchange', () => {
    drag = null;
    if (document.pointerLockElement) tip('移动鼠标环顾 · Esc 释放鼠标');
  });
  document.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement === canvas) aim(e.movementX, e.movementY);
  });
  canvas.onwheel = (e) => {
    e.preventDefault();
    rig.zoom = clamp(rig.zoom * Math.exp(e.deltaY * 0.00079), 0.52, 1.34);
    resize();
  };
  const stick = $('stick');
  function steer(e) {
    if (stickId !== e.pointerId) return;
    const b = stick.getBoundingClientRect(),
      x = e.clientX - b.x - b.width / 2,
      y = e.clientY - b.y - b.height / 2,
      r = b.width * 0.33,
      dist = Math.max(r, Math.hypot(x, y));
    joyX = x / dist;
    joyY = y / dist;
    stick.firstElementChild.style.transform = `translate(${r * joyX}px,${r * joyY}px)`;
  }
  stick.onpointerdown = (e) => {
    stickId = e.pointerId;
    stick.setPointerCapture(stickId);
    steer(e);
  };
  stick.onpointermove = steer;
  stick.onpointerup =
    stick.onpointercancel =
    stick.onlostpointercapture =
      (e) => {
        if (stickId === e.pointerId) {
          stickId = null;
          joyX = joyY = 0;
          stick.firstElementChild.style.transform = '';
        }
      };
  function updateTime(dt) {
    if (running) minutes = (minutes + dt * 12) % 1440;
    let t = minutes / 60;
    const settings = solar(t);
    const smooth = (old, n, rate = 7) => old + (n - old) * (1 - Math.exp(-dt * rate));
    U.wet.value = smooth(U.wet.value, weather === 'rain' ? 1 : 0);
    U.snow.value = smooth(U.snow.value, weather === 'snow' ? 1 : 0);
    U.cover.value = smooth(U.cover.value, { rain: 0.99, snow: 0.952, cloud: 0.77, clear: 0 }[weather]);
    U.day.value = settings.day;
    U.gold.value = settings.golden;
    U.minutes.value = minutes;
    U.sunRise.value = clamp((settings.alt + 0.053) / 0.092, 0, 1);
    let orbHeight = Math.max(-0.24, Math.atan(settings.y));
    U.orb.value.set(settings.x, orbHeight);
    const a = ((t > 12 ? t - 24 : t) * Math.PI) / 12;
    U.moon.value.set(0.202 * Math.sin(a), 0.294 * Math.cos(a));
    U.bulbs.value = smooth(U.bulbs.value, (lamp ?? lampAuto()) ? 1 : 0, 10);
    if (mark !== Math.floor(minutes)) {
      mark = Math.floor(minutes);
      $('digits').value = clock(minutes);
      $('time').value = mark;
      $('time').setAttribute('aria-valuetext', clock(minutes));
      $('expand').querySelector('span').textContent = clock(minutes);
      const dir = U.sun.value;
      dir.set(settings.x * 3.06, 0.175 + 0.98 * Math.max(0, settings.alt), -1).normalize();
      const target = new T.Vector3(0, 1.34, 2.69);
      sunCam.position.copy(target).addScaledVector(dir, 10);
      sunCam.lookAt(target);
      sunCam.updateMatrixWorld();
      U.sunMat.value.multiplyMatrices(sunCam.projectionMatrix, sunCam.matrixWorldInverse);
      renderer.setRenderTarget(atlas);
      renderer.render(shadowScene, sunCam);
      renderer.setRenderTarget(null);
    }
    const lit = String(lamp ?? lampAuto());
    if (
      $('lamp').getAttribute('aria-pressed') !== lit ||
      $('lamp').querySelector('em').textContent !== (lamp === null ? '自动' : '灯')
    ) {
      $('lamp').setAttribute('aria-pressed', lit);
      $('lamp').querySelector('em').textContent = lamp === null ? '自动' : '灯';
    }
    weatherFX();
  }
  // The control surface and the rendering loop share only the simulation state.
  let last = performance.now(),
    frames = 0,
    tick = last,
    fps = 0,
    num = 0;
  function frame(now) {
    if (now > last && now - last < 10.7) {
      requestAnimationFrame(frame);
      return;
    }
    const dt = clamp((now - last) / 1000, 0.0001, 0.08);
    last = now;
    U.tm.value += dt;
    walk(dt);
    camera.position.set(rig.x, rig.y, rig.z);
    camera.rotation.set(rig.tilt, -rig.yaw, 0, 'YXZ');
    updateTime(dt);
    renderer.render(scene, camera);
    if (shot) {
      shot = false;
      canvas.toBlob((blob) => {
        if (!blob) return;
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `夕凪-${clock(minutes).replace(':', '')}-${weather}.png`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 2500);
        tip('已拍照 · 不含界面');
      }, 'image/png');
    }
    frames++;
    num++;
    if (now - tick >= 650) {
      fps = Math.round((1000 * num) / (now - tick));
      num = 0;
      tick = now;
    }
    requestAnimationFrame(frame);
  }
  place(0);
  frame(last);
  $('load').hidden = true;
  tip(
    getComputedStyle(stick).display !== 'none'
      ? '摇杆移动 · 滑动环顾 · 右上角切换机位'
      : 'WASD 移动　·　拖动环顾　·　1–5 切换机位',
    6700,
  );
  window.room = {
    ready: true,
    status: () => ({
      ...rig,
      time: Math.floor(minutes),
      running,
      weather,
      lamp,
      day: U.day.value,
      light: U.bulbs.value,
      wet: U.wet.value,
      snow: U.snow.value,
      cover: U.cover.value,
      frames,
      fps,
      triangles,
      gl: gl.getError(),
      samples: gl.getParameter(gl.SAMPLES),
      renderer: gl.getExtension('WEBGL_debug_renderer_info')
        ? gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
        : 'WebGL2',
    }),
  };
}
boot().catch((e) => {
  console.error(e);
  $('load').hidden = false;
  $('load').querySelector('span').textContent = e.message;
});
