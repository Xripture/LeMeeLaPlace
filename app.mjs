import {FEATURES,PROFILES,RATINGS,VOTE_LABELS,STATUS,displayCity,districtOf,filteredPrice,formatDate,formatNumber,formatPrice,indexListing,
  extraPhotos,gymPhoto,previewMode,pricePeriod,researchLabel,safeGoogleMapsEmbedUrl,safeGoogleMapsUrl,safeUrl,spaPhoto,validateData,voteFor} from './model.mjs?v=20270101-2';
import {$,button,closeButton,el,external,icon,iconButton,label,read,save,setupUI,show,toast} from './ui.mjs?v=20270101-2';
import {concealedVote,createFeedback,moodIcons} from './feedback.mjs?v=20270101-2';
import {createFilters} from './filters.mjs?v=20270101-2';
import {cardMedia,collage,coverIndex,image,openGrid,openLarge,setupPhotos} from './photos.mjs?v=20270101-2';

const detail=$('detail'), grid=$('listing-grid');
const byId=new Map(), cards=new Map();
const compareKey='lemeelaplace-compare';
const selected=new Set();
const viewKey='lemeelaplace-view';
const initialTitle=document.title;
const smooth=()=>matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth';
let filters, feedback, currentId='', visibleIds, previousUser, afterClose=null;
let originY=0, originElement=null, reopenCompare=false;
const base = () => new URL(location.pathname,location.origin);
const place = l => [displayCity(l.city),districtOf(l)].filter(Boolean).join(' · ');
const amount = (l,value=l.price.amount) => formatPrice({...l,price:{...l.price,amount:value,qualifier:''}});
const area = l => l.area==null ? 'Fläche offen' : formatNumber(l.area)+' m²';
const rooms = l => l.rooms==null ? 'Zimmer offen' : formatNumber(l.rooms)+' Zimmer';

