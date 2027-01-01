import {canPreviewBaths, privateGymSearch, FEATURES, MOODS, PROFILES, RESEARCH, VOTE_LABELS, STATUS, displayCity, districtOf, formatNumber, indexListing, needsRatings, ranges, researchLabel, selectListings} from './model.mjs?v=20270101-2';
import {$, button, el, icon, show} from './ui.mjs?v=20270101-2';

const quick = ['whirlpool','sharedWhirlpool','tub','duplex','office','sea','terrace','pool'];
const featureSets = [
  ['Gemeinsam nutzbare Bereiche',['sharedWhirlpool','sharedSpa','sharedPool','sharedGym','sharedSports']],
  ['Bad & Wellness',['whirlpool','whirlpoolPhoto','whirlpoolListing','whirlpoolBasin','large','groupSpa','double','tub','free','shower','largeShower','sauna','spa']],
  ['Sport & Freizeit',['billiards','tableTennis','cinema','gym','privateGym','gymPhoto','trainingPhoto','pool','indoorPool','heatedPool']],
  ['Wohnen & Ausblick',['house','duplex','penthouse','terrace','roof','balcony','sea','mountains']],
  ['Arbeiten',['office','study','desk','desks']],
  ['Weitere Ausstattung',['ac','dishwasher','lift','parking','pets']],
];
const rangeLabels = {price:'Preis',area:'Fläche',rooms:'Zimmer'};
const presets = {price:[1500,2000,2200,2800],area:[80,100,130,150,200],rooms:[2,3,4,5]};
const rangeKeys = key => [key+'Min',key+'Max'];
const fixed = {query:'search',comparison:'vergleich',research:'auswahl',photos:'bilder',country:'land',city:'city',district:'district',portal:'portal',
  jameel:'jameel',leonora:'leonora',
  alternatives:'alternatives',bedroomsMin:'bedroomsMin',
  status:'status',type:'type',currency:'currency',mood:'mood',features:'features',sort:'sort'};
for (const k of ranges.flatMap(rangeKeys)) fixed[k]=k;
const blank = () => ({features:[],sort:'recommended'});
const unique = list => [...new Set(list.filter(Boolean))].sort((a,b)=>a.localeCompare(b,'de'));
const anyRange = (f,key) => rangeKeys(key).some(k=>f[k]!==undefined && f[k]!=='');
const cities = list => unique(list.map(l=>l.city)).sort((a,b)=> Number(b==='Tbilisi')-Number(a==='Tbilisi'));
const entries = values => Object.fromEntries(values.map(v=>[v,v]));
const choice = (options, name, empty, current) => {
  const select=el('select');
  select.name=name;
  select.replaceChildren(new Option(empty,''),...Object.entries(options).map(([val,label])=>new Option(label,val)));
  select.value=current||'';
  return select;
};
const field = (title, control) => {
  const label = el('label','field',title);
  label.append(control);
  return label;
};

function rangeText(f,k) {
  if (!anyRange(f,k)) return rangeLabels[k];
  const [a,b] = rangeKeys(k).map(key=>f[key]!=='' && f[key]!=null ? formatNumber(Number(f[key])) : '');
  const unit = k==='area' ? ' m²' : k==='rooms' ? ' Zi.' : f.currency ? ' '+f.currency : '';
  return (a && b ? a+'–'+b : a ? 'ab '+a : 'bis '+b) + unit;
}
function count(f) {
  return ['query','city','district','country','comparison','research','portal','status','type','mood','jameel','leonora','alternatives','bedroomsMin'].filter(k=>f[k]).length +
    Number(!!f.currency && !anyRange(f,'price')) +
    ranges.filter(k=>anyRange(f,k)).length + f.features.length;
}

