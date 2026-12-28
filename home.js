// Keep each original glyph in the text flow while scaling its visible copy.
function fluidHeadline(title) {
  const enabled = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  if (!enabled.matches) return;
  title.setAttribute('aria-label', title.textContent);
  const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  const letters = [];
  for (const node of nodes) {
    const fragment = document.createDocumentFragment();
    for (const char of node.data) {
      if (/\s/.test(char)) {
        fragment.append(char);
        continue;
      }
      const glyph = document.createElement('i');
      glyph.textContent = glyph.dataset.letter = char;
      glyph.setAttribute('aria-hidden', 'true');
      fragment.append(glyph);
      letters.push({glyph, amount: 0, target: 0, shift: 0, offset: 0});
    }
    node.replaceWith(fragment);
  }
  let frame = 0;
  function animate() {
    frame = 0;
    for (const item of letters) {
      const delta = item.target - item.amount;
      const move = item.offset - item.shift;
      if (!delta && !move) continue;
      if (Math.abs(delta) < .003 && Math.abs(move) < .001) {
        item.amount = item.target;
        item.shift = item.offset;
      }
      else {
        item.shift += move * .16;
        item.amount += delta * (delta > 0 ? .18 : .095);
        if (!frame) frame = requestAnimationFrame(animate);
      }
      const amount = item.amount;
      const wave = amount * (2 * amount - 1);
      item.glyph.style.setProperty('--shift', item.shift + 'em');
      item.glyph.style.setProperty('--scale', 1 + (wave > 0 ? .095 : .65) * wave);
    }
  }
  function reset() {
    for (const item of letters) item.target = item.offset = 0;
    if (!frame) frame = requestAnimationFrame(animate);
  }
  title.addEventListener('pointermove', event => {
    if (!enabled.matches) return;
    const radius = parseFloat(getComputedStyle(title).fontSize) * 2.1;
    for (const item of letters) {
      const box = item.glyph.getBoundingClientRect();
      const dx = (box.left + box.width/2 - event.clientX) / radius;
      const dy = (box.top + box.height/2 - event.clientY) / (radius * .55);
      item.target = Math.exp(-dx*dx - dy*dy);
      item.offset = .21 * dx * item.target;
    }
    if (!frame) frame = requestAnimationFrame(animate);
  });
  title.addEventListener('pointerleave', reset);
  enabled.addEventListener('change', reset);
}
fluidHeadline(document.querySelector('.hero h1'));

const header = document.querySelector('header');
function measureHeader() {
  document.documentElement.style.setProperty('--header-height', header.offsetHeight + 'px');
  updateNavigation();
}
function updateNavigation() {
  header.classList.toggle('scrolled', window.scrollY > 0);
}
window.addEventListener('scroll', updateNavigation, {passive:true});
window.addEventListener('resize', updateNavigation);
new ResizeObserver(measureHeader).observe(header);
measureHeader();

// Animate once, staggering only siblings that enter on the same row.
if ('IntersectionObserver' in window) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const reveal = new IntersectionObserver(entries => {
    const rows = new Map();
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const element = entry.target;
      reveal.unobserve(element);
      if (reduced.matches || entry.boundingClientRect.bottom <= 0) continue;
      const row = Math.round(entry.boundingClientRect.top);
      const index = rows.get(row) || 0;
      rows.set(row, index + 1);
      const interval = element.closest('.stats') ? 140 : 100;
      element.style.setProperty('--delay', index * interval + 'ms');
      element.classList.add('enter-view');
      element.addEventListener('animationend', () => {
        element.classList.remove('enter-view');
        element.style.removeProperty('--delay');
      }, {once:true});
    }
  });
  document.querySelectorAll('.band > *, .heading, .v-work, .v-lab, .contact > *')
    .forEach(element => reveal.observe(element));
}

const dialog = document.querySelector('dialog');
function showDetail(title, text) {
  dialog.querySelector('h2').textContent = title;
  dialog.querySelector('p').textContent = text;
  dialog.showModal();
}
document.querySelector('#cv').onclick = () => showDetail('CV','Contact Danny for a copy of the CV.');
dialog.querySelector('button').onclick = () => dialog.close();
for (const card of document.querySelectorAll('.v-work,.v-lab')) {
  card.onclick = event => {
    event.preventDefault();
    showDetail(card.querySelector('.v-title').textContent,card.querySelector('.v-date,.v-summary').textContent);
  };
}
