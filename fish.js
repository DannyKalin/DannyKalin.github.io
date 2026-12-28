// Decorative cursor companion. Drop a local clip on About for a session preview.
(() => {
  const zone = document.querySelector('main');
  const start = zone.querySelector('.history');
  const video = document.createElement('video');
  const clip = document.createElement('canvas');
  clip.width = 408;
  clip.height = 360;
  const surface = clip.getContext('2d');
  surface.scale(2, 2);
  clip.className = 'curious-fish';
  clip.setAttribute('aria-hidden', 'true');
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.src = 'assets/fish.mp4';
  video.disablePictureInPicture = true;
  const glow = document.createElement('canvas');
  glow.width = glow.height = 48;
  glow.className = 'curious-fish fish-glow';
  glow.setAttribute('aria-hidden', 'true');
  const light = glow.getContext('2d');
  document.body.append(glow, clip);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let localURL;
  let active = false;
  let lighting = 0;
  // Silhouette samples every five frames in a 204 by 180 reference space.
  // Crown, brow, forehead, cheek, upper lip, mouth, chin and gill.
  const outlines = [
    [89,0, 49,36, 11,51, 12,78, 32,98, 30,118, 49,126, 38,135, 47,152, 72,149, 122,123],
    [92,0, 53,32, 16,46, 22,78, 36,94, 34,115, 51,122, 40,131, 46,146, 70,145, 125,122],
    [83,0, 56,21, 14,34, 20,67, 33,82, 31,104, 49,113, 35,119, 43,134, 70,136, 124,115],
    [82,0, 55,19, 16,29, 21,59, 34,80, 32,101, 51,111, 38,120, 45,134, 71,133, 119,111],
    [96,0, 61,24, 21,36, 27,65, 41,85, 39,108, 61,117, 44,124, 52,142, 79,141, 132,117],
    [99,0, 72,29, 24,47, 29,75, 45,92, 40,115, 60,124, 49,133, 57,149, 82,148, 143,123],
    [120,0, 79,31, 26,48, 29,83, 49,104, 47,128, 68,137, 54,144, 64,161, 90,160, 158,132],
    [122,0, 82,38, 23,66, 29,95, 49,114, 45,138, 64,148, 54,154, 62,169, 90,168, 169,142],
    [122,0, 85,38, 18,65, 26,97, 47,114, 43,138, 63,147, 53,154, 61,170, 90,168, 171,142]
  ];
  function drawFish() {
    surface.clearRect(0,0,204,180);
    if (localURL) {
      surface.drawImage(video,0,0,204,180);
      return;
    }
    const frame = video.currentTime * 25;
    const phase = Math.min(frame, Math.max(0,80-frame)) / 5;
    const index = Math.min(7, Math.floor(phase));
    const points = outlines[index].map((v,i) => v + (outlines[index+1][i]-v)*(phase-index));
    const [cx,cy,bx,by,fx,fy,ax,ay,x,y,lx,ly,mx,my,jx,jy,kx,ky,ux,uy,gx,gy] = points;
    surface.save();
    surface.beginPath();
    surface.moveTo(cx,cy);
    surface.quadraticCurveTo(bx+12,by-6,bx,by);
    surface.bezierCurveTo(bx-19,by+10,fx-7,fy-2,ax,ay);
    surface.quadraticCurveTo(ax+3,ay+9,x,y);
    surface.lineTo(lx,ly-5);
    surface.quadraticCurveTo(lx,ly+2,mx,my);
    surface.quadraticCurveTo(jx-10,jy-4,kx,ky-3);
    surface.quadraticCurveTo(kx+4,ky+1,ux,uy-2);
    surface.bezierCurveTo(ux+16,uy-5,gx-14,gy+9,gx,gy-5);
    surface.lineTo(204,gy-40);
    surface.lineTo(204,0);
    surface.clip();
    surface.drawImage(video,0,0,204,180);
    surface.restore();
    surface.save();
    surface.globalCompositeOperation = 'destination-in';
    const fade = surface.createRadialGradient(x+22,y-8,39,x+22,y-8,92);
    fade.addColorStop(0,'black');
    fade.addColorStop(1,'transparent');
    surface.fillStyle = fade;
    surface.fillRect(0,0,204,180);
    const top = surface.createLinearGradient(0,0,0,34);
    top.addColorStop(0,'transparent');
    top.addColorStop(1,'black');
    surface.fillStyle = top;
    surface.fillRect(0,0,204,180);
    surface.restore();
  }
  function illuminate() {
    lighting = 0;
    if (!active || !light || video.readyState < 2) return;
    drawFish();
    light.clearRect(0,0,48,48);
    light.drawImage(clip,0,0,48,48);
    glow.classList.add('show');
    if (!reduced.matches && !video.paused) {
      lighting = window.setTimeout(illuminate, 32);
    }
  }
  function refreshLight() {
    clearTimeout(lighting);
    illuminate();
  }
  video.addEventListener('playing', refreshLight);
  video.addEventListener('loadeddata', refreshLight);
  let point;
  let heading = 1;
  let turningPoint;
  let fish, target, frame = 0, last = 0;
  function swim(now) {
    frame = 0;
    const dt = Math.max(0, Math.min(now - last, 80)) / 1000;
    last = now;
    const decay = Math.exp(-10 * dt);
    for (const axis of ['x', 'y']) {
      const gap = fish[axis] - target[axis];
      const velocity = 'v' + axis;
      const step = (fish[velocity] + 10 * gap) * dt;
      fish[axis] = target[axis] + (gap + step) * decay;
      fish[velocity] = (fish[velocity] - 10 * step) * decay;
    }
    // Measure pointer motion independently of the side switch and viewport clamps.
    const dx = point.x - fish.cursorX;
    const dy = point.y - fish.cursorY;
    const followRate = 1 - Math.exp(-dt / .12);
    fish.cursorX += dx * followRate;
    fish.cursorY += dy * followRate;
    const pitch = Math.max(-45, Math.min(45, Math.atan2(dy, Math.abs(dx) + 22) * 180 / Math.PI));
    fish.pitch += (pitch - fish.pitch) * (1 - Math.exp(-dt / .085));
    const settled = reduced.matches ||
      Math.hypot(fish.x-target.x, fish.y-target.y, fish.vx/10, fish.vy/10, dx, dy, fish.pitch) < .25;
    if (settled) fish = restingFish();
    else frame = requestAnimationFrame(swim);
    const facing = heading > 0 ? '-1 1' : '1 1';
    const angle = heading * fish.pitch;
    for (const layer of [glow, clip]) {
      layer.style.left = fish.x + 'px';
      layer.style.top = fish.y + 'px';
      layer.style.scale = facing;
      layer.style.rotate = angle + 'deg';
    }
  }
  function restingFish() {
    return {...target, vx:0, vy:0, cursorX:point.x, cursorY:point.y, pitch:0};
  }
  function hide() {
    active = false;
    clearTimeout(lighting);
    glow.classList.remove('show');
    cancelAnimationFrame(frame);
    frame = 0;
    fish = null;
    clip.classList.remove('show');
    video.pause();
  }
  function position() {
    if (!point || !active) return;
    const {x, y} = point;
    const width = clip.offsetWidth;
    const height = clip.offsetHeight;
    target = {
      x: Math.max(0, Math.min(innerWidth-width, heading > 0 ? x - width - 18 : x + 18)),
      y: Math.max(10, Math.min(innerHeight-height-10, y-height/2))
    };
    if (!fish) fish = {...restingFish(),
      x: Math.max(0, Math.min(innerWidth-width, target.x - heading * 72))};
    if (!frame) {
      last = performance.now();
      swim(last);
    }
    if (video.readyState >= 2) clip.classList.add('show');
  }
  function play() {
    refreshLight();
    if (!reduced.matches) video.play().catch(() => {});
  }
  function follow(e) {
    if (e.pointerType === 'touch') return;
    if (e.clientY < start.getBoundingClientRect().top) {
      if (active) hide();
      return;
    }
    // Keep the last heading during vertical motion and ignore small hand tremors.
    if (!active) {
      turningPoint = e.clientX;
      if (e.movementX) heading = Math.sign(e.movementX);
    } else {
      const travel = (e.clientX - turningPoint) * heading;
      if (travel <= -10) heading *= -1;
      if (travel > 0 || travel <= -10) turningPoint = e.clientX;
    }
    point = {x:e.clientX, y:e.clientY};
    if (!active) {
      active = true;
      play();
    }
    position();
  }
  video.addEventListener('loadeddata', position);
  video.addEventListener('error', hide);
  zone.addEventListener('pointermove', follow);
  zone.addEventListener('pointerleave', hide);
  window.addEventListener('blur', hide);
  window.addEventListener('resize', hide);
  window.addEventListener('scroll', () => {
    if (active && (point.y < start.getBoundingClientRect().top ||
        !zone.contains(document.elementFromPoint(point.x,point.y)))) hide();
  }, {passive:true});
  reduced.onchange = () => {
    if (reduced.matches) video.pause();
    else if (active) play();
  };
  const dropZone = document.querySelector('#about');
  dropZone.addEventListener('dragover', e => {
    if (e.dataTransfer.types.includes('Files')) e.preventDefault();
  });
  dropZone.addEventListener('drop', e => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (!file?.type.startsWith('video/')) return;
    if (localURL) URL.revokeObjectURL(localURL);
    localURL = URL.createObjectURL(file);
    hide();
    video.src = localURL;
    follow(e);
  });
})();