export function createFilters(list, feedback, changed) {
  const cityNames = Object.fromEntries(cities(list).map(c=>[c,displayCity(c)]));
  const countries = entries(unique(list.map(l=>l.country)));
  const portals = entries(unique(list.map(l=>indexListing(l).site)));
  const groups = Object.fromEntries(list.filter(l=>l.comparison).reverse().map(l=>[l.comparison.id,l.comparison.label]));
  const labelOrder=Object.keys(RESEARCH);
  const searches=unique(list.flatMap(l=>l.research||[])).sort((a,b)=>
    b.slice(-10).localeCompare(a.slice(-10)) || labelOrder.indexOf(a.split('-')[0])-labelOrder.indexOf(b.split('-')[0]));
  const research=Object.fromEntries(searches.map(id=>[id,researchLabel(id)]));
  const currencies = entries(unique(list.map(l=>l.price.currency)));
  const types={rent:'Miete',buy:'Kauf'};
  const values={city:cityNames,country:countries,portal:portals,district:entries(unique(list.map(districtOf))),
    alternatives:{'1':'Günstigere Zweitangebote'},
    bedroomsMin:Object.fromEntries([1,2,3,4,5].map(n=>[n,'Ab '+n+' Schlafzimmer'+(n===1?'':'n')])),
    comparison:groups,research,photos:{bad:'Badfotos'},currency:currencies,mood:MOODS,jameel:VOTE_LABELS,leonora:VOTE_LABELS,
    status:STATUS,type:types,sort:entries([...$('sort').options].map(o=>o.value))};
  const form=$('filter-form'), rangeForm=$('range-form');
  const rangeButtons = new Map(), chips = new Map();
  let f=blank(), rangeKey, searchTimer;

  function fromUrl() {
    const params=new URLSearchParams(location.search);
    const next=blank();
    for(const [key,param] of Object.entries(fixed)) {
      let val=params.get(param);
      if (!val) continue;
      if (key==='query') next.query=val.slice(0,180);
      else if (key==='features') next.features=[...new Set(val.split(',').filter(v=>Object.hasOwn(FEATURES,v)))];
      else if (values[key]) {
        // Old links asked for two missing votes. Only the viewer's is known.
        if (key==='mood' && val==='unrated') val='todo';
        if (key==='city' && val.toLowerCase()==='tiflis') val='Tbilisi';
        if (key==='country' && Object.keys(countries).length<2) continue;
        if (key==='district' && ['Chughureti','New Boulevard'].includes(val)) val=districtOf({district:val});
        if (Object.hasOwn(values[key],val)) next[key]=val;
      } else if (/^\d{1,9}(?:\.\d{1,2})?$/.test(val)) next[key]=val;
    }
    if (!canPreviewBaths(next)) delete next.photos;
    return next;
  }
  function toUrl(url) {
    for (const [k,param] of Object.entries(fixed)) {
      const val=k==='features' ? f.features.join(',') : f[k];
      if (!val || (k==='sort' && val==='recommended')) url.searchParams.delete(param);
      else url.searchParams.set(param,val);
    }
    return url;
  }
  function commit(next) {
    clearTimeout(searchTimer);
    if (needsRatings(next) && !feedback.user() && !feedback.connecting) {
      feedback.requireLogin(()=>commit(next));
      sync();
      return;
    }
    if (!canPreviewBaths(next)) delete next.photos;
    f=next;
    sync();
    history.replaceState(history.state,'',toUrl(new URL(location.href)));
    changed();
  }
  function reset() {
    commit({...blank(),sort:f.sort});
    window.scrollTo({top:0,behavior:'instant'});
  }
  function renderApplied() {
    const box=$('applied');
    box.replaceChildren();
    box.hidden=!count(f);
    const remove=(title,keys)=>{
      const b=button(title,'applied',()=>{
        const next={...f};
        keys.forEach(k=>delete next[k]);
        commit(next);
      });
      b.append(icon('close'));
      b.setAttribute('aria-label',title+' entfernen');
      box.append(b);
    };
    for (const k of ['district','country','research','comparison','status','type','portal','alternatives','bedroomsMin']) if (f[k]) remove(values[k][f[k]],[k]);
    if (f.currency && !anyRange(f,'price')) remove(f.currency,['currency']);
    for (const k of ['city','mood']) if (f[k]) remove(values[k][f[k]],[k,'district'].slice(0,k==='city'?2:1));
    for (const name of PROFILES) {
      const k=name.toLowerCase();
      if (f[k]) remove(name+' · '+VOTE_LABELS[f[k]],[k]);
    }
    for (const k of ranges) if (anyRange(f,k)) remove((k==='price'?'Preis ':'')+rangeText(f,k),
      k==='price'?[...rangeKeys(k),'currency']:rangeKeys(k));
    for (const k of f.features) {
      if (quick.includes(k) || k==='gymPhoto') continue;
      const b=button(FEATURES[k],'applied',()=>toggle(k));
      b.append(icon('close'));
      b.setAttribute('aria-label',FEATURES[k]+' entfernen');
      box.append(b);
    }
    if (privateGymSearch(f)) {
      const gym=button('Nur mit Gym-Foto','chip gym-choice',()=>{
        toggle('gymPhoto');
        box.querySelector('.gym-choice')?.focus({preventScroll:true});
      },'camera');
      gym.setAttribute('aria-pressed',String(f.features.includes('gymPhoto')));
      box.append(gym);
    }
    if (canPreviewBaths(f)) {
      const photos=button('Badfotos zuerst','chip bath-choice',()=>{
        commit({...f,photos:f.photos==='bad'?'':'bad'});
        box.querySelector('.bath-choice')?.focus({preventScroll:true});
      },'tub');
      photos.setAttribute('aria-pressed',String(f.photos==='bad'));
      photos.title='Wenn ein Wannenfoto vorhanden ist, erscheint es zuerst auf der Karte.';
      box.append(photos);
    }
    box.append(button('Alle zurücksetzen','text-action',reset,'reset'));
  }
  function sync() {
    if ($('search').value!==(f.query||'')) $('search').value=f.query||'';
    for(const key of ['sort','city','mood','research']) {
      const s=$(key);
      s.value=f[key]||'';
      const caption=s.selectedOptions[0]?.textContent || '';
      // The removable filter below the picker already displays the full dated label.
      $(key+'-text').textContent=key==='research' ? s.options[0].textContent : caption;
      if(key==='research') s.title=caption;
      $(key+'-box')?.classList.toggle('selected',!!f[key]);
    }
    for (const [key,b] of rangeButtons) {
      b.querySelector('.range-long').textContent=rangeText(f,key);
      b.setAttribute('aria-label',rangeLabels[key]+(anyRange(f,key)?' '+rangeText(f,key):''));
      b.classList.toggle('selected',anyRange(f,key));
    }
    for (const [id,chip] of chips) chip.setAttribute('aria-pressed',String(f.features.includes(id)));
    $('filter-count').textContent=count(f);
    $('filter-count').hidden=!count(f);
    renderApplied();
    const hints=[];
    if (f.features.some(k=>k.startsWith('shared')))
      hints.push('Zugang, Saisonzeiten und mögliche Aufpreise stehen beim jeweiligen Angebot.');
    if (needsRatings(f) && feedback.user() && (f[feedback.user()==='Jameel'?'leonora':'jameel'] || (f.mood && !['todo','mine'].includes(f.mood))))
      hints.push('Die andere Stimme zählt im Filter erst nach deiner eigenen Bewertung.');
    if ((anyRange(f,'price') || ['price','expensive'].includes(f.sort)) && !f.currency && Object.keys(currencies).length>1)
      hints.push('Preise je Währung ohne Umrechnung.');
    if (['large','double','groupSpa','whirlpoolBasin'].some(key=>f.features.includes(key)))
      hints.push('Größe nach Fotos und Anzeigen. Sitzplätze und Maße bitte vorab bestätigen.');
    $('filter-hint').hidden=!hints.length;
    $('filter-hint').textContent=hints.join(' ');
  }
  function toggle(key) {
    commit({...f,features:f.features.includes(key) ? f.features.filter(k=>k!==key) : [...f.features,key]});
  }
  function locationChange(city) {
    const next={...f,city,district:''};
    if (city && !list.some(l=>l.city===city && l.country===f.country)) next.country='';
    commit(next);
  }
  function amountFields(key, draft) {
    const group=el('fieldset','range-fields');
    const title=key==='price' ? 'Preis pro Monat' : key==='area' ? 'Fläche in m²' : 'Zimmer';
    group.append(el('legend','',title));
    const inputs=el('div','two');
    const [lo,hi] = rangeKeys(key).map((name,i)=>{
      const input=el('input');
      input.name=name;
      input.type='number';
      input.inputMode=key==='price'?'numeric':'decimal';
      input.step='any';
      input.min='0';
      input.max='999999999';
      input.placeholder=i?'Kein Limit':'0';
      input.value=draft[name]??'';
      inputs.append(field(i?'Bis':'Von',input));
      return input;
    });
    const buttons=el('div','presets');
    const refresh=()=>{
      const conflict = lo.value!=='' && hi.value!=='' && lo.valueAsNumber>hi.valueAsNumber;
      hi.setCustomValidity(conflict?'Der Höchstwert liegt unter dem Mindestwert.':'');
      for(const b of buttons.children) b.setAttribute('aria-pressed',String((key==='price'?hi:lo).value===b.value));
    };
    for(const n of presets[key]) {
      const b=button((key==='price'?'bis ':'ab ')+formatNumber(n)+(key==='area'?' m²':''),'chip',()=>{
        const input=key==='price'?hi:lo;
        input.value=input.value===String(n)?'':n;
        input.dispatchEvent(new Event('input',{bubbles:true}));
      });
      b.value=n;
      buttons.append(b);
    }
    group.append(inputs,buttons);
    if (key==='price') {
      if (Object.keys(currencies).length>1)
        group.append(field('Währung',choice(currencies,'currency','Alle · ohne Umrechnung',draft.currency)));
      const alt=el('input');
      alt.type='checkbox';
      alt.name='alternatives';
      alt.value='1';
      alt.checked=draft.alternatives==='1';
      const item=el('label','check');
      item.append(alt,'Günstigere Zweitangebote einbeziehen');
      group.append(item,el('p','muted small','Dann zählt der günstigste passende Preis für dieselbe Wohnung. Beide Anzeigen sind in den Details verlinkt.'));
    }
    if (key==='rooms') {
      group.append(field('Schlafzimmer',choice(values.bedroomsMin,'bedroomsMin','Beliebig',draft.bedroomsMin)));
    }
    group.addEventListener('input',refresh);
    refresh();
    return group;
  }
  function readForm(source) {
    const next={...f};
    if (source===form && form.dataset.reset==='true') delete next.query;
    const data=new FormData(source);
    for (const [key,val] of data) if (key!=='features') next[key]=val;
    if ((source===form || rangeKey==='price') && !data.has('alternatives')) delete next.alternatives;
    if (source===form) next.features=data.getAll('features');
    return next;
  }
  function preview(source) {
    const next=readForm(source);
    const saveButton=source===form?$('apply'):$('range-apply');
    if (needsRatings(next) && !feedback.user()) { saveButton.textContent='Anmelden & filtern'; return; }
    const n=selectListings(list,next,feedback.ratings,feedback.user()).length;
    saveButton.textContent=n+(n===1?' Angebot':' Angebote')+' anzeigen';
  }
  function openRange(key) {
    rangeKey=key;
    $('range-title').textContent=rangeLabels[key];
    $('range-body').replaceChildren(amountFields(key,f));
    preview(rangeForm);
    show($('range-dialog'));
  }
  function full(draft) {
    const body=$('filter-body');
    form.dataset.reset=String(draft!==f);
    body.replaceChildren();
    const where=el('div','two');
    const nation=choice(countries,'country','Alle Länder',draft.country);
    const city=choice(cityNames,'city','Alle Städte',draft.city);
    const district=choice(values.district,'district','Alle Viertel',draft.district);
    const rating=choice(MOODS,'mood','Alle Bewertungen',draft.mood);
    function options() {
      const subset=list.filter(l=>!nation.value || l.country===nation.value);
      const validCities=cities(subset);
      const old=city.value;
      city.replaceChildren(new Option('Alle Städte',''),...validCities.map(c=>new Option(cityNames[c],c)));
      if (validCities.includes(old)) city.value=old;
      const districts=unique(subset.filter(l=>!city.value || l.city===city.value).map(districtOf));
      const before=district.value;
      district.replaceChildren(new Option('Alle Viertel',''),...districts.map(s=>new Option(s,s)));
      if (districts.includes(before)) district.value=before;
    }
    options();
    nation.addEventListener('input',options);
    city.addEventListener('input',options);
    if (Object.keys(countries).length>1) where.append(field('Land',nation));
    if (searches.length) where.append(field('Suchlabel',choice(research,'research','Alle Suchlabels',draft.research)));
    where.append(field('Stadt',city),field('Viertel',district),field('Bewertungen',rating));
    for (const name of PROFILES) {
      const k=name.toLowerCase();
      where.append(field(name,choice(VOTE_LABELS,k,'Beliebig',draft[k])));
    }
    body.append(where,el('p','muted small','Die andere Stimme wird bei jedem Angebot erst nach deiner Bewertung sichtbar und filterbar.'),...ranges.map(k=>amountFields(k,draft)));
    for (const [title,keys] of featureSets) {
      const group=el('fieldset','checklist');
      const checks=el('div','two');
      group.append(el('legend','',title),checks);
      if (title==='Gemeinsam nutzbare Bereiche') group.append(el('p','muted small','Diese Filter erfassen ausdrücklich belegte Angebote in der Anlage. Für einen eigenen Whirlpool wähle „Privater Whirlpool“ unter „Bad & Wellness“.'));
      for(const k of keys) {
        const c=el('input');
        c.type='checkbox';
        c.name='features';
        c.value=k;
        c.checked=draft.features.includes(k);
        const item=el('label','check');
        item.append(c,FEATURES[k]);
        checks.append(item);
      }
      if (title==='Bad & Wellness') group.append(el('p','muted small','„Großes Whirlpoolbecken mit Foto“ zeigt die großen Einzelbecken. „Großer Whirlpool“ umfasst auch breite Badewannen mit Düsen. Kopfstützen geben einen Anhaltspunkt für die Zahl der Plätze.'));
      if (title==='Sport & Freizeit') group.append(el('p','muted small','„Fitnessgeräte im Bild“ zeigt auch einzelne Geräte in Wohnräumen. „Eigenes Gym“ setzt einen privaten Trainingsraum voraus. Für ein beheizbares Hallenbad beide Poolfilter wählen.'));
      body.append(group);
    }
    const other=el('fieldset','more');
    const extra=el('div','two');
    extra.append(field('Auswahl',choice(groups,'comparison','Alle Gruppen',draft.comparison)),
      field('Portal',choice(portals,'portal','Alle Portale',draft.portal)));
    if (unique(list.map(l=>l.status)).length>1 || draft.status) extra.append(field('Inseratsstatus',choice(STATUS,'status','Alle Inserate',draft.status)));
    if (unique(list.map(l=>l.type)).length>1 || draft.type) extra.append(field('Angebot',choice(types,'type','Alle Angebote',draft.type)));
    other.append(el('legend','','Quelle & Auswahl'),extra);
    body.append(other);
    preview(form);
  }
  // A listing cannot be backed by a whirlpool photo and by text alone.
  form.addEventListener('input',({target})=>{
    if (target.name!=='features' || !target.checked) return;
    const photoOptions=['whirlpoolPhoto','whirlpoolBasin'];
    if (target.value!=='whirlpoolListing' && !photoOptions.includes(target.value)) return;
    const conflicts=target.value==='whirlpoolListing' ? photoOptions : ['whirlpoolListing'];
    for (const item of form.querySelectorAll('input[name="features"]:checked')) {
      if (conflicts.includes(item.value)) item.checked=false;
    }
  });
  for(const source of [form,rangeForm]) {
    source.addEventListener('input',()=>preview(source));
    source.addEventListener('submit',e=>{
      e.preventDefault();
      const next=readForm(source);
      source.closest('dialog').close();
      commit(next);
    });
  }
  $('open-filters').addEventListener('click',()=>{full(f);show($('filter-dialog'));});
  $('clear-filters').addEventListener('click',()=>{
    full(blank());
    $('filter-body').scrollTop=0;
  });
  $('clear-range').addEventListener('click',()=>{
    $('range-body').replaceChildren(amountFields(rangeKey,blank()));
    preview(rangeForm);
  });
  for(const key of ranges) {
    const b=button('','picker',()=>openRange(key),key);
    b.append(el('span','range-long',rangeLabels[key]),el('span','range-short',rangeLabels[key]),icon('down'));
    b.setAttribute('aria-haspopup','dialog');
    rangeButtons.set(key,b);
    $('ranges').append(b);
  }
  for(const k of quick) {
    const chip=button(FEATURES[k],'chip',()=>toggle(k),k);
    $('quick').append(chip);
    chips.set(k,chip);
  }
  $('city').replaceChildren(...choice(cityNames,'','Alle Städte').children);
  $('research-box').hidden=!searches.length;
  $('research').replaceChildren(...choice(research,'','Suchlabels').children);
  $('research').addEventListener('change',e=>commit({...f,research:e.target.value}));
  $('mood').replaceChildren(...choice(MOODS,'','Bewertung').children);
  $('city').addEventListener('change',e=>locationChange(e.target.value));
  $('mood').addEventListener('change',e=>commit({...f,mood:e.target.value}));
  $('sort').addEventListener('change',e=>commit({...f,sort:e.target.value}));
  $('search').addEventListener('input',e=>{
    f.query=e.target.value;
    clearTimeout(searchTimer);
    searchTimer=setTimeout(()=>commit(f),120);
  });
  f=fromUrl();
  sync();
  function refreshPreview() {
    if ($('filter-dialog').open) preview(form);
    if ($('range-dialog').open) preview(rangeForm);
  }
  return {reset,sync,toUrl,fromUrl,refreshPreview,
    get current(){return f;},
    restore(){ f=fromUrl(); sync(); },
    get rated(){return needsRatings(f);},
    clearMood(){ if (needsRatings(f)) commit({...f,mood:'',jameel:'',leonora:''}); },
    group(comparison){ commit({...blank(),comparison}); },
    research(id){ commit({...f,research:id}); },
    results(){ return needsRatings(f) && !feedback.user() ? [] : selectListings(list,f,feedback.ratings,feedback.user()); }};
}
