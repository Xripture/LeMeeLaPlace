import {extraPhotos,gymPhoto,safeUrl,spaPhoto} from './model.mjs?v=20270101-1';
import {$, button, el, icon, iconButton, label, external, read, save, show, swipe} from './ui.mjs?v=20270101-1';

export const coverIndex = l => Math.max(0,l.photos.findIndex(p=>p.src===l.coverPhoto));
export function image(p, eager=false) {
  if (!p) return el('span','placeholder','Kein Foto');
  const img = el('img');
  img.alt=p.alt;
  img.decoding='async';
  img.loading=eager ? 'eager' : 'lazy';
  img.addEventListener('load',()=>{ if (img.naturalHeight>img.naturalWidth) img.classList.add('portrait'); },{once:true});
  img.src=safeUrl(p.src,{asset:true});
  img.addEventListener('error',()=>img.replaceWith(el('span','placeholder','Foto nicht verfügbar')),{once:true});
  return img;
}
export function cardMedia(l,a,eager,preview='') {
  const box = el('div','card-media');
  const featured=preview==='bad' ? spaPhoto(l) : preview==='gym' ? gymPhoto(l) :
    preview ? extraPhotos(l).get(preview) ?? -1 : -1;
  const start=featured>=0 ? featured : coverIndex(l);
  let index=start, seen=false;
  const n=l.photos.length;
  const badge = el('span','photo-total');
  const dots=el('span','dots');
  dots.setAttribute('aria-hidden','true');
  for(let i=0;i<Math.min(n,5);i++) dots.append(el('i'));
  function draw() {
    a.classList.toggle('feature-cover',index===featured);
    a.replaceChildren(image(l.photos[index],eager || seen));
    if (n) {
      badge.replaceChildren(icon('camera'),(seen || featured>=0 ? index+1+' / ' : '')+n);
      [...dots.children].forEach((dot,i)=>dot.classList.toggle('active',i===Math.round(((index-start+n)%n)*(dots.children.length-1)/(n-1))));
      a.append(badge);
    }
    if (n>1) a.append(dots);
  }
  function move(delta) {
    seen=true;
    index=(index+delta+n)%n;
    draw();
  }
  draw();
  box.append(a);
  if(n>1) {
    box.append(iconButton('Vorheriges Foto','left',()=>move(-1),'round step prev'),
      iconButton('Nächstes Foto','right',()=>move(1),'round step next'));
    swipe(a,move);
  }
  return box;
}

let photos=[], position=0;
function zoom(active) {
  $('photo').classList.toggle('zoomed',active);
  label($('zoom'),active?'Verkleinern':'Vergrößern').replaceChildren(icon(active?'minus':'zoom'));
  const box=$('photo');
  box.scrollLeft=active ? (box.scrollWidth-box.clientWidth)/2 : 0;
  box.scrollTop=active ? (box.scrollHeight-box.clientHeight)/2 : 0;
}
function renderLarge() {
  const p=photos[position];
  $('photo-count').textContent=(position+1)+' / '+photos.length;
  $('photo').replaceChildren(image(p,true));
  zoom(false);
  $('previous').hidden=$('next').hidden=photos.length<2;
  const sources=el('span','photo-credits');
  sources.append(p.credit,' · ',external('Bildquelle',p.sourceUrl));
  if (safeUrl(p.originalImageUrl)) sources.append(' · ',external('Original',p.originalImageUrl));
  $('caption').replaceChildren(el('span','',p.caption||p.alt),sources);
}
function move(delta) {
  position=(position+delta+photos.length)%photos.length;
  renderLarge();
}
export function openLarge(items,index) {
  photos=items;
  position=index;
  renderLarge();
  show($('lightbox'));
}
export function openGrid(items,title='Alle Bilder') {
  const grid=$('gallery-grid');
  grid.replaceChildren();
  $('gallery-title').replaceChildren(title,el('span','count',items.length));
  items.forEach((p,i)=>{
    const b=button('','gallery-item',()=>openLarge(items,i));
    b.setAttribute('aria-label','Bild '+(i+1)+' vergrößern · '+p.alt);
    b.append(image(p,i<4),el('span','photo-total',i+1),icon('expand'));
    if (/ältere (?:aufnahme|anzeige)|vergleichsfoto/i.test(p.alt)) b.append(el('span','older','Ältere Aufnahme'));
    grid.append(b);
  });
  show($('gallery'));
}
export function collage(l) {
  const items=l.photos;
  const gallery=el('div','collage');
  if (!items.length) { gallery.append(image()); return gallery; }
  const cover=coverIndex(l);
  const preview=[cover,...items.map((_,i)=>i).filter(i=>i!==cover)].slice(0,5);
  gallery.dataset.count=preview.length;
  for (const i of preview) {
    const b=button('','preview',()=>openLarge(items,i));
    b.setAttribute('aria-label','Bild '+(i+1)+' vergrößern · '+items[i].alt);
    b.append(image(items[i],true));
    gallery.append(b);
  }
  const all=button('Alle Bilder ansehen','btn all-photos',()=>openGrid(items),'grid');
  all.append(el('span','',items.length));
  gallery.append(all);
  return gallery;
}
export function setupPhotos() {
  const grid=$('gallery-grid');
  const modes=document.querySelectorAll('.gallery-mode button');
  const key='lemeelaplace-gallery';
  function columns(mode) {
    const top=grid.getBoundingClientRect().top;
    const anchor=[...grid.children].find(e=>e.getBoundingClientRect().bottom>top+16);
    grid.classList.toggle('single',mode==='single');
    for (const b of modes) b.setAttribute('aria-pressed',String(b.dataset.columns===mode));
    if (anchor) grid.scrollTop+=anchor.getBoundingClientRect().top-top-12;
  }
  columns(read(key,'auto')==='single'?'single':'auto');
  for(const b of modes) b.addEventListener('click',()=>{
    columns(b.dataset.columns);
    save(key,b.dataset.columns);
  });
  $('previous').addEventListener('click',()=>move(-1));
  $('next').addEventListener('click',()=>move(1));
  const toggleZoom=()=>zoom(!$('photo').classList.contains('zoomed'));
  $('zoom').addEventListener('click',toggleZoom);
  $('photo').addEventListener('click',toggleZoom);
  swipe($('photo'),delta=>{if (!$('photo').classList.contains('zoomed')) move(delta);});
  $('lightbox').addEventListener('keydown',e=>{
    if (e.key==='ArrowLeft' || e.key==='ArrowRight') {
      e.preventDefault();
      move(e.key==='ArrowLeft'?-1:1);
    }
  });
  $('lightbox').addEventListener('close',()=>{
    if ($('lightbox').open) return;
    photos=[];
    $('photo').replaceChildren();
    $('caption').replaceChildren();
  });
  $('gallery').addEventListener('close',()=>{ if (!$('gallery').open) $('gallery-grid').replaceChildren(); });
}