function inline(glyph, text, classes='inline') {
  const row=el('span',classes);
  row.append(icon(glyph),text);
  return row;
}
function price(l,value=l.price.amount) {
  const node=el('span','price',amount(l,value));
  if (value!=null) node.append(el('span','period',pricePeriod(l)));
  if (l.price.qualifier) node.title=l.price.qualifier;
  return node;
}
function bullets(items) {
  const list=el('ul','bullets');
  for(const item of items) {
    const li=el('li');
    li.append(item);
    list.append(li);
  }
  return list;
}
function paragraphs(node,text) {
  for (const line of (text||'').split(/\n\n+/).filter(Boolean)) node.append(el('p','',line));
}
function section(title,classes='') {
  const block=el('section','block '+classes);
  block.append(el('h3','',title));
  return block;
}
function facts(l) {
  const row=el('div','facts');
  const size=inline('area',area(l));
  size.title=l.areaLabel || 'Fläche laut Anzeige';
  row.append(size,inline('rooms',rooms(l)));
  return row;
}
function linkTo(l, classes='', title='') {
  const a=el('a',classes,title);
  a.href='?wohnung='+encodeURIComponent(l.id);
  a.setAttribute('aria-label',l.title);
  a.addEventListener('click',e=>{
    if (e.ctrlKey || e.shiftKey || e.metaKey || e.altKey || e.button!==0) return;
    e.preventDefault();
    openDetail(l);
  });
  return a;
}
function goGroup(l,fromDetail=false) {
  const run=()=>{ filters.group(l.comparison.id); window.scrollTo({top:0,behavior:'instant'}); };
  if (fromDetail) { afterClose=run; detail.close(); }
  else run();
}
function researchBadges(l,fromDetail=false) {
  const box=el('div','research-badges');
  for(const id of l.research) {
    const name=researchLabel(id);
    const apply=()=>{ filters.research(id); window.scrollTo({top:0,behavior:'instant'}); };
    const badge=button(name,'research-badge',()=>{
      if (fromDetail) { afterClose=apply; detail.close(); }
      else apply();
    });
    badge.dataset.kind=id.split('-')[0];
    badge.setAttribute('aria-label','Filtern nach '+name);
    box.append(badge);
  }
  return box;
}
function compareButton(l, full=false) {
  const b=button('','compare-btn'+(full?' btn secondary compact':''),()=>toggleCompare(l),'compare');
  if (full) b.append(el('span','','Vergleichen'));
  b.dataset.compareId=l.id;
  return b;
}
function toggleCompare(l) {
  if (selected.has(l.id)) selected.delete(l.id);
  else {
    if (selected.size>=3) { toast('Es sind schon drei Angebote im Vergleich.'); return; }
    selected.add(l.id);
    if (!detail.open && !$('compare').open) toast('Zum Vergleich hinzugefügt · '+selected.size+' von 3');
  }
  syncComparison();
  if ($('compare').open) renderComparison();
}
function syncComparison() {
  for (const b of document.querySelectorAll('[data-compare-id]')) {
    const id=b.dataset.compareId, checked=selected.has(id);
    label(b,(checked?'Aus Vergleich entfernen':'Vergleichen')+' · '+byId.get(id).title);
    b.setAttribute('aria-pressed',String(checked));
    if (b.querySelector('span')) b.querySelector('span').textContent=checked?'Im Vergleich':'Vergleichen';
  }
  $('compare-count').hidden=!selected.size;
  $('compare-count').textContent=selected.size;
  save(compareKey,[...selected],'sessionStorage');
}
function renderComparison() {
  const root=$('comparison');
  root.replaceChildren();
  const list=[...selected].map(id=>byId.get(id));
  if(list.length<2) {
    const help=el('div','compare-help');
    help.append(icon('compare'),el('p','',list.length?'Wähle noch mindestens ein Angebot aus.':'Wähle mit diesem Symbol zwei oder drei Angebote aus, um ihre Ausstattung direkt zu vergleichen.'),
      button('Zur Sammlung','btn secondary compact',()=>$('compare').close()));
    root.append(help);
    if(!list.length) return;
  }
  const table=el('table','compare-table');
  table.dataset.columns=list.length;
  const tr=el('tr');
  tr.append(el('th','',list.length+' von 3'));
  for(const l of list) {
    const th=el('th');
    th.scope='col';
    const a=linkTo(l,'compare-card');
    a.append(image(l.photos[coverIndex(l)]),el('span','',[l.comparison?.code,l.title].filter(Boolean).join(' · ')));
    th.append(a,button('Entfernen','text-action small',()=>toggleCompare(l),'close'));
    tr.append(th);
  }
  table.append(tr);
  const fields = [
    ['Standort',place],['Preis',l=>amount(l)+(l.price.amount!=null?pricePeriod(l):'')+(l.price.qualifier?' · '+l.price.qualifier:'')],
    ['Fläche',area],['Zimmer',rooms],['Schlafzimmer',l=>l.bedrooms ?? '–'],
    ...(feedback.user()?PROFILES:[]).map(name=>[name,l=>{
      const cell=el('span','comparison-vote');
      cell.dataset.home=l.id;
      cell.dataset.profile=name;
      renderVote(cell);
      return cell;
    }]),
    ['Preis pro m²',l=>l.area && l.price.amount!=null ? formatNumber(l.price.amount/l.area)+' '+l.price.currency : '–'],
    ['Bilder',l=>button(l.photos.length+' Fotos','text-action',()=>openGrid(l.photos),'camera')],
  ];
  if (list.some(l=>l.research?.length)) fields.push(['Suchlabels',l=>l.research?.map(researchLabel).join(' · ')||'–']);
  if (list.some(l=>l.residence)) fields.push(['Wohnanlage',l=>l.residence?.name||'–'],['Zugang',l=>l.residence?.access||'–']);
  for (const key of ['whirlpool','sharedWhirlpool','sharedPool','sharedSpa','sharedGym','sharedSports','whirlpoolPhoto','whirlpoolBasin','groupSpa','large','tub','largeShower','billiards','tableTennis','cinema','sauna','trainingPhoto','indoorPool','heatedPool','house','duplex','office','desks','terrace','sea','pool','gym']) {
    if (list.some(l=>indexListing(l).features.has(key))) fields.push([FEATURES[key],l=>indexListing(l).features.has(key) ? inline('check','Ja','inline green') : '–']);
  }
  if (list.some(l=>l.privateGym)) fields.push([FEATURES.privateGym,l=>{
    const gym=gymPhoto(l);
    if (gym>=0) return button('Bild '+(gym+1),'text-action',()=>openLarge(l.photos,gym),'camera');
    return l.privateGym ? 'Nur laut Inserat' : '–';
  }]);
  fields.push(['Ausstattung',l=>bullets(l.features)],['Preisdetails',l=>l.price.note||'–'],
    ['Quelle',l=>external(l.source.name,l.source.url)]);
  if (list.some(l=>l.alternativeSources?.length)) fields.push(['Weitere Angebote',l=>
    l.alternativeSources?.length ? bullets(l.alternativeSources.map(s=>external(s.title,s.url))) : '–']);
  for (const [name,fn] of fields) {
    const row=el('tr'), key=el('th','',name);
    key.scope='row';
    row.append(key);
    for (const l of list) {
      const cell=el('td');
      cell.append(fn(l));
      row.append(cell);
    }
    table.append(row);
  }
  root.append(el('p','small muted','Ein Strich bedeutet, dass die Angabe fehlt. Preise pro m² beziehen sich auf die Hauptanzeige.'));
  if (!feedback.user()) root.append(button('Für Bewertungen anmelden','text-action',()=>feedback.requireLogin(),'user'));
  if(list.length===3) root.append(el('p','compare-tip small muted','Seitlich wischen, um alle drei Angebote zu sehen.'));
  root.append(table);
}
function renderVote(cell) {
  const {home,profile}=cell.dataset;
  const viewer=feedback.user();
  const value=viewer ? voteFor(feedback.ratings.get(home),viewer,profile) : 'anonymous';
  if (cell.dataset.value===value) return;
  cell.dataset.value=value;
  if (value==='anonymous') cell.replaceChildren();
  else if (value==='hidden') cell.replaceChildren(concealedVote());
  else {
    const badge=el('span','vote-label '+value,VOTE_LABELS[value]);
    if (value!=='unrated') badge.prepend(icon(moodIcons[value]));
    cell.replaceChildren(badge);
  }
}

