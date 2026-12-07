export const STATUS = Object.freeze({new:'Neu entdeckt',favorite:'Favorit',viewing:'Besichtigung',rejected:'Ausgeschlossen',unavailable:'Nicht mehr verfügbar'});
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
    check(typeof l.price?.currency==='string'&&/^[A-Z]{3}$/.test(l.price.currency),`${name}: Währung fehlt`);
    if(typeof l.price?.currency==='string') {try{new Intl.NumberFormat('de',{style:'currency',currency:l.price.currency});}catch{errors.push(`${name}: ungültige Währung`);}}
    check(l.price?.amount===null || (typeof l.price?.amount==='number'&&Number.isFinite(l.price.amount)&&l.price.amount>=0),`${name}: Preis muss Zahl oder null sein`);
    check(['month','total'].includes(l.price?.period),`${name}: Preiszeitraum fehlt`);
    if(l.price?.qualifier!==undefined)check(typeof l.price.qualifier==='string'&&!!l.price.qualifier.trim(),`${name}: ungültiger Preiszusatz`);
    for(const key of ['area','rooms']) check(l[key]===null||(typeof l[key]==='number'&&Number.isFinite(l[key])&&l[key]>0),`${name}: ${key} muss positive Zahl oder null sein`);
    for(const key of ['features','openQuestions']) check(Array.isArray(l[key])&&l[key].every(x=>typeof x==='string'),`${name}: ${key} muss Textliste sein`);
    check(typeof l.neighborhood?.summary==='string',`${name}: neighborhood.summary fehlt`);
    check(Array.isArray(l.neighborhood?.highlights)&&l.neighborhood.highlights.every(x=>typeof x==='string'),`${name}: neighborhood.highlights fehlt`);
    check(Array.isArray(l.neighborhood?.sources),`${name}: neighborhood.sources fehlt`);
    for(const source of l.neighborhood?.sources||[]) check(!!safeUrl(source?.url)&&typeof source?.title==='string',`${name}: ungültige Umgebungsquelle`);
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
const lower=v=>String(v??'').toLocaleLowerCase('de');
export function selectListings(listings,{query='',city='',country='',comparison='',status='',sort='newest'}={}) {
  const words=lower(query).trim().split(/\s+/).filter(Boolean);
  const selected=listings.filter(l=>(!city||l.city===city)&&(!country||l.country===country)&&(!comparison||l.comparison?.id===comparison)&&(!status||l.status===status)&&words.every(w=>lower([l.id,l.comparison?.code,l.comparison?.id,l.comparison?.label,l.title,l.city,l.country,l.district,l.summary,...l.features].join(' ')).includes(w)));
  return selected.sort((a,b)=>{
    if(sort==='price')return a.price.currency.localeCompare(b.price.currency)||a.price.period.localeCompare(b.price.period)||(a.price.amount??Infinity)-(b.price.amount??Infinity)||a.id.localeCompare(b.id);
    if(sort==='area')return (b.area??-1)-(a.area??-1)||a.id.localeCompare(b.id);
    return b.addedAt.localeCompare(a.addedAt)||a.id.localeCompare(b.id);
  });
}
export const formatNumber=n=>n===null||n===undefined?'Nicht angegeben':new Intl.NumberFormat('de-DE',{maximumFractionDigits:1}).format(n);
export function formatPrice(l){return l.price.amount===null?'Preis offen':new Intl.NumberFormat('de-DE',{style:'currency',currency:l.price.currency,maximumFractionDigits:0}).format(l.price.amount)+(l.price.qualifier?` ${l.price.qualifier}`:'');}
export const pricePeriod=l=>l.price.period==='month'?' / Monat':' einmalig';
export function formatDate(v){return new Intl.DateTimeFormat('de-DE',{timeZone:'UTC'}).format(new Date(v+'T00:00:00Z'));}
export function commentTerm(id){return id?`lemeelaplace-wohnung-${id}`:'lemeelaplace-unser-austausch';}
