const select = selector => document.querySelector(selector);
function route() {
  const tokens = location.hash === '#tokens';
  select('#tokens').hidden = !tokens;
  select('#components').hidden = tokens;
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash === (tokens ? '#tokens' : '#components')) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  if (tokens || location.hash === '#components') window.scrollTo(0,0);
}
window.addEventListener('hashchange', route);
route();

let timer;
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    select('output').textContent = 'Copied';
    clearTimeout(timer);
    timer = setTimeout(() => select('output').textContent = '', 1600);
  } catch {
    window.prompt('Copy the selected code',text);
  }
}
for (const button of document.querySelectorAll('.copy')) {
  button.onclick = () => copy(button.closest('section').querySelector('template').innerHTML);
}
for (const button of document.querySelectorAll('.v-button')) {
  button.onclick = () => { location.hash = 'work'; };
}
for (const card of document.querySelectorAll('.v-work,.v-lab')) {
  card.onclick = event => {
    event.preventDefault();
    select('dialog h2').textContent = card.querySelector('.v-title').textContent;
    select('dialog p').textContent = card.querySelector('.v-date,.v-summary').textContent;
    select('dialog').showModal();
  };
}
select('dialog button').onclick = () => select('dialog').close();
for (const [name,value] of catalog) {
  const row = document.createElement('button');
  const swatch = document.createElement('span');
  swatch.style.backgroundColor = 'var(' + name + ')';
  row.append(swatch,document.createTextNode(name),Object.assign(document.createElement('div'),{textContent:value}));
  row.title = 'Copy CSS variable';
  row.onclick = () => copy('var(' + name + ')');
  select('#list').append(row);
}
select('input').oninput = event => {
  for (const row of select('#list').children) {
    row.style.display = row.textContent.toLowerCase().includes(event.target.value.toLowerCase()) ? '' : 'none';
  }
};