function setView(view) {
  grid.className=view==='list'?'list':'grid';
  for (const b of document.querySelectorAll('[data-view]')) b.setAttribute('aria-pressed',String(b.dataset.view===grid.className));
  save(viewKey,grid.className);
}
function createCard(l,eager,preview) {
  const card=el('article','card');
  const media=cardMedia(l,linkTo(l,'cover'),eager,preview);
  const rate=iconButton('Bewerten · '+l.title,'heart',()=>feedback.openRating(l),'round rate');
  const status=button('','status',()=>feedback.openRating(l));
  media.append(rate,status);
  if(l.status!=='new') media.append(el('span','listing-status',STATUS[l.status]));
  const body=el('div','card-body');
  const first=el('div','card-top');
  const tools=el('div','actions');
  const count=button('','comment-count',()=>openDetail(l,true));
  count.hidden=true;
  tools.append(count,compareButton(l));
  const value=filteredPrice(l,filters.current);
  first.append(price(l,value),tools);
  const title=el('h2','card-title');
  title.append(linkTo(l,'',l.title));
  title.title=l.title;
  const location=el('div','place');
  location.append(inline('pin',place(l)));
  if(l.comparison) {
    const id = button(l.comparison.code,'code',()=>goGroup(l));
    id.title=l.comparison.label;
    id.setAttribute('aria-label',l.comparison.code+' · Gruppe anzeigen');
    location.append(id);
  }
  const line=facts(l);
  const tags=el('div','card-tags');
  const available=indexListing(l).features;
  const visibleExtras=extraPhotos(l);
  for(const name of ['whirlpool','sharedWhirlpool','sharedSpa','sharedGym','sharedPool','sharedSports','privateGym','billiards','tableTennis','indoorPool','sauna','cinema','heatedPool','largeShower','trainingPhoto','house','duplex','sea','tub','terrace','desks','study','pool','penthouse','office']) {
    if (!available.has(name) || (name==='tub' && available.has('whirlpool')) ||
        (name==='trainingPhoto' && available.has('gymPhoto')) ||
        (name==='office' && (available.has('study')||available.has('desks')))) continue;
    let tagName=FEATURES[name];
    if (name==='sharedWhirlpool') tagName='Whirlpool · Anlage';
    if (name==='whirlpool') tagName=available.has('whirlpoolPhoto') ?
      (available.has('whirlpoolBasin') ? 'Whirlpoolbecken' : available.has('large') ? 'Großer Whirlpool' : 'Whirlpool')+' · Foto' : 'Whirlpool laut Inserat';
    if (name==='privateGym' && l.privateGym?.evidence==='listing') tagName='Eigenes Gym laut Inserat';
    if (['billiards','tableTennis','sauna','cinema'].includes(name) && !visibleExtras.has(name)) tagName+=' laut Inserat';
    if (name==='heatedPool') tagName='Pool beheizbar';
    const tag=el('span','tag',tagName);
    tags.append(tag);
    if (tags.children.length===2) break;
  }
  body.append(first,location,title,line);
  const note=value!==l.price.amount ? 'Zweitangebot · Hauptanzeige '+amount(l) : l.price.qualifier;
  if (note) body.append(el('p','qualifier small',note));
  body.append(tags);
  if (l.research?.length) body.append(researchBadges(l));
  card.append(media,body);
  card.addEventListener('click',e=>{
    if (!e.target.closest('button,a') && !window.getSelection()?.toString()) openDetail(l);
  });
  const entry={card,rate,status,count,value,preview};
  cards.set(l.id,entry);
  updateCard(l,entry);
  return card;
}
function updateCard(l,{rate,status,count}) {
  const viewer=feedback.user();
  const visible=feedback.ratings.get(l.id);
  const rating=visible?.[viewer]?.rating;
  const votes=rating ? visible : undefined;
  const total=feedback.counts.get(l.id)||0;
  if(rate.dataset.value!==(rating||'')) {
    rate.dataset.value=rating||'';
    rate.replaceChildren(icon(moodIcons[rating]||'heart'));
    label(rate,(rating?'Meine Bewertung ändern · '+RATINGS[rating]:'Bewerten')+' · '+l.title);
  }
  const signature=PROFILES.map(name=>votes?.[name]?.rating||'').join('/');
  if (status.dataset.votes!==signature) {
    status.dataset.votes=signature;
    status.hidden=!votes;
    status.replaceChildren();
    status.removeAttribute('title');
    status.removeAttribute('aria-label');
    if (votes) {
      const labels=[];
      for(const name of PROFILES) {
        const value=votes[name]?.rating || 'unrated';
        const tag=el('span','card-vote '+value);
        tag.append(name[0],el('span','name-tail',name.slice(1)));
        tag.append(value==='unrated' ? el('span','pending-vote','…') : icon(moodIcons[value]));
        status.append(tag);
        labels.push(name+' · '+VOTE_LABELS[value]);
      }
      label(status,labels.join(', ')+' · Bewertungen öffnen');
    }
  }
  if(count.dataset.value!==String(total)) {
    count.dataset.value=total;
    count.hidden=!total;
    if (total) label(count,total+(total===1?' Kommentar':' Kommentare')+' öffnen').replaceChildren(icon('chat'),String(total));
  }
}
function feedbackChanged() {
  if (!filters) return;
  const name=feedback.user();
  if (name!==previousUser) {
    if (!name && previousUser) filters.clearMood();
    previousUser=name;
    filters.sync();
    if ($('compare').open) {
      const position=$('comparison').scrollTop;
      renderComparison();
      $('comparison').scrollTop=position;
    }
  }
  for(const [id,entry] of cards) updateCard(byId.get(id),entry);
  for (const box of document.querySelectorAll('[data-rate]')) {
    feedback.updateRatingBox(box,byId.get(box.dataset.rate),!!box.closest('#rating-dialog'));
  }
  if (currentId && $('jump-comments')) {
    const n=feedback.counts.get(currentId)||0;
    $('jump-comments').replaceChildren(icon('chat'),el('span','',n ? 'Kommentare ('+n+')' : 'Kommentare'));
  }
  for (const cell of document.querySelectorAll('.comparison-vote')) renderVote(cell);
    filters.refreshPreview();
  if (filters.rated && !detail.open) renderCollection();
}
function renderCollection() {
  const list=filters.results();
  const locked=filters.rated && !feedback.user();
  const preview=previewMode(filters.current);
  const ids=locked ? 'login' : preview+':'+list.map(l=>l.id+':'+filteredPrice(l,filters.current)).join('|');
  if (visibleIds===ids) return;
  visibleIds=ids;
  const total=byId.size;
  $('results').textContent=locked?'–':list.length;
  $('results').setAttribute('aria-label',locked?'Anmeldung erforderlich':list.length+' von '+total+' Angeboten');
  const empty=$('empty');
  empty.hidden=!!list.length;
  if (locked) {
    empty.replaceChildren(icon('user'),el('h2','','Eure Bewertungen'),
      el('p','muted','Melde dich an, um nach euren Bewertungen zu filtern.'),
      button('Anmelden','btn primary',()=>feedback.requireLogin(renderCollection),'user'),
      button('Bewertungsfilter entfernen','text-action',filters.clearMood));
  } else if(!list.length) {
    empty.replaceChildren(icon('search'),el('h2','',total?'Keine passenden Angebote':'Noch keine Angebote'),
      el('p','muted',total?'Versuche es mit weniger Filtern oder einem anderen Suchbegriff.':'Füge eine Anzeige hinzu, um loszulegen.'),
      total?button('Filter zurücksetzen','btn secondary',filters.reset,'reset'):button('Wohnung hinzufügen','btn primary',()=>show($('add')),'plus'));
  }
  grid.replaceChildren(...list.map((l,i)=>{
    const entry=cards.get(l.id);
    return entry && entry.preview===preview && entry.value===filteredPrice(l,filters.current)
      ? entry.card : createCard(l,i<4,preview);
  }));
  syncComparison();
}

