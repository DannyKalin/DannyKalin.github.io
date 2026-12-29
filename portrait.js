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
  // Coordinates use the same camera and eye line as the portrait.
  const scuba = Array.from({length:16}, () => []);
  function diveDot(x,y,z,tone,size,head=1) {
    const factor = 1-z/focal;
    scuba[tone].push({x,y,z,u:x*factor,v:y*factor,head,size,gear:true,
      phase:random()*Math.PI*2,speed:1+random(),dx:0,dy:0});
  }

  // Neoprene hood, cheek openings and the molded nose pocket.
  // The hood sits inside the mask straps and follows the jaw down to the chin.
  const jawline = [[-70,164],[0,162],[55,155],[100,143],
    [139,127],[173,104],[203,76],[222,48],[230,0]];
  for (let y=-234; y<230; y+=4) {
    const crown = Math.min(0,y+70)/165;
    const radius = y < -70 ? 164*sqrt(1-crown*crown) : section(jawline,y);
    for (let x=-radius; x<radius; x+=4) {
      const side = Math.abs(x);
      const edge = radius-side;
      const depth = 158*sqrt(clamp(1-crown*crown-(x/164)**2));
      const seam = Math.abs(y+175-.0027*x*x)<2.5;
      const brow = -104-.0006*x*x;
      if (y<brow || edge<16) {
        if (random()<.42 || edge<4 || seam) {
          diveDot(x+random(),y+random(),depth,edge<5 || seam ? 10 : 2+Math.floor(random()*4),1.4);
        }
      } else if (y>75 && y<181 && side>72 && random()<.48) {
        diveDot(x,y,depth,5,1.3);
      } else if (y>-28 && y<96 && side<(y+34)*.6) {
        diveDot(x,y,211-side*.65,side<5 ? 9 : 2,1.1);
      }
    }
  }

  // Sweep a rounded rim from the bridge around each half of the single lens.
  const rimPath = [[0,-96],[50,-102],[121,-116],[151,-110],[178,-57],
    [165,23],[150,48],[99,78],[73,68],[23,-21],[0,-36]];
  for (const sign of [-1,1]) {
    for (let i=0;i<rimPath.length-1;i++) {
      const a=rimPath[Math.max(0,i-1)], b=rimPath[i], c=rimPath[i+1], d=rimPath[Math.min(i+2,rimPath.length-1)];
      const steps=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/3.6);
      for (let j=0;j<steps;j++) {
        const t=j/steps;
        const [x,y]=b.map((v,k)=>v+.5*t*(c[k]-a[k]+t*(2*a[k]-5*v+4*c[k]-d[k]+t*(3*(v-c[k])+d[k]-a[k]))));
        const z=211-.0023*x*x;
        diveDot(sign*x,y,z,15,1.8);
        diveDot(sign*x*.98,y*.96,z+3,15,1.3);
        diveDot(sign*x*1.04,y*1.08,z-10,7,1.2);
      }
    }
    for (let x=179;x<198;x+=4) for(let y=-55;y<-17;y+=4)
      diveDot(sign*x,y,130-(x-179)*4, y<-49 || x>193 ? 15 : 5,1.45);
  }

  // Second stage with a raised metal bezel, purge valve and hose couplings.
  for (const r of [17,21,28,49,56,60,64,69]) {
    const count=Math.ceil(2*Math.PI*r/4);
    for(let i=0;i<count;i++) {
      const angle=i*2*Math.PI/count;
      const tone=r===21 || (r===60 && i%18<3) ? 15 : r===49 ? 5 : Math.round(10-4*sin(angle));
      diveDot(r*cos(angle),170+r*sin(angle),278-r*.72,tone,1.55);
    }
  }
  for(let x=-143;x<=98;x+=4) for(let y=-14;y<=14;y+=4) {
    if(Math.abs(x)>68) diveDot(x,166+y,209+sqrt(196-y*y),x%12===1 || y<-8 ? 13 : 6,1.5);
  }
  for(let i=0;i<=150;i++) {
    const t=i/150;
    const x=-143-90*sin(t*Math.PI*.92);
    const y=166-150*t+51*sin(2*Math.PI*t);
    for(const offset of [-6,0,6])
      diveDot(x+offset*sin(t*Math.PI),y+offset*cos(t*Math.PI),206-236*t,offset===-6 ? 9 : 4,1.5,1-t);
  }

  const breathInterval = 4500;
  const bubbles = Array.from({length:22}, (_,i) => {
    const radius = 4+random()**2*14;
    const count = Math.ceil(radius*1.8);
    return {
      side:i%2 ? 1 : -1, delay:i*33, radius,
      spread:130+random()*112, phase:random()*Math.PI*2,
      lifetime:2250+random()*500,
      particles:Array.from({length:count}, (_,j) => ({
        angle:j*2*Math.PI/count,
        drift:random()*86-43, lift:random()*68, lag:random()*.09
      }))
    };
  });

  function drawBubbles(time) {
    const cycle = Math.floor(time/breathInterval);
    ctx.fillStyle = 'oklch(94% .04 210)';
    for (const bubble of bubbles) {
      const age = time%breathInterval-bubble.delay;
      if (age<0 || age>bubble.lifetime+16) continue;
      if (bubble.birth !== cycle) {
        bubble.birth = cycle;
        bubble.x = bubble.side*56+sin(yaw)*253;
        bubble.y = 159+sin(pitch)*253;
      }
      // Sample the recent path of each dot for a short, directional blur.
      for (let sample=3; sample>=0; sample--) {
        const t = clamp((age-sample*5)/bubble.lifetime);
        const phase = 12*t+bubble.phase;
        const x = bubble.x+bubble.side*bubble.spread*(1-exp(-6*t))+17*sin(phase);
        const y = bubble.y-340*t-100*t*t;
        const radius = bubble.radius*(.65+t);
        ctx.globalAlpha = (sample===0 ? .74 : .24/sample)*clamp(t*16)*clamp((1-t)*5);
        ctx.beginPath();
        for (const {angle,drift,lift,lag} of bubble.particles) {
          const release = clamp((t-.58-lag)/.32);
          const collapse = clamp(release*3);
          const scatter = release*release;
          const ripple = 1+.17*sin(3*angle+phase)+.09*cos(5*angle-phase);
          const r = radius*ripple*(1-.82*collapse);
          const dx = r*cos(angle)+scatter*drift;
          const dy = r*(sin(angle)*(.81+.13*sin(phase))+.2*cos(angle)*cos(phase))-scatter*lift;
          const px = center+scale*(x+dx);
          const py = eyeLine+scale*(y+dy);
          const size = Math.max(.6,scale*(1.28-.55*sin(angle)))*(1-.32*release);
          ctx.moveTo(px+size,py);
          ctx.arc(px,py,size,0,Math.PI*2);
        }
        ctx.fill();
      }
    }
  }
  // A separate layer lets the shark cross the full hero beyond the portrait fade.
  const ocean = document.createElement('canvas');
  ocean.setAttribute('aria-hidden','true');
  hero.prepend(ocean);
  const water = ocean.getContext('2d');
  const shark = [];
  function buildShark() {
    // Length, vertical radius, lateral radius and spine height.
    const body = [[0,1,1,-2],[18,11,14,-4],[46,22,22,-2],[90,30,29,0],
      [136,31,28,0],[185,25,23,1],[245,14,13,2],[286,7,6,0],[305,5,4,-4]];
    for (let x=1; x<305; x+=3) {
      const height = section(body,x);
      const depth = section(body,x,2);
      const count = Math.ceil(1.7*height);
      for (let i=0;i<count;i++) {
        const angle = (i+random())*2*Math.PI/count;
        const y = section(body,x,3)+height*sin(angle);
        const z = depth*cos(angle);
        if (x>58 && x<86 && Math.abs(y)<14 && (x-58)%6===0) continue;
        if (x<52 && y>3 && y<7) continue;
        shark.push([x+random()*2,y,z, .35+.5*sin(angle)**2]);
      }
    }
    function fin(a,b,c) {
      const length = (p,q) => Math.hypot(...p.map((v,i)=>v-q[i]));
      // Sample the triangle uniformly, with a sparse highlight along each edge.
      const count = Math.ceil(length(a,b)*Math.max(length(a,c),length(b,c))/48);
      for (let i=0;i<count;i++) {
        const t = sqrt(random());
        const u = random();
        const point = a.map((v,k)=>c[k]*(1-t)+t*(v*(1-u)+b[k]*u));
        shark.push([...point,.4+.35*random()]);
      }
      for (const base of [a,b]) {
        const steps = length(base,c)/6;
        for (let i=0;i<steps;i++) {
          const t = (i+random()*.7)/steps;
          const point = base.map((v,k)=>v+(c[k]-v)*t+random()*1.6-.8);
          shark.push([...point,.84]);
        }
      }
    }
    fin([102,-25,0],[156,-23,0],[150,-79,0]);
    fin([232,-11,0],[256,-10,0],[253,-26,0]);
    fin([290,4,0],[314,1,0],[352,-72,0]);
    fin([293,-5,0],[316,-6,0],[338,43,0]);
    for(const side of [-1,1]) {
      fin([82,9,side*24],[126,14,side*21],[164,36,side*96]);
      fin([205,13,side*9],[231,10,side*8],[239,25,side*26]);
      shark.push([35,-5,side*20,1.8]);
    }
    for (const point of shark) {
      point.push({phase:random()*Math.PI*2, lag:random()*.07,
        spread:30+random()*125, dx:0, dy:0});
    }
  }

  let swim;
  // Alternate broad climbs, dives and bends, with new control points each pass.
  const routes = [
    [.88,.76,.14,.08], [.1,.24,.92,.82],
    [.15,1.12,.87,.12], [.87,-.08,.14,.94],
    [.32,-.15,1.18,.44], [.69,1.15,-.16,.52]
  ];
  let remaining = [];
  let lastRoute;
  function nextPass(delay) {
    if (!remaining.length) remaining = routes.slice();
    const choices = remaining.filter(route => route !== lastRoute);
    lastRoute = choices[Math.floor(Math.random()*choices.length)];
    remaining.splice(remaining.indexOf(lastRoute),1);
    return {
      fromLeft:Math.random() < 1/3,
      time:-delay, duration:11000+Math.random()*7000,
      heights:lastRoute.map(value=>value+(Math.random()-.5)*.24),
      phase:Math.random()*Math.PI*2, speed:1.9+Math.random()*.95,
      approach:.68+Math.random()*.38, turnAt:.42+Math.random()*.21,
      yaw:.48+Math.random()*.49, pace:(Math.random()-.5)*.72,
      dissolve:.66+Math.random()*.08
    };
  }
  function drawShark(dt) {
    if (!swim) return;
    water.clearRect(0,0,width,height);
    if (stage!==2 || reduced.matches) {
      swim = null;
      return;
    }
    if (Number.isFinite(dt)) swim.time += dt;
    if (swim.time<0) return;
    if (swim.time>=swim.duration) {
      swim = nextPass(4000);
      return;
    }
    if (!shark.length) buildShark();
    const t = swim.time/swim.duration;
    const compact = width<960;
    const length = Math.min(width*.55,540,height*.65);
    const cycle = 2*Math.PI;
    const travel = t+swim.pace*(sin(cycle*t+swim.phase)-sin(swim.phase))/cycle;
    const retreat = clamp((travel-swim.turnAt)/(1-swim.turnAt));
    const far = retreat*retreat*(3-2*retreat);
    const approach = swim.approach+.16*sin(Math.PI*travel);
    const size = length/352*approach/(1+1.6*far);
    const distance = width+length*(swim.approach*.5+.2);
    const x = width+length*.5*swim.approach-travel*distance;
    // Follow the tangent of the cubic path so the nose leads each change in depth.
    const [a,b,c,d] = swim.heights;
    const u = 1-travel;
    const level = a*u**3+3*b*u*u*travel+3*c*u*travel**2+d*travel**3;
    const slope = 3*((b-a)*u*u+2*(c-b)*u*travel+(d-c)*travel**2);
    const span = compact ? eyeLine*.58 : height*.39;
    const y = (compact ? eyeLine*.29 : height*.14)+span*level;
    const pitch = Math.atan(-slope*span/distance);
    const turn = .18*sin(swim.phase+travel*5)-swim.yaw*sin(Math.PI*retreat);
    const beat = swim.phase+swim.time*.001*swim.speed;
    water.save();
    // Occlude the distant points behind the hood, neck and shoulders.
    water.beginPath();
    water.rect(0,0,width,height);
    water.moveTo(center-169*scale,eyeLine-65*scale);
    water.bezierCurveTo(center-169*scale,eyeLine-292*scale,center+169*scale,eyeLine-292*scale,center+169*scale,eyeLine-65*scale);
    for(const [u,v] of [[165,56],[120,180],[450,350],[490,700],[-490,700],[-450,350],[-120,180],[-165,56]]) {
      water.lineTo(center+u*scale,eyeLine+v*scale);
    }
    water.closePath();
    water.clip('evenodd');
    water.fillStyle='oklch(90% .045 215)';
    const ease = 1-exp(-Math.min(dt,64)/105);
    const reach = Math.min(115,length*.29);
    for(const [u,v,w,light,dot] of shark) {
      const tail = u/352;
      const wave = beat-tail*5;
      const sway = 62*tail**2.5*sin(wave);
      const localX = u-176-w*.32*tail*cos(wave);
      const localZ = w+sway;
      const depth = localZ*cos(turn)-localX*sin(turn);
      const projection = size*850/(850-depth);
      const release = clamp((travel-swim.dissolve-dot.lag)/(.92-swim.dissolve));
      const collapse = 1-.66*clamp(release*3);
      const scatter = size*dot.spread*release**2;
      const horizontal = localX*cos(turn)+localZ*sin(turn);
      const vertical = v+localZ*.22;
      let px = x+projection*(horizontal*cos(pitch)-vertical*sin(pitch))*collapse+scatter*cos(dot.phase);
      if (swim.fromLeft) px = width-px;
      let py = y+projection*(horizontal*sin(pitch)+vertical*cos(pitch))*collapse+scatter*(sin(dot.phase)-.45);
      let dx = 0, dy = 0;
      if (pointer) {
        const ax = px-pointer.x, ay = py-pointer.y;
        const force = clamp(1-(ax*ax+ay*ay)/(reach*reach))**2;
        dx = force*(ax*.52+reach*.22*cos(dot.phase+beat));
        dy = force*(ay*.52+reach*.22*sin(dot.phase+beat));
      }
      dot.dx += (dx-dot.dx)*ease;
      dot.dy += (dy-dot.dy)*ease;
      px += dot.dx;
      py += dot.dy;
      const radius = Math.max(.54,projection*.97)*(light>1 ? 1.8 : 1);
      const fade = (1-.76*far)*(1-release**2);
      water.globalAlpha = Math.min(1,light*(w<0 ? .38 : 1))*fade;
      water.beginPath();
      water.arc(px,py,radius,0,Math.PI*2);
      water.fill();
    }
    water.restore();
  }
  const toggle = document.createElement('button');
  toggle.type = 'button';
  const stages = ['glasses','helmet','diving mask'];
  const description = hero.querySelector('p');
  const descriptions = [
    description.textContent,
    'Riding my touring enduro bike takes me into other people’s worlds. It shapes how I design for everyone, from someone trying an app for the first time to an IT specialist who uses it every day.',
    'I’m a scuba diving instructor and cave diver. Teaching people to dive has shaped how I mentor designers. I break complex skills into manageable steps and help people trust their judgment under pressure.'
  ];
  // Reserve the tallest caption at the current width to keep the heading anchored.
  const captions = descriptions.map(text => {
    const span = document.createElement('span');
    span.textContent = text;
    span.setAttribute('aria-hidden','true');
    return span;
  });
  const currentCopy = document.createElement('span');
  currentCopy.textContent = descriptions[0];
  description.replaceChildren(...captions,currentCopy);
  let stage = 0, previous = 0, progress = 1, breathTime = 0;
  toggle.setAttribute('aria-label','Tap on the glasses');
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
  function positionHint(x, y) {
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
    const word = stages[stage];
    if (label.textContent !== word) label.textContent = word;
  }
  toggle.addEventListener('click', () => {
    if (progress < 1) return;
    previous = stage;
    stage = (stage+1)%stages.length;
    currentCopy.textContent = descriptions[stage];
    if (!reduced.matches) {
      currentCopy.animate([
        {opacity:0, transform:'translateY(12px)'},
        {opacity:1, transform:'translateY(0)'}
      ], {duration:560, easing:'cubic-bezier(.22,1,.36,1)'});
    }
    progress = 0;
    if (stage===2 && !reduced.matches) swim = nextPass(3000);
    breathTime = 0;
    for (const bubble of bubbles) bubble.birth = -1;
    toggle.setAttribute('aria-label','Tap on the '+stages[stage]);
    update();
  });
  const layers = buckets.concat(helmet,scuba);
  const diveAccent = 'oklch(73% .19 38)';
  let tunnelTime = 0;
  function drawTunnel(intensity) {
    const originX = center + scale*110*sin(yaw);
    const originY = eyeLine + scale*(28+100*sin(pitch));
    for (const {alpha,dots} of ambient) {
      ctx.fillStyle = alpha > .4 ? 'oklch(97% .025 130)' : 'oklch(88% .045 220)';
      ctx.globalAlpha = intensity*alpha*1.45;
      ctx.beginPath();
      for (const dot of dots) {
        // Stars recede toward the helmet with their tails facing outward.
        const depth = (dot.y/920+1+tunnelTime*(.48+dot.speed))%1;
        const radius = scale*195/(depth+.12);
        const length = radius*intensity*.044/(depth+.12);
        const halfWidth = dot.size*Math.max(.55,scale)*clamp((1-depth)*3)*clamp(depth*12);
        const dx = cos(dot.phase), dy = sin(dot.phase);
        const x = originX+radius*dx, y = originY+radius*dy;
        ctx.moveTo(x+length*dx,y+length*dy);
        ctx.lineTo(x-halfWidth*dy,y+halfWidth*dx);
        ctx.lineTo(x+halfWidth*dy,y-halfWidth*dx);
        ctx.closePath();
      }
      ctx.fill();
    }
  }
  function drawAmbient(intensity) {
    if (intensity>0) drawTunnel(intensity);
    if (intensity===1) return;
    ctx.fillStyle = 'oklch(95% 0.012 140)';
    for (const {alpha,dots} of ambient) {
      ctx.globalAlpha = alpha*(1-intensity);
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
    const swapping = progress < 1;
    const weight = index => (index===stage ? progress : 0)+(index===previous ? 1-progress : 0);
    const change = 1-weight(0);
    const diving = stage===2;
    const touching = !forming && !swapping && pointer && layers.some((group,index) => group.some(dot =>
      (Math.floor(index/16)===stage || (!dot.gear && (!dot.head || dot.visor))) &&
      (dot.px-pointer.x)**2 + (dot.py-pointer.y)**2 < hit*hit));
    const reach = Math.max(84,175*scale);
    const drift = reach*.14;
    const ease = 1-exp(-dt/165);
    let moving = false;
    const cy = cos(yaw), sy = sin(yaw), cp = cos(pitch), sp = sin(pitch);
    ctx.clearRect(0,0,width,height);
    const helmetWeight = reduced.matches ? 0 : weight(1);
    const intensity = helmetWeight*helmetWeight*(3-2*helmetWeight);
    if (intensity && Number.isFinite(dt)) tunnelTime += dt*.001*intensity;
    drawShark(dt);
    drawAmbient(intensity);
    toggle.hidden = forming;
    const large = stage===1;
    const gearScale = width < 960 ? scale*.86 : scale;
    const targetScale = large ? gearScale : scale;
    const w = Math.max(100,targetScale*(large ? 410 : diving ? 380 : 334));
    const h = Math.max(44,targetScale*(large ? 575 : diving ? 355 : 117));
    const depth = large ? 185 : diving ? 212 : 165;
    hint.hidden = forming;
    hint.classList.toggle('revealed', !forming && !swapping);
    hint.disabled = swapping;
    if (!forming && !swapping) {
      positionHint(center+targetScale*(sy*100-(large ? 196 : diving ? 184 : 154)),
        eyeLine+targetScale*(sp*100-(large ? 80 : 30)));
    }
    toggle.style.width = w+'px';
    toggle.style.height = h+'px';
    toggle.style.left = (center+targetScale*(sy*depth-(large ? 0 : 7))-w/2)+'px';
    toggle.style.top = (eyeLine+targetScale*(sp*depth+(diving ? 60 : 0))-h/2)+'px';
    for (let layer=0; layer<layers.length; layer++) {
      const group = Math.floor(layer/16);
      const opacity = weight(group);
      if (group && !opacity) continue;
      const k = layer%16;
      ctx.fillStyle = k===15 ? (group===2 ? diveAccent : accent) : 'oklch(98% 0.005 140)';
      ctx.globalAlpha = k===15 ? .97 : .17 + .83*k/14;
      ctx.beginPath();
      for (const dot of layers[layer]) {
        const replace = dot.gear || (dot.head > .05 && !dot.visor);
        const flight = !replace ? 0 : dot.gear ? 1-opacity : change;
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
          px += (center-px)*.14*weight(1);
          py += (eyeLine-py)*.14*weight(1);
        } else if (group===1 && width < 960) {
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
            const strength = weight*(k===15 ? .48 : 1);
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
        if (dot.visor && y>-30 && Math.abs(x)<(y+32)*.65) {
          growth *= 1-.85*weight(2);
        }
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
    if (diving && !swapping && !reduced.matches) drawBubbles(breathTime);
    return intensity>0 || swapping || forming || touching || moving;
  }
  function resize() {
    width = hero.clientWidth;
    height = hero.clientHeight;
    const ratio = Math.min(devicePixelRatio,2);
    ocean.width = width*ratio;
    ocean.height = height*ratio;
    water.setTransform(ratio,0,0,ratio,0,0);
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
    if (stage===2 && progress===1) breathTime += now-last;
    elapsed = Math.min(introDuration,elapsed+Math.max(0,now-last));
    const dt = Math.min(64,now-last);
    progress = clamp(progress + dt/1650);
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
      if (reduced.matches) { elapsed = introDuration; progress = 1; }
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
