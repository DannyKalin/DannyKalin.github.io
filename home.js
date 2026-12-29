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