function mapFrame(l,expanded=false) {
  const view=l.mapsView;
  const frame=el('iframe','satellite');
  frame.title=(view.kind==='streetview'?'Street View':'Satellitenbild')+' · '+view.address;
  frame.referrerPolicy='strict-origin-when-cross-origin';
  frame.loading=expanded?'eager':'lazy';
  frame.allowFullscreen=true;
  frame.src=safeGoogleMapsEmbedUrl(view.embedUrl);
  return frame;
}
function mapBlock(l) {
  const block=section('Lage & Umgebung','location');
  const v=l.mapsView;
  if (v.status==='available' && safeGoogleMapsEmbedUrl(v.embedUrl)) {
    const precision={building:'Gebäude',street:'Ungefährer Standort · Straße',neighborhood:'Ungefährer Standort · Viertel'};
    const actions=el('div','map-actions');
    const title=inline('pin',v.address);
    block.append(title,el('p','muted small',precision[v.locationPrecision]+' · geprüft am '+formatDate(v.verifiedAt)));
    if (v.note) block.append(el('p','muted small',v.note));
    const expand=button('Karte vergrößern','text-action',()=>{
      $('map-title').textContent=v.address;
      $('map-display').replaceChildren(mapFrame(l,true),external('In Google Maps öffnen',safeGoogleMapsUrl(l.mapUrl),'text-action'));
      show($('map'));
    },'expand');
    actions.append(expand,external('Google Maps',safeGoogleMapsUrl(l.mapUrl),'text-action'));
    block.append(mapFrame(l),actions);
  } else {
    block.append(el('p','muted',v.reason||'Keine Karte verfügbar.'));
    if (safeGoogleMapsUrl(l.mapUrl)) block.append(external('Google Maps',l.mapUrl));
  }
  const a=l.neighborhood;
  paragraphs(block,a.summary);
  if (a.highlights.length) block.append(bullets(a.highlights));
  if (a.photos.length) block.append(button('Bilder aus der Umgebung','btn secondary',()=>openGrid(a.photos,'Umgebung'),'camera'));
  if (a.sources.length) {
    const sources=el('details','sources');
    sources.append(el('summary','','Quellen zur Umgebung'));
    for (const item of a.sources) sources.append(external(item.title,item.url));
    block.append(sources);
  }
  return block;
}
async function copyLink(l) {
  const url=base();
  url.searchParams.set('wohnung',l.id);
  try { await navigator.clipboard.writeText(url.href); toast('Link kopiert'); }
  catch {
    const field=el('input','copy-fallback');
    field.readOnly=true;
    field.value=url.href;
    field.setAttribute('aria-label','Angebotslink zum Kopieren');
    detail.querySelector('.scroll').prepend(field);
    field.focus();
    field.select();
    field.addEventListener('blur',()=>field.remove(),{once:true});
  }
}

