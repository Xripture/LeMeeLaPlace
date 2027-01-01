export const STATUS = Object.freeze({new:'Neu entdeckt',favorite:'Favorit',viewing:'Besichtigung',rejected:'Ausgeschlossen',unavailable:'Nicht mehr verfügbar'});
// A property can belong to several searches without changing its ID, its
// original comparison group or the date it first appeared in the collection.
export const RESEARCH = Object.freeze({
  jameel:'Jameel manuell', whirlpool:'Whirlpool', anlagen:'Wohnanlagen & Hotels',
  luxus:'Luxus', krtsanisi:'Krtsanisi', gym:'Eigenes Gym',
  umland:'Kleinere Städte & Umland', extras:'Umland mit Extras', resorts:'Küste & Wohnanlagen'
});
export function researchLabel(id) {
  const match=typeof id==='string' && id.match(/^([a-z]+)-(\d{4}-\d{2}-\d{2})$/);
  if (!match || !Object.hasOwn(RESEARCH,match[1])) return '';
  const date=new Date(match[2]+'T00:00:00Z');
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0,10)!==match[2]) return '';
  return match[2].split('-').reverse().join('.')+' · '+RESEARCH[match[1]];
}
export function safeUrl(value, {asset=false}={}) {
  if(typeof value!=='string'||!value||/[\u0000-\u0020\\]/.test(value)) return '';
  if(asset && /^assets\/[a-zA-Z0-9_./-]+$/.test(value) && !value.split('/').includes('..')) return value;
  try { const u=new URL(value); return u.protocol==='https:'&&!u.username&&!u.password ? u.href : ''; } catch { return ''; }
}
export function safeGoogleMapsUrl(value) {
  const safe=safeUrl(value); if(!safe)return '';
  const u=new URL(safe);
  return u.origin==='https://www.google.com'&&u.pathname.startsWith('/maps/') ? safe : '';
}
export function safeGoogleMapsEmbedUrl(value) {
  const safe=safeGoogleMapsUrl(value); if(!safe)return '';
  const u=new URL(safe);
  return u.pathname==='/maps/embed'&&!!u.searchParams.get('pb') ? safe : '';
}
export function validateData(data) {
  const errors=[]; const ids=new Set(); const comparisonCodes=new Set(); const comparisonLabels=new Map();
  const check=(test,message)=>{if(!test) errors.push(message);};
  check(data?.version===1,'version muss 1 sein');
  if(!Array.isArray(data?.listings)) return [...errors,'listings muss ein Array sein'];
  for(const [i,l] of data.listings.entries()) {
    const name=`Eintrag ${i+1}`;
    if(!l || typeof l!=='object'){errors.push(`${name}: kein Objekt`);continue;}
    check(typeof l.id==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(l.id),`${name}: ungültige ID`);
    check(!ids.has(l.id),`${name}: doppelte ID`); ids.add(l.id);
    if (l.propertyKind!==undefined) check(['apartment','house'].includes(l.propertyKind),name+': unbekannte Objektart');
    if (l.whirlpoolEvidence!==undefined) check(l.whirlpoolEvidence==='listing',name+': ungültiger Whirlpoolnachweis');
    if (l.residence!==undefined) {
      const r=l.residence;
      check(typeof r?.name==='string' && !!r.name.trim() && typeof r?.access==='string' && !!r.access.trim(),
        name+': Name und Zugang zur Wohnanlage fehlen');
      check(Array.isArray(r?.shared) && r.shared.length>0 && new Set(r.shared).size===r.shared.length &&
        r.shared.every(key=>typeof key==='string' && Object.hasOwn(SHARED,key)),
        name+': ungültige Gemeinschaftsausstattung');
      const sources=[l.source,...(Array.isArray(l.neighborhood?.sources)?l.neighborhood.sources:[])];
      check(!!safeUrl(r?.source) && sources.some(s=>s?.url===r.source),name+': Quelle zur Wohnanlage fehlt');
      if (r?.photo!==undefined) check(Array.isArray(l.photos) && l.photos.some(p=>p?.src===r.photo),
        name+': Foto der Anlage fehlt in der Galerie');
    }
    if (l.privateGym!==undefined || (Array.isArray(l.research) && l.research.some(id=>typeof id==='string' && id.startsWith('gym-')))) {
      check(hasPrivateGym(l),name+': eigenes Gym braucht einen Inseratshinweis oder ein Foto aus der Galerie');
    }
    if (l.research!==undefined) {
      check(Array.isArray(l.research) && l.research.every(researchLabel) &&
        new Set(l.research).size===l.research.length,`${name}: ungültige oder doppelte Suchmarkierung`);
    }
    if(l.comparison!==undefined){
      const group=l.comparison;
      check(group&&typeof group==='object',`${name}: Vergleichsgruppe muss ein Objekt sein`);
      check(typeof group?.id==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(group.id),`${name}: ungültige Vergleichsgruppen-ID`);
      check(typeof group?.label==='string'&&!!group.label.trim(),`${name}: Vergleichsname fehlt`);
      check(typeof group?.code==='string'&&/^[A-Z]{2}-\d{2,}$/.test(group.code),`${name}: ungültige Vergleichskennung`);
      const code=`${group?.id}:${group?.code}`;
      check(!comparisonCodes.has(code),`${name}: doppelte Kennung innerhalb der Vergleichsgruppe`); comparisonCodes.add(code);
      if(comparisonLabels.has(group?.id))check(comparisonLabels.get(group?.id)===group?.label,`${name}: uneinheitlicher Vergleichsname`);
      else comparisonLabels.set(group?.id,group?.label);
    }
    for(const key of ['title','city','country','summary','addedAt','checkedAt']) check(typeof l[key]==='string'&&l[key].trim().length>0,`${name}: ${key} fehlt`);
    for(const key of ['addedAt','checkedAt']) check(/^\d{4}-\d{2}-\d{2}$/.test(l[key]||'')&&!Number.isNaN(Date.parse(l[key])),`${name}: ungültiges Datum ${key}`);
    check(Object.hasOwn(STATUS,l.status),`${name}: ungültiger Status`);
    check(['rent','buy'].includes(l.type),`${name}: type muss rent oder buy sein`);
    check(!!safeUrl(l.source?.url),`${name}: sichere Quellen-URL erforderlich`);
    check(typeof l.source?.name==='string'&&!!l.source.name,`${name}: Quellenname fehlt`);
    if (l.alternativeSources !== undefined) {
      check(Array.isArray(l.alternativeSources) && l.alternativeSources.every(s =>
        safeUrl(s?.url) && typeof s.title === 'string' && s.title.trim()), name + ': ungültige Zweitquelle');
    }
    check(typeof l.price?.currency==='string'&&/^[A-Z]{3}$/.test(l.price.currency),`${name}: Währung fehlt`);
    if(typeof l.price?.currency==='string') {try{new Intl.NumberFormat('de',{style:'currency',currency:l.price.currency});}catch{errors.push(`${name}: ungültige Währung`);}}
    check(l.price?.amount===null || (typeof l.price?.amount==='number'&&Number.isFinite(l.price.amount)&&l.price.amount>=0),`${name}: Preis muss Zahl oder null sein`);
    if (l.price?.alternativeAmount !== undefined) {
      const alt=l.price.alternativeAmount;
      check(Number.isFinite(alt) && alt>=0 && Number.isFinite(l.price.amount) && alt<l.price.amount &&
        Array.isArray(l.alternativeSources) && l.alternativeSources.some(s=>safeUrl(s?.url) && s.url!==l.source?.url),
        name + ': günstigeres Zweitangebot benötigt einen niedrigeren Preis und eine eigene Quelle');
    }
    if (l.bedrooms!=null) check(Number.isInteger(l.bedrooms) && l.bedrooms>=0, name + ': ungültige Schlafzimmerzahl');
    check(['month','total'].includes(l.price?.period),`${name}: Preiszeitraum fehlt`);
    if(l.price?.qualifier!==undefined)check(typeof l.price.qualifier==='string'&&!!l.price.qualifier.trim(),`${name}: ungültiger Preiszusatz`);
    for(const key of ['area','rooms']) check(l[key]===null||(typeof l[key]==='number'&&Number.isFinite(l[key])&&l[key]>0),`${name}: ${key} muss positive Zahl oder null sein`);
    for(const key of ['features','openQuestions']) check(Array.isArray(l[key])&&l[key].every(x=>typeof x==='string'),`${name}: ${key} muss Textliste sein`);
    check(typeof l.neighborhood?.summary==='string',`${name}: neighborhood.summary fehlt`);
    check(Array.isArray(l.neighborhood?.highlights)&&l.neighborhood.highlights.every(x=>typeof x==='string'),`${name}: neighborhood.highlights fehlt`);
    check(Array.isArray(l.neighborhood?.sources),`${name}: neighborhood.sources fehlt`);
    for(const source of l.neighborhood?.sources||[]) {
      check(!!safeUrl(source?.url)&&typeof source?.title==='string',`${name}: ungültige Umgebungsquelle`);
      if (source?.gallery!==undefined) check(typeof source.gallery==='string' && source.gallery.trim().length>0,`${name}: ungültiger Galerietitel`);
    }
    if(l.mapUrl) check(!!safeUrl(l.mapUrl),`${name}: ungültiger Kartenlink`);
    const view=l.mapsView;
    check(view&&['available','unavailable'].includes(view.status),`${name}: mapsView mit Status fehlt`);
    if(view?.status==='available') {
      check(view.provider==='google-maps'&&['satellite','streetview'].includes(view.kind),`${name}: realistische Google-Maps-Ansicht erforderlich`);
      check(!!safeGoogleMapsEmbedUrl(view.embedUrl),`${name}: ungültige Google-Maps-Einbettung`);
      check(!!safeGoogleMapsUrl(l.mapUrl),`${name}: Google-Maps-Ziellink fehlt`);
      check(typeof view.address==='string'&&!!view.address.trim(),`${name}: Maps-Adresse fehlt`);
      check(['building','street','neighborhood'].includes(view.locationPrecision),`${name}: Standortgenauigkeit fehlt`);
      check(/^\d{4}-\d{2}-\d{2}$/.test(view.verifiedAt||'')&&!Number.isNaN(Date.parse(view.verifiedAt)),`${name}: Maps-Prüfdatum fehlt`);
    }
    if(view?.status==='unavailable')check(typeof view.reason==='string'&&!!view.reason.trim(),`${name}: Grund für fehlende Maps-Ansicht erforderlich`);
    for(const [key,photos] of [['photos',l.photos],['neighborhood.photos',l.neighborhood?.photos]]) {
      check(Array.isArray(photos),`${name}: ${key} muss Array sein`);
      if(Array.isArray(photos)) for(const p of photos){
        check(!!safeUrl(p?.src,{asset:true}),`${name}: unsichere Bild-URL`);
        check(typeof p?.alt==='string'&&p.alt.trim().length>0,`${name}: Bildbeschreibung fehlt`);
        check(!!safeUrl(p?.sourceUrl),`${name}: Bildquelle fehlt`);
        check(typeof p?.credit==='string'&&!!p.credit,`${name}: Bildnachweis fehlt`);
        check(typeof p?.rights==='string'&&!!p.rights,`${name}: Nutzungsgrundlage fehlt`);
      }
    }
    if(l.coverPhoto!==undefined)check(typeof l.coverPhoto==='string'&&Array.isArray(l.photos)&&l.photos.some(p=>p.src===l.coverPhoto),`${name}: Titelbild muss aus der Galerie stammen`);
    if(l.originalDescription) check(typeof l.originalDescription==='string'&&typeof l.originalDescriptionRights==='string'&&!!l.originalDescriptionRights,`${name}: Nutzungsgrundlage für Originaltext fehlt`);
  }
  return errors;
}
export const PROFILES = Object.freeze(['Jameel','Leonora']);
export const RATINGS = Object.freeze({love:'Gefällt mir sehr', maybe:'Mittelmäßig', no:'Gefällt mir nicht'});
export const VOTE_LABELS = Object.freeze({love:'Favorit', maybe:'Mittelmäßig', no:'Abgelehnt',unrated:'Noch offen'});
export const MOODS = Object.freeze({
  love:'Gefällt uns beiden', different:'Unterschiedlich bewertet', pending:'Zweite Stimme offen',
  mine:'Meine Favoriten', todo:'Von mir unbewertet', keep:'Ohne sichtbare Ablehnung',
  maybe:'Beide mittelmäßig', no:'Beide abgelehnt'
});
// Hide the existence of a partner vote as well as its value and timestamp.
// Discard it even if a previous service version sent unfiltered rows.
export function groupRatings(rows=[],viewer) {
  const byHome=new Map();
  if (!PROFILES.includes(viewer)) return byHome;
  for (const row of rows) {
    if (!PROFILES.includes(row.author) || !Object.hasOwn(RATINGS,row.rating)) continue;
    if (!byHome.has(row.home)) byHome.set(row.home,{});
    byHome.get(row.home)[row.author]=row;
  }
  for (const [home,votes] of byHome) if (!votes[viewer]) byHome.delete(home);
  return byHome;
}
export function voteFor(votes,viewer,profile) {
  if (!PROFILES.includes(viewer) || !PROFILES.includes(profile)) return 'hidden';
  if (viewer!==profile && !Object.hasOwn(RATINGS,votes?.[viewer]?.rating)) return 'hidden';
  const value=votes?.[profile]?.rating;
  return Object.hasOwn(RATINGS,value) ? value : 'unrated';
}
export const needsRatings=f=>!!(f.mood || f.jameel || f.leonora);
export function matchesRatings(votes={},f={},viewer) {
  if (!needsRatings(f)) return true;
  if (!PROFILES.includes(viewer)) return false;
  const a=voteFor(votes,viewer,'Jameel');
  const b=voteFor(votes,viewer,'Leonora');
  if ((f.jameel && (a==='hidden' || a!==f.jameel)) || (f.leonora && (b==='hidden' || b!==f.leonora))) return false;
  const mine=viewer==='Jameel' ? a : b;
  const other=viewer==='Jameel' ? b : a;
  switch (f.mood) {
    case 'different': return mine!=='unrated' && other!=='unrated' && mine!==other;
    case 'pending': return other==='unrated';
    case 'keep': return a!=='no' && b!=='no';
    case 'mine': return mine==='love';
    case 'todo': return mine==='unrated';
    default: return !f.mood || (a===f.mood && b===f.mood);
  }
}
export const SHARED = Object.freeze({
  sharedWhirlpool:'Whirlpool in der Anlage', sharedPool:'Gemeinschaftspool',
  sharedSpa:'Spa in der Anlage', sharedGym:'Gym in der Anlage', sharedSports:'Sportflächen in der Anlage'
});
export const FEATURES = Object.freeze({
  ...SHARED,
  whirlpool:'Privater Whirlpool', whirlpoolPhoto:'Whirlpool mit Foto', whirlpoolListing:'Whirlpool nur laut Inserat', large:'Großer Whirlpool',
  whirlpoolBasin:'Großes Whirlpoolbecken mit Foto', double:'Ab zwei Kopfstützen oder Plätzen', groupSpa:'Ab vier Kopfstützen oder Plätzen',
  billiards:'Billard', tableTennis:'Tischtennis', cinema:'Heimkino oder Beamer',
  trainingPhoto:'Fitnessgeräte im Bild',
  indoorPool:'Innenpool', heatedPool:'Beheizbarer Pool', largeShower:'Große Dusche',
  tub:'Badewanne', free:'Freistehende Wanne', shower:'Dusche', sauna:'Sauna', pool:'Pool',
  spa:'Spa', gym:'Fitnessstudio', privateGym:'Eigenes Gym', gymPhoto:'Eigenes Gym mit Foto',
  house:'Haus', duplex:'Maisonette', penthouse:'Penthouse',
  terrace:'Terrasse', roof:'Dachterrasse', balcony:'Balkon', sea:'Meerblick', mountains:'Bergblick',
  office:'Büro möglich', study:'Arbeitszimmer', desks:'Zwei Arbeitsplätze', desk:'Schreibtisch',
  ac:'Klimaanlage', dishwasher:'Spülmaschine', lift:'Aufzug', parking:'Stellplatz', pets:'Haustiere erlaubt',
});
export const displayCity = city => city === 'Tbilisi' ? 'Tiflis' : city;
export function districtOf(l) {
  const name=(l.district || '').split(/ · | \/ | laut /)[0].trim();
  if(name==='Chughureti')return 'Chugureti';
  if(name==='New Boulevard')return 'Neuer Boulevard';
  return name;
}
export function portal(l) {
  const host = new URL(l.source.url).hostname.replace(/^www\./,'');
  return host === 'home.ss.ge' ? 'ss.ge' : host;
}

