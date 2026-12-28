// Portrait samples: original x, y, light intensity, glasses flag.
(() => {
  const hero = document.querySelector('.hero');
  const title = hero.querySelector('h1');
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  hero.prepend(canvas);
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const accent = getComputedStyle(hero).getPropertyValue('--accent').trim();
  const buckets = Array.from({length: 16}, () => []);
  const clamp = n => Math.min(1, Math.max(0, n));
  const {sin, cos, exp, sqrt} = Math;
  // Cross sections in photo coordinates relative to the eyes.
  // Each row gives height, half-width, depth and lateral center.
  const profile = [
    [-280, 35, 20, -6], [-230, 132, 105, -6], [-160, 170, 143, -5],
    [-65, 175, 155, -3], [30, 165, 150, 0], [130, 151, 145, 3],
    [180, 138, 139, 6], [220, 111, 130, 8], [260, 55, 107, 9]
  ];
  const focal = 1400;
  function maskDepth(x, y, rim) {
    if (rim) return 170 - .0014*x*x;
    const i = profile.findIndex(row => row[0] >= y);
    const end = i < 0 ? profile.length-1 : Math.max(1,i);
    const a = profile[end-1], b = profile[end];
    const t = clamp((y-a[0])/(b[0]-a[0]));
    const at = k => a[k]+t*(b[k]-a[k]);
    const side = Math.abs(x-at(3));
    const surface = at(2)*sqrt(clamp(1-(side/at(1))**2));
    const relief = (u,v,w,h) => exp(-(((side-u)/w)**2+((y-v)/h)**2));
    return surface + 43*relief(0,49,29,39) + 17*relief(0,0,20,60)
      - 16*relief(74,-14,40,25) + 12*relief(83,51,48,35)
      + 10*relief(0,119,63,29) + 13*relief(0,201,57,38);
  }
  // Stable thinning keeps the same dots across reloads.
  let seed = 7943;
  const random = () => (seed = Math.imul(seed,1664525)+1013904223 >>> 0)/4294967296;
  for (let i = 0; i < portraitSamples.length; i += 4) {
    const x = portraitSamples[i] - 812;
    const y = portraitSamples[i+1] - 760;
    const light = portraitSamples[i+2] / 255;
    const rim = portraitSamples[i+3];
    if (random() < (rim ? .12 : .34)) continue;
    // Keep a softly shaded patch of the original face inside the eye port.
    const inset = 1-(x/137)**2-((y-10)/92)**2;
    const visor = rim ? 0 : .72*clamp(inset*2.7);
    const jaw = 257 - .004*(x-9)**2;
    const head = y < 150 ? 1 : clamp((jaw+30-y)/36);
    const z = head ? maskDepth(x,y,rim) : 0;
    // Unproject once so the neutral pose matches the photographed dots.
    const factor = 1-z/focal;
    const bucket = rim ? 15 : Math.round(14 * light);
    buckets[bucket].push({
      visor, dx:0, dy:0, phase:random()*Math.PI*2, speed:1.2+random()*1.5,
      x, y, z, u:x*factor, v:y*factor, head, size:rim ? 1.24 : .74+light*1.65});
  }

  let scale, center, eyeLine, width, height, visible = false, frame = 0, last = 0;
  let aimX = 0, aimY = 0, yaw = 0, pitch = 0;
  let pointer = null, idleTime = 0, active = false;
  // Separate depth layers stay outside the portrait hit test.
  const ambient = [.15, .27, .42].map((alpha, layer) => ({
    alpha,
    dots: Array.from({length: 190-layer*60}, () => ({
      x: (random()-.5)*1040, y: random()*920-360,
      phase: random()*Math.PI*2, speed: .15+random()*.23,
      size: .62+layer*.26+random()*.55
    }))
  }));
  // Stagger the arrivals, keeping the existing portrait and star seeds intact.
  const introDuration = 2600;
  let elapsed = reduced.matches ? introDuration : 0;
  for (const group of buckets) {
    for (const dot of group) {
      dot.orbit = 180+660*sqrt(random());
      dot.arrival = 1500+random()*700;
      dot.delay = random()*400;
    }
  }
  // Half sections of the enduro shell, mirrored around the nose.
  // Rows specify height, outer radius and forward depth.
  const shell = [
    [-291,0,60],[-282,58,98],[-255,118,144],[-208,163,175],
    [-151,195,191],[-86,211,202],[14,207,202],[84,190,222],
    [145,163,251],[210,113,275],[264,75,279],[294,0,280]
  ];
  function section(rows, y, column = 1) {
    let i = 1;
    while (i < rows.length-1 && y > rows[i][0]) i++;
    const a = rows[i-1], b = rows[i];
    return a[column]+(b[column]-a[column])*clamp((y-a[0])/(b[0]-a[0]));
  }
  const peak = [[0,-213],[44,-210],[62,-198],[105,-190],[160,-153],[202,-98]];
  const opening = [[-93,0],[-84,122],[-70,183],[-10,182],[38,168],
                   [102,108],[128,80],[133,0]];
  const helmet = Array.from({length:16},()=>[]);
  function buildHelmet() {
    for (let row=0; row<168; row++) {
      const y = -290+row*3.48;
      const width = section(shell,y);
      for (let i=-60; i<=60; i++) {
        const x = (i+(row%2)*.5)*3.95;
        const a = Math.abs(x);
        if (a>width) continue;
        const edge = width-a;
        const lip = y-section(peak,a);
        const windowEdge = a-section(opening,y);
        const guard = y-110-Math.min(a*.65,32);
        const curve = sqrt(clamp(1-(a/width)**2));
        let z = section(shell,y,2)*curve;
        let light = .28+.52*curve;
        let lime = false;
        if (lip < 0) {
          // Raised peak, recessed intake slots and angled side ribs.
          z += 122*clamp(1+lip/85)*curve;
          if (a<29 && y>-258 && y<-222 && (y+260)%13<7) continue;
          if (Math.abs(a-36+lip*.48)<4 || Math.abs(lip+18)<3) light=.08;
          if (lip>-6 || edge<5 || Math.abs(a-43+lip*.48)<3) light=1;
        } else if (y<-93) {
          const brow = y+120-a*.095;
          light = .13+.45*clamp(1-lip/68);
          if (a<72 && y>-154+a*.31) light=.06;
          if (a>78 && a<193 && brow>-11 && brow<0) lime=true;
          if (lip<9) continue;
        } else if (windowEdge<0 && guard<0) {
          // Deep eye port with padded cheeks.
          const pad = a-(143-82*clamp((y-12)/108)**1.6);
          if (y>-24 && y<112 && pad>-10 && pad<8) {
            light=.62;
            z-=21;
          } else if (windowEdge>-7 || guard>-7) light=.62;
          else continue;
        } else {
          const spine = 37-(y-132)*.15;
          const vent = 115-(y-132)*.48;
          if (guard>10 && a<spine) lime=true;
          else if (guard>0 && a<vent) {
            if (Math.abs(a-spine)<4 || vent-a<4) light=.65;
            else if (row%3 || i%2) continue;
            else light=.18;
          } else if (y>58 && windowEdge>14 && edge>5 && a>vent+4) {
            lime=true;
            if (Math.abs(a-vent-16)<3 && y<212) continue;
          } else light=edge<5 ? .85 : .29;
        }
        if (random() > (lime ? .88 : .28+.68*light)) continue;
        const factor=1-z/focal;
        helmet[lime ? 15 : Math.round(14*light)].push({
          x,y,z,u:x*factor,v:y*factor,head:1,gear:true,
          phase:random()*Math.PI*2,speed:1+random(),dx:0,dy:0,
          size:lime ? 1.53 : .88+light*.85
        });
      }
    }
  }
  buildHelmet();
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.setAttribute('aria-label','Enduro helmet');
  toggle.setAttribute('aria-pressed','false');
  toggle.style.cssText = 'position:absolute;z-index:1;background:transparent;border:0;padding:0;cursor:pointer;outline-color:var(--accent);touch-action:manipulation';
  hero.append(toggle);
  const hint = document.createElement('button');
  hint.type = 'button';
  hint.className = 'portrait-hint';
  hint.innerHTML = '<span>Tap on the <span>glasses</span></span><svg aria-hidden="true" width="1" height="1"><path pathLength="1" fill="none" stroke="currentColor" stroke-opacity=".7"/><circle fill="currentColor" r="3"/></svg>';
  const label = hint.querySelector('span span');
  const line = hint.querySelector('path');
  const tip = hint.querySelector('circle');
  hint.onclick = () => toggle.click();
  hero.append(hint);
  function positionHint(large, x, y) {
    const compact = width < 960;
    const left = Math.max(16,center-scale*425-(compact ? 0 : 30));
    const top = eyeLine - (compact ? Math.min(scale*224,eyeLine-110) : scale*175);
    hint.style.left = left+'px';
    hint.style.top = top+'px';
    const dx = x-left;
    const dy = y-top-(compact ? 33.45 : 18.396);
    const bend = Math.max(12,dx-(dy-6)*.8);
    line.setAttribute('d','M'+dx+' '+dy+' L'+bend+' 6 H0');
    tip.setAttribute('cx',dx);
    tip.setAttribute('cy',dy);
    const word = large ? 'helmet' : 'glasses';
    if (label.textContent !== word) label.textContent = word;
  }
  let equipped = false, change = 0;
  toggle.addEventListener('click', () => {
    equipped = !equipped;
    toggle.setAttribute('aria-pressed',String(equipped));
    update();
  });
  const layers = buckets.concat(helmet);
  function drawAmbient() {
    ctx.fillStyle = 'oklch(95% 0.012 140)';
    for (const {alpha,dots} of ambient) {
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      for (const dot of dots) {
        const t = dot.phase + idleTime*dot.speed;
        const x = center + scale*(dot.x+138*sin(t));
        const y = eyeLine + scale*(dot.y+112*cos(t*.81));
        const r = dot.size*Math.max(.65,scale);
        ctx.moveTo(x+r,y);
        ctx.arc(x,y,r,0,Math.PI*2);
      }
      ctx.fill();
    }
  }
  function draw(now = 0, dt = 0) {
    // Test against projected anchors so displaced dots don't interrupt the hover.
    const hit = Math.max(6,12*scale);
    const forming = elapsed < introDuration;
    const swapping = change !== Number(equipped);
    const touching = !forming && !swapping && pointer && layers.some(group => group.some(dot =>
      (dot.gear ? equipped : !equipped || !dot.head) &&
      (dot.px-pointer.x)**2 + (dot.py-pointer.y)**2 < hit*hit));
    const reach = Math.max(84,175*scale);
    const drift = reach*.14;
    const ease = 1-exp(-dt/165);
    let moving = false;
    const cy = cos(yaw), sy = sin(yaw), cp = cos(pitch), sp = sin(pitch);
    ctx.clearRect(0,0,width,height);
    drawAmbient();
    toggle.hidden = forming;
    const large = change >= .5;
    const gearScale = width < 960 ? scale*.86 : scale;
    const targetScale = large ? gearScale : scale;
    const w = Math.max(100,targetScale*(large ? 410 : 334));
    const h = Math.max(44,targetScale*(large ? 575 : 117));
    const depth = large ? 185 : 165;
    hint.hidden = forming;
    hint.classList.toggle('revealed', !forming && !swapping);
    hint.disabled = swapping;
    if (!forming && !swapping) {
      positionHint(large,center+targetScale*(sy*100-(large ? 196 : 154)),
        eyeLine+targetScale*(sp*100-(large ? 80 : 30)));
    }
    toggle.style.width = w+'px';
    toggle.style.height = h+'px';
    toggle.style.left = (center+targetScale*(sy*depth-(large ? 0 : 7))-w/2)+'px';
    toggle.style.top = (eyeLine+targetScale*sp*depth-h/2)+'px';
    for (let layer=0; layer<layers.length; layer++) {
      if (layer>=16 && change===0) break;
      const k = layer%16;
      ctx.fillStyle = k===15 ? accent : 'oklch(98% 0.005 140)';
      ctx.globalAlpha = k===15 ? .97 : .17 + .83*k/14;
      ctx.beginPath();
      for (const dot of layers[layer]) {
        const replace = dot.gear || (dot.head > .05 && !dot.visor);
        const flight = !replace ? 0 : dot.gear ? 1-change : change;
        if (flight === 1) continue;
        const {x,y,z,u,v,head,size} = dot;
        let px = center + scale*x, py = eyeLine + scale*y;
        if (head && (yaw || pitch)) {
          const rx = u*cy + z*sy;
          const depth = z*cy - u*sy;
          const ry = v*cp + depth*sp;
          const perspective = focal/(focal-depth*cp+v*sp);
          px += scale*head*(rx*perspective-x);
          py += scale*head*(ry*perspective-y);
        }
        if (dot.visor && width < 960) {
          px += (center-px)*.14*change;
          py += (eyeLine-py)*.14*change;
        } else if (dot.gear && width < 960) {
          px = center + (px-center)*.86;
          py = eyeLine + (py-eyeLine)*.86;
        }
        dot.px = px;
        dot.py = py;
        let tx = 0, ty = 0;
        if (touching) {
          const ax = px-pointer.x, ay = py-pointer.y;
          const weight = clamp(1-(ax*ax+ay*ay)/(reach*reach))**2;
          if (weight) {
            const angle = dot.phase + now*.001*dot.speed;
            const strength = weight*(k===15 ? .48 : 1)*(dot.visor ? 1-change : 1);
            tx = strength*(ax*.28 + drift*cos(angle));
            ty = strength*(ay*.28 + drift*sin(angle));
          }
        }
        dot.dx += (tx-dot.dx)*ease;
        dot.dy += (ty-dot.dy)*ease;
        if (dot.dx*dot.dx+dot.dy*dot.dy > .0004) moving = true;
        else dot.dx = dot.dy = 0;
        // Independent, low-amplitude paths keep the silhouette steady.
        if (!reduced.matches) {
          const phase = idleTime*dot.speed;
          const radius = scale*(k === 15 ? .65 : 2.6);
          px += radius*sin(dot.phase+phase);
          py += radius*cos(dot.phase*2+phase*.79);
        }
        px += dot.dx;
        py += dot.dy;
        let growth = dot.visor ? 1-change*(1-dot.visor) : 1;
        if (flight>0) {
          // Two overlapping star fields share a reversible spiral transition.
          const t = clamp((flight-dot.phase*.026)/.78);
          const scatter = t*t*(3-2*t);
          const angle = dot.phase+scatter*1.35;
          const distance = scale*scatter*(240+dot.speed*175);
          px += distance*cos(angle);
          py += distance*sin(angle);
          growth = 1-scatter;
          if (growth<.025) continue;
        }
        if (forming) {
          // Spiral from a scattered star field into the live projected pose.
          const t = clamp((elapsed-dot.delay)/dot.arrival);
          const pull = t*t*(3-2*t);
          const angle = dot.phase + pull*1.12;
          const startX = center + scale*dot.orbit*cos(angle);
          const startY = eyeLine + scale*(105+dot.orbit*sin(angle));
          px += (startX-px)*(1-pull);
          py += (startY-py)*(1-pull);
          growth = .42+.58*pull;
        }
        const r = size*Math.max(scale,.42)*growth;
        ctx.moveTo(px+r,py);
        ctx.arc(px,py,r,0,Math.PI*2);
      }
      ctx.fill();
    }
    return swapping || forming || touching || moving;
  }
  function resize() {
    width = hero.clientWidth;
    height = hero.clientHeight;
    const ratio = Math.min(devicePixelRatio,2);
    canvas.width = width*ratio;
    canvas.height = height*ratio;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    const stacked = width < 960;
    const top = document.querySelector('header').offsetHeight;
    const available = stacked ? title.offsetTop-top : height-top;
    scale = Math.min(available/(stacked ? 630 : 835),width/(stacked ? 515 : 1120));
    center = stacked ? width*.51 : width/2 + Math.min(width*.257,392);
    eyeLine = top + available*(stacked ? .46 : .37);
    canvas.style.maskImage = stacked
      ? 'linear-gradient(black ' + (title.offsetTop-available*.27) + 'px, transparent ' + (title.offsetTop+8) + 'px)'
      : 'linear-gradient(transparent, black 5%, black 77%, transparent), linear-gradient(to right,transparent 35%,black 68%)';
    canvas.style.maskComposite = 'intersect';
    draw();
  }
  function tick(now) {
    if (reduced.matches) return update();
    frame = requestAnimationFrame(tick);
    if (!active && now-last < 1000/30-1) return;
    elapsed = Math.min(introDuration,elapsed+Math.max(0,now-last));
    const dt = Math.min(64,now-last);
    change = clamp(change + (equipped ? dt : -dt)/1650);
    const blend = 1-exp(-dt/125);
    last = now;
    idleTime += dt*.00032;
    yaw += (aimX-yaw)*blend;
    pitch += (aimY-pitch)*blend;
    if (Math.hypot(aimX-yaw,aimY-pitch) < .00025) {
      yaw = aimX;
      pitch = aimY;
    }
    active = draw(now,dt) || yaw !== aimX || pitch !== aimY;
  }
  function update() {
    if (reduced.matches || !visible || document.hidden) {
      if (reduced.matches) { elapsed = introDuration; change = Number(equipped); }
      cancelAnimationFrame(frame);
      frame = yaw = pitch = aimX = aimY = 0;
      pointer = null;
      draw(0,Infinity);
    } else if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  hero.addEventListener('pointermove', e => {
    if (reduced.matches || e.pointerType === 'touch') return;
    const bounds = hero.getBoundingClientRect();
    pointer = {x:e.clientX-bounds.left, y:e.clientY-bounds.top};
    aimX = .245*Math.tanh((e.clientX-bounds.left-center)/Math.max(160,width*.25));
    aimY = .15*Math.tanh((e.clientY-bounds.top-eyeLine)/(height*.35));
    update();
  });
  function reset(event) {
    if (event.pointerType === 'touch') return;
    pointer = null;
    aimX = aimY = 0;
    update();
  }
  hero.addEventListener('pointerleave', reset);
  hero.addEventListener('pointercancel', reset);
  window.addEventListener('blur', reset);
  let syncTilt = () => {};
  // Project gravity onto the screen axes, including landscape rotation.
  const orientation = window.DeviceOrientationEvent;
  if (window.isSecureContext && navigator.maxTouchPoints && orientation) {
    let needsTap = typeof orientation.requestPermission === 'function';
    let fallbackTimer;
    let neutral = null;
    const enable = document.createElement('button');
    enable.type = 'button';
    enable.className = 'portrait-tilt';
    enable.textContent = 'Enable tilt';
    enable.hidden = true;
    hero.append(enable);

    function tilt({beta, gamma}) {
      if (reduced.matches || pointer || !Number.isFinite(beta) || !Number.isFinite(gamma)) return;
      if (needsTap) {
        needsTap = false;
        clearTimeout(fallbackTimer);
        enable.hidden = true;
      }
      const rad = Math.PI/180;
      const angle = (screen.orientation?.angle ?? window.orientation ?? 0)*rad;
      const x = sin(gamma*rad)*cos(beta*rad);
      const y = sin(beta*rad);
      const z = cos(gamma*rad)*cos(beta*rad);
      const side = x*cos(angle)+y*sin(angle);
      const up = y*cos(angle)-x*sin(angle);
      const lean = Math.atan2(up,z);
      if (!neutral || neutral.angle !== angle) neutral = {angle,side,lean};
      const delta = lean-neutral.lean;
      const smooth = n => Math.tanh(Math.sign(n)*Math.max(0,Math.abs(n)-.012)*3.6);
      aimX = .245*smooth(side-neutral.side);
      aimY = .15*smooth(Math.atan2(sin(delta),cos(delta)));
    }
    syncTilt = () => {
      const ready = visible && !document.hidden && !reduced.matches;
      clearTimeout(fallbackTimer);
      enable.hidden = true;
      neutral = null;
      window.removeEventListener('deviceorientation',tilt);
      if (!ready) return;
      // Some browsers expose requestPermission even when motion data is already available.
      window.addEventListener('deviceorientation',tilt);
      if (needsTap) fallbackTimer = setTimeout(() => { enable.hidden = false; }, 750);
    };
    enable.onclick = async () => {
      enable.disabled = true;
      let allowed = false;
      try {
        allowed = await orientation.requestPermission() === 'granted';
      } catch {
        allowed = false;
      }
      if (allowed) needsTap = false;
      else enable.textContent = 'Tilt unavailable';
      if (!needsTap) syncTilt();
    };
    reduced.addEventListener('change',syncTilt);
    document.addEventListener('visibilitychange',syncTilt);
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncTilt();
    update();
  }).observe(hero);
  const observer = new ResizeObserver(resize);
  observer.observe(hero);
  observer.observe(title);
  document.fonts.ready.then(resize);
  reduced.addEventListener('change',update);
  document.addEventListener('visibilitychange',update);
  resize();
})();
