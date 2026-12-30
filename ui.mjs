import {safeUrl} from './model.mjs?v=20261231-1';

export const $ = id => document.getElementById(id);
export function el(tag, classes='', text) {
  const node = document.createElement(tag);
  if (classes) node.className = classes;
  if (text != null) node.textContent = text;
  return node;
}
export function button(text, classes, fn, glyph) {
  const b = el('button', classes, text);
  b.type = 'button';
  if (glyph) b.prepend(icon(glyph));
  if (fn) b.addEventListener('click', fn);
  return b;
}
export function label(node, text) {
  node.setAttribute('aria-label', text);
  node.title = text;
  return node;
}
export const iconButton = (title, glyph, fn, classes='round') => label(button('', classes, fn, glyph), title);
export function external(title, url, classes='') {
  const link = el('a', classes, title);
  const href = safeUrl(url);
  if (href) link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.append(icon('external'));
  return link;
}
export function read(key, fallback, store='localStorage') {
  try { return JSON.parse(window[store].getItem(key)) ?? fallback; } catch { return fallback; }
}
export function save(key, value, store='localStorage') {
  try {
    if (value == null) window[store].removeItem(key);
    else window[store].setItem(key, JSON.stringify(value));
    return true;
  } catch { return false; }
}

const paths = {
  lock:'M6 10h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2ZM7.5 10V7a4.5 4.5 0 0 1 9 0v3M12 15v2',
  dislike:'M16 14V4H5.8a2 2 0 0 0-2 1.7l-1.3 7A2 2 0 0 0 4.5 15H10l-.9 4.2a2.3 2.3 0 0 0 2.2 2.8H12l4-8Zm0-10h4a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-4',
  single:'M4 3h16v7H4zM4 14h16v7H4z',
  homes:'M3 10 12 2.8 21 10v9a2 2 0 0 1-2 2h-5v-7h-4v7H5a2 2 0 0 1-2-2z',
  grid:'M3.5 3.5h6.4v6.4H3.5zm10.6 0h6.4v6.4h-6.4zm0 10.6h6.4v6.4h-6.4zm-10.6 0h6.4v6.4H3.5z',
  list:'M4 5h.3m4 0H21M4 12h.3m4 0H21M4 19h.3m4 0H21',
  chat:'M21.3 11.4c0 5.1-4 9-9.4 9-1.5 0-2.9-.3-4.1-.8L2.5 21l1.6-5a9.1 9.1 0 0 1-1.3-4.6c0-5 4.1-9 9.2-9s9.3 4 9.3 9ZM8 11.6h.05m3.93 0h.05m3.93 0h.05',
  compare:'M9 3.5H4.8A1.8 1.8 0 0 0 3 5.3v13.4a1.8 1.8 0 0 0 1.8 1.8H9zm6 0h4.2A1.8 1.8 0 0 1 21 5.3v13.4a1.8 1.8 0 0 1-1.8 1.8H15z',
  plus:'M12 5v14M5 12h14', minus:'M5 12h14', close:'m6 6 12 12M6 18 18 6',
  check:'m4 12 5.4 5.4L20 6.6', user:'M16 7.2a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 20c0-4 3.9-5.8 8-5.8s8 1.8 8 5.8',
  search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
  pin:'M20 10.2c0 5.2-8 11.4-8 11.4S4 15.4 4 10.2a8 8 0 0 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  filter:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM17 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM11 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  sort:'M7 20V4L3 8m4-4 4 4m6-4v16l4-4m-4 4-4-4',
  left:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7',down:'m6 9 6 6 6-6',up:'M12 20V4M5 11l7-7 7 7',
  price:'M15.7 7.5c-.5-1.4-1.8-2.2-3.7-2.2-2.2 0-4 1.2-4 3s1.2 2.7 4.2 3.5c2.8.7 4 1.5 4 3.5s-1.7 3.4-4.2 3.4c-2 0-3.7-.8-4.3-2.4M12 2.5v2.8m0 13.4v2.8',
  area:'M8 3H4a1 1 0 0 0-1 1v4m13-5h4a1 1 0 0 1 1 1v4M3 16v4a1 1 0 0 0 1 1h4m8 0h4a1 1 0 0 0 1-1v-4M8 16l8-8m-4 0h4v4M8 12v4h4',
  rooms:'M3 21h18M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17M9 21V7h6v14m-3-6h.2',
  heart:'M20.6 5.7a5.4 5.4 0 0 0-7.7 0L12 6.8l-1-1.1a5.4 5.4 0 0 0-7.6 7.7l8.6 8 8.6-8a5.4 5.4 0 0 0 0-7.7Z',
  whirlpool:'M2 12h20l-1.5 5.6a3 3 0 0 1-3 2.4h-11a3 3 0 0 1-3-2.4zM7 20v1m10-1v1M5 15c1.2-1.3 2.4-1.3 3.5 0s2.4 1.3 3.5 0 2.4-1.3 3.5 0 2.3 1.3 3.5 0M7 9c-2-2 2-3 0-5m5 5c-2-2 2-4 0-7m5 7c-2-2 2-3 0-5',
  tub:'M2 12h20m-1 0v2.5c0 2.8-2 5-4.8 5H7.8c-2.8 0-4.8-2.2-4.8-5v-9A2.7 2.7 0 0 1 7.6 3.6L9 5m-2.2 2.2 4.4-4.4M6 19.4 5 21m13-1.6 1 1.6',
  duplex:'M2 20h20V4h-5v4h-5v4H7v4H2zm0-11 7-7M3 2h6v6',
  office:'M4 16.5V5.8A1.8 1.8 0 0 1 5.8 4h12.4A1.8 1.8 0 0 1 20 5.8v10.7M2 17h20v1a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z',
  terrace:'M2 10 12 3l10 7ZM12 10v11m-8 0v-9m0 4h4v5m12 0v-9m0 4h-4v5',
  sea:'M2 14q2.5 2.6 5 0t5 0 5 0 5 0M2 19q2.5 2.6 5 0t5 0 5 0 5 0M7 11a5 5 0 1 1 10 0M12 2v1M3 6l1.2.6M21 6l-1.2.6',
  pool:'M3 16q2 2 4.5 0t4.5 0 4.5 0 4.5 0M3 20q2 2 4.5 0t4.5 0 4.5 0 4.5 0M6 14V5a2 2 0 1 1 4 0m4 9V5a2 2 0 1 1 4 0M6 8h8M6 12h8',
  camera:'M8 6.5 9.5 4h5L16 6.5h3.8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H4.2a2 2 0 0 1-2-2V8.5a2 2 0 0 1 2-2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
  external:'M14 3.5h6.5V10M20 4 10 14M10 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5',
  zoom:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5M7 10.5h7m-3.5-3.5v7',
  expand:'M14 3h7v7m0-7-8 8M3 14v7h7m-7 0 8-8',
  copy:'M8 8h13v13H8zM4 16H3V3h13v1',
  link:'M9 15l6-6m-7 2-2 2a4 4 0 0 0 5.7 5.7l2-2M16 13l2-2a4 4 0 1 0-5.7-5.7l-2 2',
  send:'m3 3 18 9-18 9 3-9zm3 9h15',
  reset:'M3 4v6h6m-6 0a9 9 0 1 1 .8 7',
  logout:'M10 3H4v18h6m-1-9h12m-5-5 5 5-5 5',
};