function listingInfo(l) {
  const info=section(l.propertyKind==='house'?'Zum Haus':'Zur Wohnung','description');
  paragraphs(info,l.summary);
  const features=indexListing(l).features;
  const shortcuts=el('div','photo-shortcuts');
  const photosByIndex=new Map();
  function addShortcut(i,title,symbol='camera') {
    if (i<0) return;
    if (!photosByIndex.has(i)) photosByIndex.set(i,{titles:[],symbol});
    photosByIndex.get(i).titles.push(title);
  }
  const gym=gymPhoto(l);
  addShortcut(gym,'Gym');
  if (l.residence?.photo) addShortcut(l.photos.findIndex(p=>p.src===l.residence.photo),
    features.has('sharedWhirlpool') ? 'Whirlpool der Anlage' : 'Anlage');
  if (features.has('whirlpool') || features.has('tub')) {
    const jets=features.has('whirlpoolPhoto');
    addShortcut(spaPhoto(l),jets?'Whirlpool':'Badewanne',jets?'whirlpool':'tub');
  }
  for (const [key,i] of extraPhotos(l)) {
    if (!features.has(key) || (key==='trainingPhoto' && i===gym)) continue;
    addShortcut(i,key==='trainingPhoto'?'Fitnessgeräte':FEATURES[key]);
  }
  for (const [i,{titles,symbol}] of photosByIndex) {
    shortcuts.append(button(titles.join(' & ')+' ansehen · Bild '+(i+1),
      'btn subtle compact',()=>openLarge(l.photos,i),symbol));
  }
  if (shortcuts.childElementCount) info.append(shortcuts);
  if (l.residence) {
    const r=l.residence;
    const box=el('div','residence');
    const labels=el('div','actions');
    for(const key of r.shared) labels.append(el('span','tag',FEATURES[key]));
    const source=r.source===l.source.url ? 'Angaben im Inserat' : 'Angebot der Anlage';
    box.append(el('h3','',r.name),labels,el('p','small',r.access),external(source,r.source,'small alternative'));
    info.append(box);
  }
  if (l.description && l.description!==l.summary) paragraphs(info,l.description);
  if (l.features.length) {
    const list=el('ul','feature-list');
    for (const feature of l.features) {
      const item=el('li');
      item.append(icon('check'),feature);
      list.append(item);
    }
    info.append(el('h3','','Ausstattung'),list);
  }
  if (l.originalDescription) {
    const d=el('details','sources');
    d.append(el('summary','','Originalbeschreibung'),el('p','',l.originalDescription));
    info.append(d);
  }
  return info;
}
function listingSource(l) {
  const box=el('div','source-box');
  box.append(price(l),facts(l),el('p','small muted',[l.bedrooms!=null?l.bedrooms+' Schlafzimmer':'',l.areaLabel||'Fläche laut Anzeige'].filter(Boolean).join(' · ')));
  if (l.price.qualifier && !(l.areaLabel?.includes('m²') && /^\d+ m² innen \+/.test(l.price.qualifier)))
    box.append(el('strong','small',l.price.qualifier));
  if (l.price.note) box.append(el('p','small',l.price.note));
  box.append(external('Originalanzeige',l.source.url,'btn primary'));
  for (const s of l.alternativeSources||[]) box.append(external(s.title,s.url,'small alternative'));
  box.append(el('p','small muted',l.source.name+' · Stand '+formatDate(l.checkedAt)));
  const galleries=l.neighborhood.sources.filter(item=>item.gallery);
  if (galleries.length) {
    const sites=el('div','complex-gallery small');
    sites.append(inline('camera','Gebäude & Gelände'));
    for (const item of galleries) sites.append(external(item.gallery,item.url,'alternative'));
    box.append(sites);
  }
  return box;
}
function renderDetail(l) {
  currentId=l.id;
  originY=window.scrollY;
  originElement=document.activeElement;
  document.title=l.title+' · LeMeeLaPlace';
  const header=el('div','modal-head detail-head');
  const loc=el('div','inline');
  if (l.comparison) loc.append(button(l.comparison.code,'code',()=>goGroup(l,true)));
  loc.append(inline('pin',place(l)));
  const actions=el('div','actions');
  const comments=section('Kommentare & Reaktionen','feedback-block');
  const target=el('div');
  comments.append(target);
  const jump=button('','btn compact quiet',()=>comments.scrollIntoView({block:'start',behavior:smooth()}));
  jump.id='jump-comments';
  jump.setAttribute('aria-label','Zu den Kommentaren');
  const total=feedback.counts.get(currentId);
  jump.append(icon('chat'),el('span','',total?'Kommentare ('+total+')':'Kommentare'));
  actions.append(jump,compareButton(l,true),iconButton('Link kopieren','link',()=>copyLink(l)),closeButton(detail,l.propertyKind==='house'?'Haus schließen':'Wohnung schließen'));
  header.append(loc,actions);
  const content=el('div','scroll detail-scroll');
  const title=el('h2','',l.title);
  title.id='detail-title';
  const intro=el('div','intro');
  intro.append(title,el('p','muted',[l.district,displayCity(l.city),l.country].filter(Boolean).join(', ')));
  if (l.status!=='new') intro.append(el('span','tag',STATUS[l.status]));
  if (l.research?.length) intro.append(researchBadges(l,true));
  const columns=el('div','columns');
  const left=el('div','details-copy');
  const right=el('aside');
  const rating=section('Unsere Bewertungen','detail-rating');
  rating.append(feedback.ratingControls(l));
  left.append(listingInfo(l),mapBlock(l));
  if (l.openQuestions.length) {
    const questions=section('Offene Fragen');
    questions.append(bullets(l.openQuestions));
    left.append(questions);
  }
  const meta=el('div','more-data small muted');
  if (l.comparison) meta.append(button(l.comparison.label,'text-action',()=>goGroup(l,true)));
  meta.append(el('p','','Gespeichert am '+formatDate(l.addedAt)+' · '+l.id));
  left.append(meta);
  right.append(listingSource(l),rating,comments);
  columns.append(left,right);
  content.append(intro,collage(l),columns);
  detail.replaceChildren(header,content);
  syncComparison();
  show(detail);
  feedback.mount(l.id,target);
}
function openDetail(l,jump=false) {
  if (detail.open) return;
  reopenCompare=$('compare').open;
  if (reopenCompare) $('compare').close();
  const url=filters.toUrl(base());
  url.searchParams.set('wohnung',l.id);
  history.pushState({fromGrid:true},'',url);
  renderDetail(l);
  if(jump) detail.querySelector('.feedback-block').scrollIntoView({block:'start'});
}
function clearDetail() {
  if (!currentId) return;
  const id=currentId;
  currentId='';
  feedback.unmount(id);
  detail.replaceChildren();
  document.title=initialTitle;
  if (originElement?.isConnected) originElement.focus({preventScroll:true});
  window.scrollTo({top:originY,behavior:'instant'});
}
function backToCollection() {
  if (afterClose) {
    const next=afterClose;
    afterClose=null;
    next();
  } else if (reopenCompare) {
    renderComparison();
    show($('compare'));
  } else if (filters.rated) renderCollection();
  reopenCompare=false;
}
function route() {
  const params=new URLSearchParams(location.search);
  const id=params.get('wohnung');
  if (currentId && currentId!==id) {
    for (const d of document.querySelectorAll('dialog[open]:not(#detail)')) d.close();
    detail.close();
    clearDetail();
  }
  filters.restore();
  renderCollection();
  if (id && byId.has(id)) {
    if (!currentId) renderDetail(byId.get(id));
  } else {
    if (id) {
      toast('Dieses Angebot ist nicht in der Sammlung.');
      history.replaceState({},'',filters.toUrl(base()));
    }
    backToCollection();
    if (location.hash==='#austausch' && !$('board').open) openBoard();
  }
}
detail.addEventListener('close',()=>{
  if (!currentId || detail.open) return;
  clearDetail();
  if (history.state?.fromGrid) history.back();
  else {
    history.replaceState({},'',filters.toUrl(base()));
    backToCollection();
  }
});
function openBoard() {
  show($('board'));
  feedback.mount('board',$('board-body'));
}
function setupActions() {
  $('open-board').addEventListener('click',openBoard);
  $('board').addEventListener('close',()=>{
    feedback.unmount('board');
    $('board-body').replaceChildren();
    if (location.hash==='#austausch') history.replaceState({},'',filters.toUrl(base()));
  });
  $('map').addEventListener('close',()=>$('map-display').replaceChildren());
  $('open-compare').addEventListener('click',()=>{renderComparison();show($('compare'));});
  document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.view)));
  $('open-add').addEventListener('click',()=>show($('add')));
  $('add-form').addEventListener('input',()=>{$('prompt-result').hidden=true;});
  $('add-form').addEventListener('submit',e=>{
    e.preventDefault();
    const url=safeUrl($('listing-url').value.trim());
    if (!url) { toast('Bitte einen gültigen HTTPS-Link eingeben.'); return; }
    const note=$('listing-note').value.trim();
    $('prompt-text').value=[
      'Bitte füge diese Wohnung zu LeMeeLaPlace hinzu.',url,'',
      'Öffne https://github.com/Xripture/LeMeeLaPlace und lies AGENTS.md sowie docs/DATA_FORMAT.md.',
      'Prüfe die Anzeige, die Ausstattung und die Umgebung. Archiviere alle verfügbaren Fotos mit Bildnachweisen und prüfe jedes Foto.',
      'Ergänze eine verschiebbare und zoombare Google-Maps-Satellitenansicht oder Street View des geprüften Standorts sowie den direkten Link in einem neuen Tab.',
      'Belege Quellen, benenne Unsicherheiten und erhalte alle bisherigen Einträge, IDs und Kommentare. Prüfe und veröffentliche die Änderung.',
      note?'\nUnsere Notiz\n'+note:'',
    ].join('\n');
    $('prompt-result').hidden=false;
    $('prompt-text').focus();
  });
  $('copy-prompt').addEventListener('click',async()=>{
    try { await navigator.clipboard.writeText($('prompt-text').value); toast('Kopiert. Jetzt im Chat einfügen.'); }
    catch { $('prompt-text').select(); toast('Bitte den markierten Auftrag kopieren.'); }
  });
  $('to-top').addEventListener('click',()=>window.scrollTo({top:0,behavior:smooth()}));
  window.addEventListener('scroll',()=>{ $('to-top').hidden=window.scrollY<800; },{passive:true});
  window.addEventListener('popstate',route);
}

async function load() {
  setupUI();
  setupPhotos();
  const response=await fetch('data/listings.json',{cache:'no-cache'});
  if (!response.ok) throw new Error('HTTP '+response.status);
  const data=await response.json();
  const errors=validateData(data);
  if (errors.length) throw new Error(errors.join('\n'));
  for(const l of data.listings) byId.set(l.id,l);
  const restored=read(compareKey,[],'sessionStorage');
  if(Array.isArray(restored)) for(const id of restored) if(byId.has(id) && selected.size<3) selected.add(id);
  feedback=createFeedback(feedbackChanged);
  filters=createFilters(data.listings,feedback,renderCollection);
  setupActions();
  setView(read(viewKey,'grid'));
  $('loading').hidden=true;
  route();
  if(!currentId && !$('board').open) feedback.refresh();
}
load().catch(error=>{
  console.error('Sammlung konnte nicht geladen werden',error);
  $('loading').hidden=true;
  $('empty').hidden=false;
  $('empty').replaceChildren(el('h2','','Sammlung konnte nicht geladen werden'),button('Erneut versuchen','btn primary',()=>location.reload(),'reset'));
});