// Only positive evidence from the feature list and inspected photos. Questions
// about an absent hot tub, a spa under construction etc. must not match.
const evidence = /(?:\bkein(?:e|en|em|er)?\b|\bohne\b|unbestätigt|im Bau|defekt|außer Betrieb|funktioniert nicht|nicht funktionsfähig|nur in der Merkmalliste|nicht (?:sichtbar|belegt|vorhanden|bestätigt))/i;
const bath = /whirl|jacuzzi|hot[ -]?tub|sprudelwanne|hydromassage|(?:wanne|bad).*düsen|düsen.*wanne/i;
const privateJets = s => bath.test(s) && !/gemeinschaft|wellnessbereich|im spa\b|(?:in der|der) (?:anlage|wohnanlage)\b|im (?:hotel|komplex)\b/i.test(s) && !evidence.test(s);
const seats = /(?:zwei(?:en)?|beiden?|drei|[23]) (?:[\p{L}-]+ ){0,3}(?:kopfstützen|nackenstützen)|für (?:zwei|drei|[23])(?: personen)?\b/iu;
const groupSeats = /(?:vier|fünf|sechs|sieben|acht|[4-9]) (?:[\p{L}-]+ ){0,2}(?:kopfstützen|nackenstützen|sitzplätze|personen)|für (?:vier|fünf|sechs|sieben|acht|[4-9])\b/iu;
const hotTubFilters = ['whirlpool','whirlpoolPhoto','whirlpoolListing','whirlpoolBasin','large','double','groupSpa'];
const extraPhotoPatterns = {
  billiards:/billardtisch|billardzimmer|snookertisch/i,
  tableTennis:/tischtennis|ping[- ]?pong/i,
  sauna:/sauna/i,
  indoorPool:/innenpool|hallenbad|indoorpool|schwimmbecken in der halle/i,
  largeShower:/(?:groß|breit|geräumig)\p{L}* (?:[\p{L}-]+ ){0,2}(?:walk-in-)?(?:regen|glas)?dusche/iu,
  cinema:/heimkino|kinoraum|kinozimmer|beamer|projektor/i,
  trainingPhoto:/kraftstation|laufband|heimtrainer|ergometer|hantel(?:bank|n)?|boxsack|schlagbirne|crosstrainer/i,
};
export function extraPhotos(l) {
  const found = new Map();
  for (const [feature,pattern] of Object.entries(extraPhotoPatterns)) {
    const i=l.photos.findIndex(p=>pattern.test(p.alt) && !evidence.test(p.alt));
    if (i>=0) found.set(feature,i);
  }
  return found;
}
export function canPreviewBaths(filters) {
  return filters.research?.startsWith('whirlpool-') || filters.comparison?.startsWith('whirlpool-') ||
    [...hotTubFilters,'tub','free'].some(key=>filters.features?.includes(key));
}
export function spaPhoto(l) {
  const pair = l.photos.findIndex(p => (seats.test(p.alt) || groupSeats.test(p.alt)) && privateJets(p.alt));
  if (pair >= 0) return pair;
  const index = l.photos.findIndex(p => privateJets(p.alt));
  return index >= 0 ? index : l.photos.findIndex(p => /wanne|kopfstützen/i.test(p.alt));
}
// A gym in the building, or text mentioning a nearby gym, does not establish private use.
export function gymPhoto(l) {
  const gym=l.privateGym;
  if (gym?.evidence!=='photo' || typeof gym.photo!=='string' || !gym.photo || !Array.isArray(l.photos)) return -1;
  return l.photos.findIndex(p=>p?.src===gym.photo);
}
function hasPrivateGym(l) {
  return (l.privateGym?.evidence==='listing' && l.privateGym.photo===undefined) || gymPhoto(l)>=0;
}
export function privateGymSearch(filters) {
  return filters.research?.startsWith('gym-') || filters.features?.includes('privateGym') || filters.features?.includes('gymPhoto');
}
export function previewMode(filters) {
  if (filters.photos==='bad') return 'bad';
  if (privateGymSearch(filters)) return 'gym';
  return filters.features?.find(key=>Object.hasOwn(extraPhotoPatterns,key)) || '';
}
export function featuresOf(l) {
  const entries = [...l.features, ...l.photos.map(p => p.alt)].filter(s => !evidence.test(s));
  const list = entries.join('\n');
  const features = new Set();
  const has = (key,test) => { if (test) features.add(key); };
  // Only use explicitly sourced amenities. A nearby hotel need not admit residents.
  for(const key of l.residence?.shared || []) {
    if (!Object.hasOwn(SHARED,key)) continue;
    features.add(key);
    const general={sharedPool:'pool',sharedSpa:'spa',sharedGym:'gym'}[key];
    if (general) features.add(general);
  }
  const jets = entries.some(privateJets);
  const group = entries.some(s=>privateJets(s) && groupSeats.test(s));
  const pair = group || jets && entries.some(s =>
    (bath.test(s) || /wanne|kopfstützen|nackenstützen/i.test(s)) && seats.test(s));
  has('whirlpool', jets);
  has('whirlpoolPhoto', l.whirlpoolEvidence!=='listing' && l.photos.some(p=>privateJets(p.alt)));
  has('whirlpoolListing', jets && !features.has('whirlpoolPhoto'));
  has('whirlpoolBasin', features.has('whirlpoolPhoto') && l.features.some(s=>privateJets(s) && /großes whirlpoolbecken/i.test(s)));
  has('groupSpa', group);
  has('double', pair);
  has('large', jets && (pair || entries.some(s => /\b(?:groß|breit|geräumig)\p{L}* .{0,32}(?:whirl|jacuzzi|wanne)|(?:whirl|jacuzzi|wanne).{0,22}(?:extra breit|übergröße)/iu.test(s))));
  has('tub', /(?:^|\s)(?:[a-zäöüß-]*wanne(?:n|nrand)?|badewanne)\b|jacuzzi im bad/iu.test(list));
  has('free', /freistehend\p{L}* .{0,15}wanne/iu.test(list));
  has('shower', /dusch(?:e|kabine|bereich|wand|kopf|platz|säule)/i.test(list));
  has('largeShower', extraPhotoPatterns.largeShower.test(list));
  has('billiards', /billard|snookertisch/i.test(list));
  has('tableTennis', extraPhotoPatterns.tableTennis.test(list));
  has('cinema', extraPhotoPatterns.cinema.test(list));
  has('trainingPhoto', l.photos.some(p=>extraPhotoPatterns.trainingPhoto.test(p.alt) && !evidence.test(p.alt)));
  has('pool', /(?<!whirl)pool|schwimm(?:bad|becken)|hallenbad/i.test(list.replace(/whirl[ -]?pool/gi,'')));
  has('indoorPool', extraPhotoPatterns.indoorPool.test(list) || /innen- und außenpool/i.test(list));
  has('heatedPool', /beheiz(?:bar|t)(?:er|es|e) (?:innen|außen|schwimm)?(?:pool|becken)|pool mit heizung/i.test(list));
  has('spa', /\bspa\b|wellnessbereich/i.test(list));
  has('privateGym', hasPrivateGym(l));
  has('gymPhoto', gymPhoto(l)>=0);
  has('gym', features.has('privateGym') || /fitness|(?:^|\W)gym\b/i.test(list));
  has('sauna', /sauna|saunen/i.test(list));
  const layout = [l.title,...l.features].filter(s => !evidence.test(s)).join('\n');
  has('house', l.propertyKind==='house');
  has('duplex', l.propertyKind!=='house' && /maisonette|duplex|triplex|\b(?:zwei|drei|2|3)[ -]?(?:stöckig|geschossig|etagig)|(?:auf |über |^)(?:zwei|drei|2|3) (?:wohn)?(?:ebenen|etagen|stockwerke)/im.test(layout));
  has('penthouse', /penthouse/i.test(layout));
  has('terrace', /terrasse|veranda/i.test(list+'\n'+layout));
  has('roof', /dachterrasse/i.test(list));
  has('balcony', /balkon|balkone|loggia/i.test(list));
  has('sea', /meer(?:es)?(?:blick|aussicht|sicht)|blick (?:auf|zum|über|aufs) (?:das |schwarze |schwarzen )*(?:meer|schwarze meer)|meer (?:im hintergrund|am horizont)|meerpanorama/i.test(list));
  has('mountains', /bergblick|berghang|bergpanorama|bergkette|berge im hintergrund|blick (?:auf|in|über) (?:die )?berge/i.test(list));
  has('office', /büro|arbeits(?:zimmer|platz|plätze|bereich|nische|raum|tisch)|schreibtisch|homeoffice/i.test(list));
  has('study', /(?:separates|eingerichtetes|eigenes) (?:büro|arbeitszimmer)|^arbeitszimmer|\bplus arbeitszimmer/im.test(list));
  has('desks', entries.some(s => /(?:zwei|drei|[23]) (?:eingerichtete |separate |getrennte )?(?:arbeitsplätze|schreibtische|arbeitstische)(?: auf| laut| in|$)|schreibtische in (?:[23]|zwei|drei) schlafzimmern/i.test(s) && !/option|platz für|denkbar|möglich/i.test(s)));
  has('desk', entries.some(s => /schreibtisch|eingerichtete arbeitsplätze/i.test(s) && !/platz für|möglich|option|denkbar/i.test(s)));
  has('ac', /klima(?:anlage|tisierung|gerät)|splitgerät/i.test(list));
  has('dishwasher', /spülmaschine|geschirrspüler/i.test(list));
  has('lift', /aufzug|aufzüge|fahrstuhl|\blift\b/i.test(list));
  has('parking', /stellplatz|parkplatz|garage|parkplätze|tiefgaragenplatz/i.test(layout));
  has('pets', /(?:haustiere|tiere) (?:sind )?(?:erlaubt|willkommen|gestattet)|tierfreundlich/i.test(layout));
  return features;
}

