import {STATUS,safeUrl,safeGoogleMapsEmbedUrl,validateData,selectListings,formatNumber,formatPrice,pricePeriod,formatDate,commentTerm} from './model.mjs?v=20261208-interactive-maps-3';
const $=id=>document.getElementById(id);
const state={listings:[],selected:new Set(),gallery:[],image:0};
const filterParams=[['vergleich','comparison-group',''],['land','country',''],['search','search',''],['city','city',''],['status','status',''],['sort','sort','newest']];
const config={repo:'Xripture/LeMeeLaPlace',repoId:'R_kgDOWE4NBg',category:'Announcements',categoryId:'DIC_kwDOWE4NBs4DMiBQ'};
let toastTimer,closeExpandedMap=null;
function el(tag,classes,text){const node=document.createElement(tag);if(classes)node.className=classes;if(text!==undefined)node.textContent=text;return node;}
function link(text,url,classes='',external=false){const a=el('a',classes,text);a.href=safeUrl(url)||url.startsWith('?')&&url||'#sammlung';if(external){a.target='_blank';a.rel='noopener noreferrer';}return a;}
function button(text,classes,fn){const b=el('button',classes,text);b.type='button';b.addEventListener('click',fn);return b;}
function toast(text){$('toast').textContent=text;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,4000);}
function openDialog(id){$(id).showModal();}
document.querySelectorAll('[data-open]').forEach(b=>b.addEventListener('click',()=>openDialog(b.dataset.open)));
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}}));
function image(photo,classes=''){const img=el('img',classes);img.src=safeUrl(photo.src,{asset:true});img.alt=photo.alt;img.loading='lazy';img.addEventListener('error',()=>img.replaceWith(el('div','image-placeholder','Bild nicht verfügbar')),{once:true});return img;}
function detailHref(id){const params=new URLSearchParams(location.search);params.set('wohnung',id);params.delete('giscus');return `?${params}`;}
function collectionHref(){const params=new URLSearchParams(location.search);params.delete('wohnung');params.delete('giscus');return `?${params}`;}
function comparisonLink(l,classes='comparison-tag'){
  const group=l.comparison;if(!group)return null;
  const a=link(`${group.code} · ${group.label}`,`?vergleich=${encodeURIComponent(group.id)}#sammlung`,classes);
  a.addEventListener('click',e=>{if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&e.button===0){e.preventDefault();const u=new URL(location.href);u.search='';u.searchParams.set('vergleich',group.id);u.hash='sammlung';history.pushState({},'',u);route();$('sammlung').scrollIntoView();}});
  return a;
}
function updateFilterUrl(){const u=new URL(location.href);for(const [param,id,fallback]of filterParams){const value=$(id).value;if(value&&value!==fallback)u.searchParams.set(param,value);else u.searchParams.delete(param);}history.replaceState({},'',u);renderCollection();}
function go(id){const u=new URL(location.href);u.searchParams.delete('wohnung');if(id)u.searchParams.set('wohnung',id);u.hash='';history.pushState({},'',u);route();window.scrollTo({top:0,behavior:'instant'});}
function listingLink(l,text,classes=''){const a=link(text,detailHref(l.id),classes);a.addEventListener('click',e=>{if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&e.button===0){e.preventDefault();go(l.id);}});return a;}
function compareControl(l){const label=el('label','compare-toggle');const box=el('input');box.type='checkbox';box.checked=state.selected.has(l.id);box.dataset.compareId=l.id;box.setAttribute('aria-label',`${l.title} vergleichen`);box.addEventListener('change',()=>{if(box.checked&&state.selected.size>=3){box.checked=false;toast('Ihr könnt bis zu drei Wohnungen gleichzeitig vergleichen.');return;}if(box.checked)state.selected.add(l.id);else state.selected.delete(l.id);syncComparison();});label.append(box,document.createTextNode('Vergleichen'));return label;}
function syncComparison(){document.querySelectorAll('[data-compare-id]').forEach(b=>b.checked=state.selected.has(b.dataset.compareId));$('compare-bar').hidden=state.selected.size===0;$('compare-count').textContent=`${state.selected.size} von 3 ausgewählt`;$('open-compare').disabled=state.selected.size<2;try{sessionStorage.setItem('lemeelaplace-compare',JSON.stringify([...state.selected]));}catch{/* Session storage may be unavailable. */}}
function card(l){const item=el('article','card');const cover=listingLink(l,'','card-image-link');cover.setAttribute('aria-label',`${l.title} ansehen`);cover.append(l.photos.length?image(l.photos.find(p=>p.src===l.coverPhoto)||l.photos[0]):el('div','image-placeholder','⌂'),el('span','badge',STATUS[l.status]));const body=el('div','card-body');if(l.comparison)body.append(comparisonLink(l));body.append(el('p','card-location',[l.city,l.district].filter(Boolean).join(' · ')));const title=el('h3');title.append(listingLink(l,l.title));const price=el('div','price',formatPrice(l));price.append(el('small','',pricePeriod(l)));const facts=el('div','card-facts');facts.append(el('span','',l.area===null?'Fläche offen':`${formatNumber(l.area)} m²`),el('span','',l.rooms===null?'Zimmer offen':`${formatNumber(l.rooms)} Zimmer`));const foot=el('div','card-footer');foot.append(compareControl(l),listingLink(l,'Details ansehen'));body.append(title,price,facts,foot);item.append(cover,body);return item;}
function renderCollection(){const filters={query:$('search').value,city:$('city').value,country:$('country').value,comparison:$('comparison-group').value,status:$('status').value,sort:$('sort').value};const visible=selectListings(state.listings,filters);$('listing-grid').replaceChildren(...visible.map(card));$('total-count').textContent=state.listings.length;$('empty-state').hidden=state.listings.length!==0;$('no-results').hidden=!state.listings.length||!!visible.length;$('results-note').textContent=state.listings.length?`${visible.length} von ${state.listings.length} Wohnungen${filters.sort==='price'?' · Nach Währung und Preiszeitraum gruppiert; keine Währungsumrechnung.':''}`:'Noch keine Wohnungen – hier beginnt unsere Sammlung.';}
for(const id of ['search','city','country','comparison-group','status','sort'])$(id).addEventListener(id==='search'?'input':'change',updateFilterUrl);
$('reset-filters').addEventListener('click',()=>{for(const id of ['search','city','country','comparison-group','status'])$(id).value='';$('sort').value='newest';updateFilterUrl();});
function block(title){const s=el('section','detail-block');s.append(el('h2','',title));return s;}
function locationView(l){
  const section=block('Der Standort in echt.');
  const view=l.mapsView;
  if(view.status==='unavailable'){
    section.append(el('p','small-note','Google-Maps-Ansicht fehlt: '+view.reason));
    if(l.mapUrl)section.append(link('Standort auf der Karte öffnen',l.mapUrl,'button',true));
    return section;
  }
  const label=view.kind==='satellite'?'Satellitenansicht':'Street View';
  const figure=el('figure','location-view');
  const preview=el('div','location-preview');
  const toolbar=el('div','map-toolbar');
  const fullscreenStatus=el('p','map-fullscreen-status');
  fullscreenStatus.setAttribute('role','status');fullscreenStatus.hidden=true;
  let expanded=false,inertBefore=[];
  function closeExpansion(restoreFocus=true){
    if(!expanded)return;
    expanded=false;preview.classList.remove('is-expanded');
    preview.removeAttribute('role');preview.removeAttribute('aria-modal');preview.removeAttribute('aria-label');
    for(const [sibling,value]of inertBefore){if(value===null)sibling.removeAttribute('inert');else sibling.setAttribute('inert',value);}
    inertBefore=[];document.removeEventListener('keydown',expandedKeydown);
    if(closeExpandedMap===closeExpansion)closeExpandedMap=null;
    fullscreenStatus.hidden=true;fullscreenButton.textContent='Karte im Vollbild';fullscreenButton.disabled=false;
    if(restoreFocus&&fullscreenButton.isConnected)fullscreenButton.focus({preventScroll:true});
  }
  function expandedKeydown(event){
    if(expanded&&event.key==='Escape'){event.preventDefault();event.stopPropagation();closeExpansion();}
  }
  function expandInPage(){
    if(expanded||!preview.isConnected)return;
    closeExpandedMap?.(false);
    for(let current=preview;current.parentElement;current=current.parentElement){
      for(const sibling of current.parentElement.children)if(sibling!==current){inertBefore.push([sibling,sibling.getAttribute('inert')]);sibling.setAttribute('inert','');}
      if(current.parentElement===document.body)break;
    }
    expanded=true;closeExpandedMap=closeExpansion;preview.classList.add('is-expanded');
    preview.setAttribute('role','dialog');preview.setAttribute('aria-modal','true');preview.setAttribute('aria-label','Vergrößerte Kartenansicht');
    fullscreenStatus.textContent='Vergrößerte Kartenansicht';fullscreenStatus.hidden=false;
    fullscreenButton.textContent='Vollbild schließen';fullscreenButton.disabled=false;
    document.addEventListener('keydown',expandedKeydown);fullscreenButton.focus({preventScroll:true});
  }
  const supportsFullscreen=typeof preview.requestFullscreen==='function'&&typeof document.exitFullscreen==='function'&&document.fullscreenEnabled!==false;
  const fullscreenButton=button('Karte im Vollbild','button small map-fullscreen-button',async()=>{
    if(expanded){closeExpansion();return;}
    fullscreenStatus.hidden=true;fullscreenButton.disabled=true;
    try{
      if(document.fullscreenElement===preview)await document.exitFullscreen();
      else if(supportsFullscreen)await preview.requestFullscreen();
      else expandInPage();
    }catch{
      if(document.fullscreenElement===preview){fullscreenStatus.textContent='Zum Verlassen des Vollbilds kannst du Esc drücken.';fullscreenStatus.hidden=false;}
      else expandInPage();
    }finally{fullscreenButton.disabled=false;}
  });
  preview.addEventListener('fullscreenchange',()=>{
    fullscreenButton.textContent=expanded||document.fullscreenElement===preview?'Vollbild schließen':'Karte im Vollbild';
    fullscreenButton.disabled=false;
    if(fullscreenButton.isConnected)fullscreenButton.focus({preventScroll:true});
  });
  toolbar.append(el('span','map-kind',label),fullscreenButton);
  const frame=el('iframe');
  frame.src=safeGoogleMapsEmbedUrl(view.embedUrl);
  frame.title='Interaktive '+label+' – '+view.address;
  frame.loading='lazy';frame.referrerPolicy='strict-origin-when-cross-origin';frame.tabIndex=0;frame.allowFullscreen=true;
  preview.append(toolbar,fullscreenStatus,frame);
  const caption=el('figcaption');
  caption.append(el('strong','',view.address),el('span','small-note',view.locationPrecision==='building'?'Gebäudestandort':'Ungefähre Lage – '+(view.locationPrecision==='street'?'Straße':'Gegend')));
  figure.append(preview,caption);
  section.append(figure);
  if(view.note)section.append(el('p','small-note',view.note));
  section.append(el('p','small-note map-help','Die Karte lässt sich hier direkt verschieben und vergrößern.'),link('In Google Maps öffnen ↗',l.mapUrl,'button',true),el('p','small-note','Der Link öffnet einen neuen Tab. Standort geprüft am '+formatDate(view.verifiedAt)+'.'));
  return section;
}
function paragraphs(parent,text){for(const p of (text||'Noch nicht recherchiert.').split(/\n\n+/))parent.append(el('p','',p));}
function bulletList(items){const list=el('ul','bullet-list');items.forEach(v=>list.append(el('li','',v)));return list;}
function mountComments(target,id){target.replaceChildren();const script=document.createElement('script');script.src='https://giscus.app/client.js';const attrs={'repo':config.repo,'repo-id':config.repoId,'category':config.category,'category-id':config.categoryId,'mapping':'specific','term':commentTerm(id),'strict':'1','reactions-enabled':'1','emit-metadata':'0','input-position':'top','theme':'light','lang':'de'};for(const [k,v]of Object.entries(attrs))script.setAttribute('data-'+k,v);script.crossOrigin='anonymous';script.async=true;script.addEventListener('error',()=>{target.append(el('p','error','Kommentare konnten nicht geladen werden. Nutzt den Link zu GitHub oder versucht es später erneut.'));});target.classList.add('giscus');target.append(script);}
$('load-board').addEventListener('click',()=>{mountComments($('board-comments'));$('load-board').hidden=true;});
function gallery(photos,coverPhoto){const g=el('div',`gallery${photos.length===1?' single':''}`);if(!photos.length){g.classList.add('single');g.append(el('div','image-placeholder','Noch keine Bilder gespeichert'));return g;}const coverIndex=Math.max(0,photos.findIndex(p=>p.src===coverPhoto));const preview=[coverIndex,...photos.map((_,i)=>i).filter(i=>i!==coverIndex)].slice(0,5);preview.forEach((i,position)=>{const p=photos[i];const b=button('','',()=>showGallery(photos,i));b.setAttribute('aria-label',`Bild ${i+1}: ${p.alt}`);b.append(image(p));if(position===0)b.append(el('span','gallery-label',`${photos.length} ${photos.length===1?'Bild':'Bilder'} ansehen`));g.append(b);});return g;}
function showGallery(photos,index){state.gallery=photos;state.image=index;renderImage();openDialog('lightbox');}
function renderImage(){const p=state.gallery[state.image];$('large-image').src=safeUrl(p.src,{asset:true});$('large-image').alt=p.alt;$('image-counter').textContent=`${state.image+1} / ${state.gallery.length}`;$('image-caption').replaceChildren(document.createTextNode(`${p.caption||p.alt} · ${p.credit} · `),link('Bildquelle',p.sourceUrl,'',true));if(p.originalImageUrl)$('image-caption').append(document.createTextNode(' · '),link('Originaldatei',p.originalImageUrl,'',true));$('previous-image').disabled=state.gallery.length<2;$('next-image').disabled=state.gallery.length<2;}
function moveImage(delta){state.image=(state.image+delta+state.gallery.length)%state.gallery.length;renderImage();}
$('previous-image').addEventListener('click',()=>moveImage(-1));$('next-image').addEventListener('click',()=>moveImage(1));$('lightbox').addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){e.preventDefault();moveImage(-1);}if(e.key==='ArrowRight'){e.preventDefault();moveImage(1);}});
function renderDetail(l){const d=$('detail');d.replaceChildren();const back=link('‹ Zur Sammlung',collectionHref(),'back-link');back.addEventListener('click',e=>{if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&e.button===0){e.preventDefault();go();}});d.append(back);if(!l){d.append(el('h1','','Diese Wohnung ist nicht in der Sammlung.'),el('p','','Vielleicht wurde der Link geändert. In der Übersicht findet ihr alle gespeicherten Wohnungen.'));return;}document.title=`${l.title} · LeMeeLaPlace`;const head=el('div','detail-head');const intro=el('div');if(l.comparison)intro.append(comparisonLink(l,'comparison-tag detail-comparison'));intro.append(el('span','badge',STATUS[l.status]),el('h1','',l.title),el('p','',[l.district,l.city,l.country].filter(Boolean).join(' · ')));const pr=el('div','detail-price');const price=el('p','price',formatPrice(l));price.append(el('small','',pricePeriod(l)));pr.append(price,compareControl(l));head.append(intro,pr);d.append(head,gallery(l.photos,l.coverPhoto));const columns=el('div','detail-columns');const content=el('div');const description=block('Ein erster Eindruck.');paragraphs(description,l.summary);if(l.description)paragraphs(description,l.description);const tags=el('div','tags');l.features.forEach(f=>tags.append(el('span','',f)));description.append(tags);if(l.originalDescription){const details=el('details');details.append(el('summary','','Originalbeschreibung der Anzeige'),el('div','original',l.originalDescription));description.append(details);}content.append(description,locationView(l));
  const area=block('Und das Leben drumherum?');paragraphs(area,l.neighborhood.summary);if(l.neighborhood.highlights.length)area.append(bulletList(l.neighborhood.highlights));if(l.neighborhood.photos.length){const photos=el('div','area-photos');l.neighborhood.photos.forEach((p,i)=>{const f=el('figure');const b=button('','',()=>showGallery(l.neighborhood.photos,i));b.setAttribute('aria-label',p.alt);b.append(image(p));f.append(b,el('figcaption','',p.caption||p.alt));photos.append(f);});area.append(photos);}if(l.neighborhood.sources.length){area.append(el('p','small-note','Quellen zur Gegend'));const ul=el('ul','source-list');l.neighborhood.sources.forEach(s=>{const li=el('li');li.append(link(s.title,s.url,'',true));ul.append(li);});area.append(ul);}content.append(area);
  if(l.openQuestions.length){const q=block('Das möchten wir noch wissen.');q.append(bulletList(l.openQuestions));content.append(q);}
  const aside=el('aside');const facts=el('dl','facts');const pairs=[['Wohnungs-ID',l.id],...(l.comparison?[['Vergleichskennung',l.comparison.code],['Vergleich',l.comparison.label]]:[]),[l.areaLabel||'Fläche laut Anzeige',l.area===null?'Nicht angegeben':`${formatNumber(l.area)} m²`],['Zimmer',formatNumber(l.rooms)],['Angebot',l.type==='rent'?'Zur Miete':'Zum Kauf'],['Preisangabe',l.price.note||'Weitere Kosten offen']];pairs.forEach(([k,v])=>{const wrap=el('div');wrap.append(el('dt','',k),el('dd','',v));facts.append(wrap);});aside.append(facts,link('Originalanzeige öffnen',l.source.url,'button primary',true),el('p','small-note',`Quelle: ${l.source.name}\nGespeichert: ${formatDate(l.addedAt)} · Stand: ${formatDate(l.checkedAt)}. Verfügbarkeit und Preis können sich geändert haben.`));const fb=el('section','feedback-box detail-feedback');fb.append(el('h3','','Was denken wir?'),el('p','','Passt die Wohnung zu uns? Teilt eure Eindrücke, Fragen und Reaktionen.'),el('p','privacy-note','Öffentlich · Mit eurem eigenen GitHub-Konto kommentieren.'));const comments=el('div');const load=button('Kommentare & Reaktionen öffnen','button',()=>{mountComments(comments,l.id);load.hidden=true;});fb.append(load,comments,link('Diskussionen auf GitHub',`https://github.com/${config.repo}/discussions`,'small-link',true));aside.append(fb);columns.append(content,aside);d.append(columns);}