export function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.classList.add('icon', 'i-' + name);
  svg.setAttribute('aria-hidden','true');
  const path = document.createElementNS(svg.namespaceURI,'path');
  path.setAttribute('d',paths[name] || paths.homes);
  svg.append(path);
  return svg;
}

export function show(d) {
  if (!d.open) d.showModal();
  const scroller = d.querySelector('.scroll');
  if (scroller) scroller.scrollTop = 0;
}
export function closeButton(dialog, name='Schließen') {
  const b = iconButton(name, 'close', () => dialog.close(), 'round close');
  b.autofocus = true;
  return b;
}
let timer, toastNode;
export function toast(message) {
  const box = toastNode ||= $('toast');
  if (!box) return;
  (document.querySelector('dialog[open]:focus-within') || document.querySelector('dialog[open]') || document.body).append(box);
  box.hidden = false;
  box.textContent = message;
  clearTimeout(timer);
  timer = setTimeout(() => { box.hidden = true; }, 3500);
}
export function setupUI() {
  document.querySelectorAll('[data-icon]').forEach(s=>s.replaceWith(icon(s.dataset.icon)));
  document.querySelectorAll('[data-close]').forEach(b=>{
    b.className = 'round close';
    b.append(icon('close'));
    b.addEventListener('click',()=>b.closest('dialog').close());
  });
  for (const d of document.querySelectorAll('dialog')) {
    // Ignore drags from inside a dialog, including scrollbar releases.
    const outside = e => {
      const r = d.getBoundingClientRect();
      return e.target===d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom);
    };
    let startedOutside = false;
    d.addEventListener('pointerdown', e=>{ startedOutside = outside(e); });
    d.addEventListener('click', e=>{ if (startedOutside && outside(e)) d.close(); startedOutside=false; });
    d.addEventListener('close', ()=>{
      const box = d.querySelector('#toast');
      if (box) { box.hidden=true; document.body.append(box); }
    });
  }
}
export function swipe(node, move) {
  let start, ignoreClick = false;
  node.addEventListener('touchstart', e=>{
    start = e.touches.length===1 ? e.touches[0] : null;
    ignoreClick = false;
  },{passive:true});
  node.addEventListener('touchend', e=>{
    if (!start || e.touches.length) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.6) {
      ignoreClick = true;
      move(dx>0 ? -1 : 1);
    }
    start=null;
  },{passive:true});
  node.addEventListener('click',e=>{
    if(ignoreClick){ e.stopImmediatePropagation(); e.preventDefault(); ignoreClick=false; }
  },true);
}
