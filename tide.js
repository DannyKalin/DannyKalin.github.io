// Tide — overlapping slices of a refracting water surface.
(() => {
  const hero = document.querySelector('.hero');
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  hero.prepend(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const lime = getComputedStyle(hero).getPropertyValue('--accent').trim();
  const {sin, cos, exp, PI} = Math;
  const pointer = {x: 0, y: 0, tx: 0, ty: 0, strength: 0, target: 0};
  let width, height, visible = false, request = 0, last = 0, time = 0;

  function glow(x, y, w, h, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w, h);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, 'oklch(0% 0 0 / 0)');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = gradient;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  function draw(t) {
    const mobile = width < 720;
    const radius = Math.max(190, Math.min(380, width * .24));
    const depth = mobile ? height * .64 : height;
    const crest = .747 + .07 * sin(t * .42);
    const rise = .201 + .06 * sin(t * .74);
    const glint = .65 + .285 * sin(t * .62 + .5);
    const split = (.5 + .5 * sin(t * 1.24)) ** 3;
    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'lighter';
    glow(crest * width, (.51-rise)*depth, width*.41, depth*.43, 'oklch(72% 0.13 154)', .23);
    glow(width*.86, depth*.17, width*.33, depth*.39, 'oklch(78% 0.16 137)', .115);
    const slices = mobile ? 120 : 198;
    const steps = Math.ceil(width / 4);
    const columns = [];
    for (let i=0; i<=steps; i++) {
      const x = i / steps;
      const u = (x - crest) / .183;
      const surface = .51 + .056*sin(7*x-t*.43) - rise*exp(-u*u)
        + .012*sin(15*x+t*.61) + .003*sin(28*x-t*.8);
      const bend = .10*cos(6*x+t*.51) + .038*sin(12*x-t*.47);
      columns.push({x, surface, bend});
    }
    function trace(z, offset = 0) {
      ctx.beginPath();
      const near = Math.max(0, z);
      const spread = near * near * (mobile ? .32 : .43);
      for (const {x, surface, bend} of columns) {
        const phase = z*5 + x*11;
        const ripple = .008*sin(phase + .95*sin(13*x+z*3+t*.62) - t)
          + .002*sin(30*x-7*z+t+sin(16*x+6*z));
        let y = surface + z*bend + .11*z*z*z
          + spread*(.78 + .22*cos(5*x + t*.35))
          + z*.043*sin(phase + t*.6) + ripple*(1+Math.abs(z))
          + offset*(.6+.4*sin(17*x+t));
        const screenX = (x + (x-.52)*spread*.55)*width;
        if (pointer.strength > .001) {
          const dx = (screenX-pointer.x)/radius;
          const dy = (y*depth-pointer.y)/(radius*.82);
          const distance = dx*dx+dy*dy;
          y -= pointer.strength*.038*exp(-distance)*(1+.18*sin(distance*2-t*1.25));
        }
        ctx.lineTo(screenX, y*depth);
      }
      ctx.stroke();
    }
    const sea = ctx.createLinearGradient(0,0,width,0);
    sea.addColorStop(0, 'oklch(52% 0.082 204)');
    sea.addColorStop(.58, 'oklch(75% 0.13 170)');
    sea.addColorStop(.81, 'oklch(83% 0.16 134)');
    sea.addColorStop(1, 'oklch(61% 0.09 183)');
    ctx.strokeStyle = sea;
    for (let i=0; i<slices; i++) {
      const z = i*2/slices-1;
      ctx.globalAlpha = (.028 + .049*(1-Math.abs(z)) + .15*Math.max(0,z)**2) * (1-z*z);
      ctx.lineWidth = i%7 ? 1.15 : 3.4;
      trace(z);
    }
    const light = ctx.createLinearGradient((glint-.43)*width,0,(glint+.43)*width,0);
    light.addColorStop(0,'oklch(0% 0 0 / 0)');
    light.addColorStop(.5,lime);
    light.addColorStop(1,'oklch(0% 0 0 / 0)');
    ctx.strokeStyle = light;
    for (const [size,alpha] of [[36,.034],[14,.08],[5,.19],[1.6,.96]]) {
      ctx.globalAlpha = alpha;
      ctx.lineWidth = size;
      trace(0);
    }
    for (let i=1;i<=4;i++) {
      ctx.lineWidth = 1.3;
      ctx.globalAlpha = split*.72/i;
      trace(i*.058*split, -.022*i*split);
    }
    ctx.globalAlpha = 1;
    for (let i=1;i<=72;i++) {
      const x = (.5+.5*sin(i*321.7+t*.042));
      const y = (i*.618-t*.009)%1;
      glow(x*width,y*depth,1+i%3,1+i%3, 'oklch(90% 0.085 148)', .12+.12*sin(i+t));
    }
  }

  function tick(ms) {
    request = 0;
    if (ms-last >= 1000/32) {
      const dt = Math.min(64,ms-last)/1000;
      time += dt;
      last = ms;
      const follow = 1-exp(-dt/.18);
      pointer.x += (pointer.tx-pointer.x)*follow;
      pointer.y += (pointer.ty-pointer.y)*follow;
      pointer.strength += (pointer.target-pointer.strength)*(1-exp(-dt/.32));
      draw(time);
    }
    schedule();
  }
  function schedule() {
    if (request) cancelAnimationFrame(request);
    request = 0;
    if (motion.matches) {
      pointer.strength = 0;
      draw(0);
    } else if (visible && !document.hidden) request = requestAnimationFrame(tick);
  }
  function resize() {
    width = hero.clientWidth;
    height = hero.clientHeight;
    const scale = Math.min(devicePixelRatio, 1.5, 2300/width);
    canvas.width = Math.round(width*scale);
    canvas.height = Math.round(height*scale);
    ctx.setTransform(scale,0,0,scale,0,0);
    draw(time);
  }
  hero.addEventListener('pointermove', e => {
    const bounds = hero.getBoundingClientRect();
    pointer.tx = e.clientX-bounds.left;
    pointer.ty = e.clientY-bounds.top;
    if (pointer.strength < .001) {
      pointer.x = pointer.tx;
      pointer.y = pointer.ty;
    }
    pointer.target = 1;
  });
  for (const event of ['pointerleave','pointercancel','pointerup']) {
    hero.addEventListener(event, () => pointer.target = 0);
  }
  resize();
  new ResizeObserver(resize).observe(hero);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(hero);
  motion.addEventListener('change',schedule);
  document.addEventListener('visibilitychange',schedule);
})();