const lower = v => String(v ?? '').toLocaleLowerCase('de').normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ß','ss');
const priority = ['WP-07','CO-01','LX-01','KR-01','JM-01','LX-04','CO-07','GR-13','KR-21','GR-17','JM-14','GR-01','TB-03','BA-06','TB-09','TB-01','TB-08','BA-01','TB-04','BA-08','TB-02','BA-02','TB-34','TB-12'];
const index = new WeakMap();
export function indexListing(l) {
  if (!index.has(l)) {
    const features = featuresOf(l);
    const site = portal(l);
    const text = lower([l.id,l.comparison?.code,l.comparison?.id,l.comparison?.label,l.title,l.city,displayCity(l.city),
      ...(l.research||[]).map(researchLabel),l.source.url,...(l.alternativeSources||[]).map(s=>s.url),
      l.country,l.district,districtOf(l),l.summary,l.mapsView?.address,l.residence?.name,site,...l.features,...[...features].map(key => FEATURES[key]),
      features.has('whirlpool') || features.has('sharedWhirlpool') ? 'Jacuzzi' : '',features.has('duplex') ? 'Duplex' : ''].join(' '));
    let rank = priority.indexOf(l.comparison?.code);
    if (l.comparison?.id === 'whirlpool-2026-12-27') rank = 13.5 + 3 * (Number(l.comparison.code.slice(3)) - 1);
    index.set(l,{features,site,text,rank:rank < 0 ? Infinity : rank});
  }
  return index.get(l);
}