function route(){closeExpandedMap?.(false);const params=new URLSearchParams(location.search);for(const [param,controlId,fallback]of filterParams)$(controlId).value=params.get(param)||fallback;const id=params.get('wohnung');$('home').hidden=!!id;$('detail').hidden=!id;if(id){$('board-comments').replaceChildren();$('board-comments').classList.remove('giscus');$('load-board').hidden=false;renderDetail(state.listings.find(l=>l.id===id));}else{document.title='LeMeeLaPlace · Unser nächstes Zuhause';$('detail').replaceChildren();renderCollection();}syncComparison();}
window.addEventListener('popstate',route);
document.querySelectorAll('[data-home]').forEach(a=>a.addEventListener('click',e=>{if(!$('detail').hidden){e.preventDefault();go();location.hash=a.hash;}}));
async function load(){try{const response=await fetch('data/listings.json',{cache:'no-cache'});if(!response.ok)throw Error(`HTTP ${response.status}`);const data=await response.json();const problems=validateData(data);if(problems.length)throw Error(problems.join('; '));state.listings=data.listings;$('load-error').hidden=true;$('listing-grid').hidden=false;$('city').replaceChildren(new Option('Alle Orte',''),...[...new Set(state.listings.map(l=>l.city))].sort((a,b)=>a.localeCompare(b,'de')).map(c=>new Option(c,c)));$('country').replaceChildren(new Option('Alle Länder',''),...[...new Set(state.listings.map(l=>l.country))].sort((a,b)=>a.localeCompare(b,'de')).map(c=>new Option(c,c)));const groups=new Map(state.listings.filter(l=>l.comparison).map(l=>[l.comparison.id,l.comparison.label]));$('comparison-group').replaceChildren(new Option('Alle Vergleiche',''),...[...groups].map(([id,label])=>new Option(label,id)));try{const selected=JSON.parse(sessionStorage.getItem('lemeelaplace-compare')||'[]');state.selected=new Set(Array.isArray(selected)?selected.filter(id=>state.listings.some(l=>l.id===id)).slice(0,3):[]);}catch{state.selected.clear();}renderCollection();route();if(new URLSearchParams(location.search).has('giscus')){const detailId=new URLSearchParams(location.search).get('wohnung');if(detailId){$('detail').querySelector('.detail-feedback button')?.click();}else $('load-board').click();}}catch(error){console.error('Sammlung konnte nicht geladen werden:',error);$('load-error').hidden=false;$('home').hidden=false;$('detail').hidden=true;$('empty-state').hidden=true;$('no-results').hidden=true;$('listing-grid').hidden=true;$('results-note').textContent='Die Sammlung ist momentan nicht verfügbar.';}}
$('retry').addEventListener('click',load);
$('clear-compare').addEventListener('click',()=>{state.selected.clear();syncComparison();});
$('open-compare').addEventListener('click',()=>{const list=state.listings.filter(l=>state.selected.has(l.id));if(list.length<2)return;const table=el('table','comparison-table');const head=el('thead');const hr=el('tr');hr.append(el('th','','Wohnung'));list.forEach(l=>{const th=el('th');th.scope='col';th.append(listingLink(l,l.title));th.querySelector('a').addEventListener('click',()=>$('compare-dialog').close());hr.append(th);});head.append(hr);table.append(head);const rows=[['Kennung',l=>l.comparison?.code||l.id],['Vergleich',l=>l.comparison?.label||'Einzeln hinzugefügt'],['Ort',l=>[l.city,l.district].filter(Boolean).join(' · ')],['Preis',l=>formatPrice(l)+pricePeriod(l)],['Preisdetails',l=>l.price.note||'Offen'],['Fläche laut Anzeige',l=>l.area===null?'Offen':`${formatNumber(l.area)} m²`],['Zimmer',l=>formatNumber(l.rooms)],['Status',l=>STATUS[l.status]],['Ausstattung',l=>l.features.join(', ')||'Offen'],['Offene Fragen',l=>l.openQuestions.join(' · ')||'Keine notiert'],['Zuletzt geprüft',l=>formatDate(l.checkedAt)]];const body=el('tbody');rows.forEach(([label,fn])=>{const tr=el('tr');const th=el('th','',label);th.scope='row';tr.append(th);list.forEach(l=>tr.append(el('td','',fn(l))));body.append(tr);});table.append(body);const scroll=el('div','comparison-scroll');scroll.append(table);$('comparison').replaceChildren(scroll,el('p','small-note','Preise bleiben in ihrer Originalwährung. Nebenkosten und Zeiträume bitte beachten. Die Vergleichsauswahl wird nur für diese Browsersitzung gespeichert.'));openDialog('compare-dialog');});
$('add-form').addEventListener('submit',e=>{e.preventDefault();const url=safeUrl($('listing-url').value.trim());if(!url){toast('Bitte einen gültigen HTTPS-Link zur Anzeige eingeben.');return;}const note=$('listing-note').value.trim();$('prompt-text').value=`Bitte füge diese Wohnung zu LeMeeLaPlace hinzu:\n${url}\n\nRepository: https://github.com/Xripture/LeMeeLaPlace\nLies zuerst AGENTS.md und docs/DATA_FORMAT.md. Sichere die zugänglichen Eckdaten, beschreibe die Wohnung und recherchiere die Gegend mit Quellen. Archiviere alle zugänglichen Anzeigenfotos mit Bildnachweisen. Ergänze immer eine interaktive Google-Maps-Satellitenansicht oder Street View des geprüften Standorts samt Adresse. Die eingebettete Karte muss direkt verschiebbar und zoombar bleiben; ein separater Link öffnet den passenden Google-Maps-Eintrag in einem neuen Tab. Halte Quellen und eventuelle Standortunsicherheit fest. Weitere Ortsfotos sind ergänzend. Kennzeichne fehlende Angaben. Ergänze data/listings.json, prüfe die Daten und veröffentliche die Änderung. Bestehende Einträge und Kommentare erhalten.${note?'\n\nUnsere Notiz: '+note:''}`;$('prompt-result').hidden=false;$('prompt-text').focus();});
$('copy-prompt').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('prompt-text').value);toast('Kopiert. Jetzt in euren Chat einfügen.');}catch{$('prompt-text').focus();$('prompt-text').select();toast('Bitte den markierten Auftrag manuell kopieren.');}});
load();