export const ranges = ['price','area','rooms'];
const present = v => v !== undefined && v !== null && v !== '';
function within(value,min,max) {
  return (!present(min) || (value != null && value >= Number(min))) &&
         (!present(max) || (value != null && value <= Number(max)));
}
export function filteredPrice(l,filters={}) {
  const alt=l.price.alternativeAmount;
  return filters.alternatives==='1' && alt!=null && within(alt,filters.priceMin,filters.priceMax) ? alt : l.price.amount;
}
export function selectListings(listings, filters={}, ratings=new Map(),viewer) {
  const {query='',city,country,district,comparison,portal:site,status,currency,type,features=[],sort='newest'}=filters;
  const words=lower(query).trim().split(/\s+/).filter(Boolean);
  const selected=listings.filter(l=>{
    if ((city && l.city!==city) || (country && l.country!==country) || (district && districtOf(l)!==district) ||
        (comparison && l.comparison?.id!==comparison) || (filters.research && !l.research?.includes(filters.research)) ||
        (status && l.status!==status) ||
        (currency && currency!==l.price.currency) || (type && l.type!==type)) return false;
    if (!within(filteredPrice(l,filters),filters.priceMin,filters.priceMax) || !within(l.area,filters.areaMin,filters.areaMax) ||
        !within(l.rooms,filters.roomsMin,filters.roomsMax) || !within(l.bedrooms,filters.bedroomsMin)) return false;
    if (needsRatings(filters) && !matchesRatings(ratings.get(l.id),filters,viewer)) return false;
    const row = indexListing(l);
    return (!site || site===row.site) && features.every(f=>row.features.has(f)) &&
           words.every(w=>row.text.includes(w));
  });
  const number = (a,b,desc) => a==null ? (b==null ? 0 : 1) : b==null ? -1 : desc ? b-a : a-b;
  return selected.sort((a,b)=>{
    if(sort==='price'||sort==='expensive')return a.price.currency.localeCompare(b.price.currency) ||
      a.price.period.localeCompare(b.price.period) || number(filteredPrice(a,filters),filteredPrice(b,filters),sort==='expensive');
    if(sort==='area'||sort==='small')return number(a.area,b.area,sort==='area');
    if(sort==='rooms')return number(a.rooms,b.rooms,true);
    if(sort==='recommended'){
      const diff=indexListing(a).rank-indexListing(b).rank;
      if (diff) return diff;
    }
    return b.addedAt.localeCompare(a.addedAt) || Number(b.comparison?.id==='whirlpool-2026-12-27') - Number(a.comparison?.id==='whirlpool-2026-12-27');
  });
}
export const formatNumber=n=>n===null||n===undefined?'Nicht angegeben':new Intl.NumberFormat('de-DE',{maximumFractionDigits:1}).format(n);
export function formatPrice(l){return l.price.amount===null?'Preis offen':new Intl.NumberFormat('de-DE',{style:'currency',currency:l.price.currency,maximumFractionDigits:0}).format(l.price.amount)+(l.price.qualifier?` ${l.price.qualifier}`:'');}
export const pricePeriod=l=>l.price.period==='month'?' / Monat':' einmalig';
export function formatDate(v){return new Intl.DateTimeFormat('de-DE',{timeZone:'UTC'}).format(new Date(v+'T00:00:00Z'));}
export function commentTerm(id){return id?`lemeelaplace-wohnung-${id}`:'lemeelaplace-unser-austausch';}
