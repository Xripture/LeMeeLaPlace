import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validateData,safeUrl,safeGoogleMapsUrl,safeGoogleMapsEmbedUrl,selectListings,commentTerm,formatPrice} from '../model.mjs';
import {RATINGS,MOODS,groupRatings,matchesRatings,needsRatings,voteFor,featuresOf,filteredPrice,indexListing,spaPhoto,gymPhoto,extraPhotos,previewMode,researchLabel,canPreviewBaths} from '../model.mjs';
const fixture=JSON.parse(await readFile(new URL('./fixtures/listings.json',import.meta.url),'utf8'));
test('resort facilities stay separate from a private whirlpool and home gym',()=>{
  const [a,b]=structuredClone(fixture.listings);
  const research='resorts-2027-01-01';
  assert.equal(researchLabel(research),'01.01.2027 · Küste & Wohnanlagen');
  a.research=[research];
  a.features=['Terrasse','Whirlpool in der Anlage','Beheizter Innenpool der Anlage'];
  a.photos=[{...a.photos[0],alt:'Whirlpool mit vier Kopfstützen im Gemeinschaftsbereich'}];
  a.residence={name:'Seegarten',shared:['sharedPool','sharedSpa','sharedGym','sharedWhirlpool'],
    access:'Eintritt am Empfang erfragen.',source:a.source.url,photo:a.photos[0].src};
  b.research=[research];
  b.features=['Whirlpool im Bad'];
  b.photos=[{alt:'Private Wanne mit Düsen für zwei Personen'}];
  const find=(...features)=>selectListings([a,b],{research,features});
  assert.deepEqual(find('sharedWhirlpool','sharedPool','spa','pool','gym','indoorPool','heatedPool'),[a]);
  assert.deepEqual(find('whirlpool','whirlpoolPhoto','double'),[b]);
  assert.deepEqual(find('groupSpa'),[]);
  assert.deepEqual(find('privateGym'),[]);
  assert.deepEqual(find('whirlpool','sharedWhirlpool'),[]);
  assert.deepEqual(selectListings([a,b],{query:'Seegarten'}),[a]);
  assert.ok(!validateData({...fixture,listings:[a]}).some(e=>/Wohnanlage|Anlage|Gemeinschaft/.test(e)));
  for(const invalid of [{shared:['spa']},{shared:[]},{shared:['sharedPool','sharedPool']},
    {source:'https://invalid.example/'},{photo:'unknown.webp'},{name:''},{access:null}]) {
    const row={...a,residence:{...a.residence,...invalid}};
    assert.ok(validateData({...fixture,listings:[row]}).some(e=>/Wohnanlage|Anlage|Gemeinschaft/.test(e)));
  }
});
test('the new label and the whirlpool photo and capacity filters work together',()=>{
  const [a,b]=structuredClone(fixture.listings);
  const research='extras-2027-01-01';
  assert.equal(researchLabel(research),'01.01.2027 · Umland mit Extras');
  a.research=[research];
  a.features=['Großer Whirlpool für 6 Personen'];
  a.photos=[{alt:'Whirlpool unter dem Holzdach'}];
  b.research=[research];
  b.features=['Whirlpool laut Inserat','Vier Schlafzimmer','Terrasse für sechs Personen'];
  b.whirlpoolEvidence='listing';
  b.photos=[{alt:'Eckwanne im Bad'}];
  const find=features=>selectListings([a,b,...fixture.listings],{research,features});
  assert.equal(find(['whirlpool']).length,2);
  assert.deepEqual(find(['whirlpoolListing']),[b]);
  assert.deepEqual(find(['whirlpoolListing','whirlpoolPhoto']),[]);
  assert.deepEqual(find(['whirlpoolPhoto','large','double','groupSpa']),[a]);
  assert.deepEqual(find(['groupSpa']),[a]);
  assert.deepEqual(find(['pool']),[]);
  assert.deepEqual(find(['whirlpoolBasin']),[]);
  const pool={...a,features:['Großes Whirlpoolbecken für 6 Personen']};
  const claimed={...b,features:['Großes Whirlpoolbecken laut Inserat']};
  assert.deepEqual(selectListings([pool,claimed],{features:['whirlpoolBasin']}),[pool]);
  assert.deepEqual(selectListings([pool,claimed],{features:['whirlpoolBasin','groupSpa','large']}),[pool]);
  assert.equal(canPreviewBaths({features:['whirlpoolBasin']}),true);
  a.features=[];
  a.photos=[{alt:'Whirlpool mit vier Kopfstützen am Panoramafenster'}];
  assert.ok(featuresOf(a).has('groupSpa'));
  assert.equal(canPreviewBaths({features:['whirlpoolPhoto']}),true);
  assert.equal(canPreviewBaths({features:['whirlpoolListing']}),true);
  assert.equal(canPreviewBaths({features:['groupSpa']}),true);
  a.photos=[{alt:'Whirlpool im Gemeinschaftsbereich für vier Personen'}];
  assert.ok(!featuresOf(a).has('groupSpa'));
  assert.ok(!featuresOf(a).has('whirlpoolPhoto'));
  assert.ok(!featuresOf(a).has('whirlpoolListing'));
});
test('pool heating, indoor use and leisure equipment remain separate',()=>{
  const a=structuredClone(fixture.listings[0]);
  a.features=['Beheizbarer Außenpool laut Inserat','Heimkino','Breite begehbare Dusche'];
  a.photos=[{alt:'Billardtisch am Fenster'},{alt:'Tischtennisplatte im Spielzimmer'},{alt:'Sauna mit Holzbänken'}];
  const keys=featuresOf(a);
  for (const k of ['heatedPool','pool','cinema','largeShower','billiards','tableTennis','sauna']) assert.ok(keys.has(k),k);
  assert.ok(!keys.has('indoorPool'));
  assert.deepEqual([...extraPhotos(a)],[['billiards',0],['tableTennis',1],['sauna',2]]);
  a.features=['Innenpool','Fußbodenheizung','Kein Beamer','Sauna im Bau'];
  a.photos=[{alt:'Leeres Zimmer ohne Billardtisch'}];
  assert.deepEqual([...extraPhotos(a)],[]);
  assert.ok(featuresOf(a).has('indoorPool'));
  for (const k of ['heatedPool','cinema','sauna','billiards']) assert.ok(!featuresOf(a).has(k),k);
  a.features=['Beheizbarer Innenpool laut Inserat'];
  assert.deepEqual(selectListings([a],{features:['heatedPool','indoorPool']}),[a]);
});
test('leisure photos can show more than one activity, and equipment alone is not a gym',()=>{
  const a=structuredClone(fixture.listings[0]);
  a.features=['Kleines Innenbecken','Heimkino laut Inserat','Laufband laut Inserat'];
  a.photos=[{alt:'Billardtisch und Tischtennisplatte'},{alt:'Große begehbare Dusche mit Glaswand'}];
  assert.ok(!featuresOf(a).has('indoorPool'));
  assert.ok(!featuresOf(a).has('trainingPhoto'));
  assert.deepEqual([...extraPhotos(a)],[['billiards',0],['tableTennis',0],['largeShower',1]]);
  a.photos.push({alt:'Laufband neben dem Bett'});
  assert.ok(!featuresOf(a).has('privateGym'));
  assert.ok(featuresOf(a).has('trainingPhoto'));
  assert.equal(extraPhotos(a).get('trainingPhoto'),2);
  assert.equal(previewMode({features:['tub','largeShower']}),'largeShower');
  assert.equal(previewMode({features:['billiards','whirlpool'],photos:'bad'}),'bad');
});
test('the Umland label spans regional groups and combines with the city filter',()=>{
  const [coast,inland]=structuredClone(fixture.listings);
  const search='umland-2026-12-31';
  coast.research=[search];
  Object.assign(coast,{city:'Chakvi',comparison:{id:'kueste-2026-12-31',code:'KS-01',label:'Schwarzmeerküste · 31.12.2026'}});
  inland.research=[search];
  Object.assign(inland,{city:'Kutaisi',comparison:{id:'kutaisi-2026-12-31',code:'KU-01',label:'Kutaisi · 31.12.2026'}});
  const find=extra=>selectListings([coast,inland,...fixture.listings],{research:search,...extra});
  assert.equal(researchLabel(search),'31.12.2026 · Kleinere Städte & Umland');
  assert.equal(find({}).length,2);
  assert.deepEqual(find({city:'Kutaisi'}),[inland]);
  assert.deepEqual(find({comparison:coast.comparison.id}),[coast]);
  assert.deepEqual(find({comparison:coast.comparison.id,city:'Kutaisi'}),[]);
  assert.deepEqual(find({research:'umland-2026-12-30'}),[]);
});
test('private training rooms need explicit evidence, separate from a shared fitness studio',()=>{
  const d=structuredClone(fixture);
  const [home,complex]=d.listings;
  const search='gym-2026-12-29';
  assert.equal(researchLabel(search),'29.12.2026 · Eigenes Gym');
  home.research=[search];
  complex.features.push('Gemeinsames Fitnessstudio der Wohnanlage');
  assert.ok(featuresOf(complex).has('gym'));
  assert.ok(!featuresOf(complex).has('privateGym'));
  assert.ok(validateData(d).some(e=>e.includes('eigenes Gym')));
  home.privateGym={evidence:'photo',photo:'assets/fremdes-bild.webp'};
  assert.equal(gymPhoto(home),-1);
  assert.ok(validateData(d).some(e=>e.includes('eigenes Gym')));
  home.privateGym.photo=home.photos[0].src;
  assert.deepEqual(validateData(d),[]);
  assert.equal(gymPhoto(home),0);
  assert.deepEqual(selectListings(d.listings,{research:search}),[home]);
  assert.deepEqual(selectListings(d.listings,{features:['privateGym']}),[home]);
  assert.deepEqual(selectListings(d.listings,{features:['gymPhoto']}),[home]);
  home.privateGym={evidence:'listing'};
  assert.deepEqual(validateData(d),[]);
  assert.equal(gymPhoto(home),-1);
  assert.ok(featuresOf(home).has('privateGym'));
  assert.ok(!featuresOf(home).has('gymPhoto'));
  home.privateGym.photo=home.photos[0].src;
  assert.ok(validateData(d).some(e=>e.includes('eigenes Gym')));
});
test('gym previews are scoped to private gym searches and respect the bath photo toggle',()=>{
  assert.equal(previewMode({features:['gym']}),'');
  assert.equal(previewMode({research:'gym-2026-12-29'}),'gym');
  assert.equal(previewMode({features:['privateGym']}),'gym');
  assert.equal(previewMode({features:['gymPhoto']}),'gym');
  assert.equal(previewMode({features:['privateGym','tub'],photos:'bad'}),'bad');
});
test('houses on multiple floors are distinct from duplex apartments',()=>{
  const d=structuredClone(fixture);
  const [house,flat]=d.listings;
  house.title='Zweistöckiges Haus';
  house.propertyKind='house';
  flat.title='Zweistöckige Wohnung';
  assert.deepEqual(validateData(d),[]);
  assert.deepEqual(selectListings(d.listings,{features:['house']}),[house]);
  assert.deepEqual(selectListings(d.listings,{features:['duplex']}),[flat]);
  house.propertyKind='missing';
  assert.ok(validateData(d).some(e=>e.includes('Objektart')));
});
test('empty collection and listings with genuinely missing values are supported',()=>{assert.deepEqual(validateData({version:1,listings:[]}),[]);assert.deepEqual(validateData(fixture),[]);assert.equal(formatPrice(fixture.listings[1]),'Preis offen');});
test('reject executable, credential-bearing and path-traversal URLs',()=>{for(const src of ['javascript:alert(1)','data:text/html,hi','//evil.test/x','http://insecure.test','https://user:secret@host.test','assets/../secret','assets/../../token','assets/\\secret','assets/a\nb','https://good.test/\nscript'])assert.equal(safeUrl(src,{asset:true}),'',src);assert.equal(safeUrl('assets/wohnungen/id/01.webp',{asset:true}),'assets/wohnungen/id/01.webp');});
test('reject duplicate identifiers so feedback cannot be attached to the wrong property',()=>{const d=structuredClone(fixture);d.listings.push(d.listings[0]);assert.ok(validateData(d).some(e=>e.includes('doppelte ID')));});
test('reject invalid prices and images without provenance',()=>{const d=structuredClone(fixture);d.listings[0].price.amount=-20;d.listings[0].photos[0].rights='';assert.ok(validateData(d).some(e=>e.includes('Preis muss')));assert.ok(validateData(d).some(e=>e.includes('Nutzungsgrundlage')));});
test('search combines location, feature and status without changing source order',()=>{assert.deepEqual(selectListings(fixture.listings,{query:'teststadt Balkon'}).map(l=>l.id),['test-wohnung-eins']);assert.equal(selectListings(fixture.listings,{status:'favorite',city:'Teststadt'}).length,0);assert.equal(selectListings(fixture.listings,{status:'favorite'}).length,1);assert.deepEqual(fixture.listings.map(l=>l.id),['test-wohnung-eins','test-wohnung-zwei']);});
test('price sorting groups currencies and rental periods; missing price is last',()=>{const d=structuredClone(fixture.listings);const usd=structuredClone(d[0]);usd.id='usd';usd.price.currency='USD';usd.price.amount=1;d.push(usd);assert.deepEqual(selectListings(d,{sort:'price'}).map(l=>l.id),['test-wohnung-eins','test-wohnung-zwei','usd']);});
test('every apartment has a stable distinct discussion key',()=>{assert.notEqual(commentTerm('a'),commentTerm('b'));assert.notEqual(commentTerm(),commentTerm('a'));assert.equal(commentTerm('a'),'lemeelaplace-wohnung-a');});
test('comparison groups can be linked, filtered and searched without changing apartment identifiers',()=>{
  const d=structuredClone(fixture);
  d.listings[0].country='Bulgarien';
  d.listings[0].comparison={id:'vergleich-test',label:'Fiktiver Vergleich',code:'BG-01'};
  d.listings[1].country='Georgien';
  d.listings[1].comparison={id:'vergleich-test',label:'Fiktiver Vergleich',code:'GE-01'};
  assert.deepEqual(validateData(d),[]);
  assert.equal(selectListings(d.listings,{comparison:'vergleich-test'}).length,2);
  assert.equal(selectListings(d.listings,{comparison:'andere-gruppe'}).length,0);
  assert.deepEqual(selectListings(d.listings,{comparison:'vergleich-test',country:'Bulgarien'}).map(l=>l.id),['test-wohnung-eins']);
  assert.deepEqual(selectListings(d.listings,{query:'GE-01'}).map(l=>l.id),['test-wohnung-zwei']);
  assert.equal(commentTerm(d.listings[0].id),commentTerm(fixture.listings[0].id));
  d.listings[1].comparison.code='BG-01';
  assert.ok(validateData(d).some(e=>e.includes('doppelte Kennung')));
});
test('Maps embeds cannot load another origin or a non-embed page',()=>{
  const valid='https://www.google.com/maps/embed?pb=!1m18!5e1';
  assert.equal(safeGoogleMapsEmbedUrl(valid),valid);
  for(const url of ['https://www.google.com.evil.test/maps/embed?pb=x','https://evil.test/maps/embed?pb=x','https://www.google.com:444/maps/embed?pb=x','https://www.google.com/url?q=evil','https://www.google.com/maps/embed','https://www.google.com/maps/place/x','javascript:alert(1)'])assert.equal(safeGoogleMapsEmbedUrl(url),'',url);
  assert.equal(safeGoogleMapsUrl('https://www.google.com/maps/search/?api=1&query=x'),'https://www.google.com/maps/search/?api=1&query=x');
});
test('a realistic location view or a concrete reason is mandatory',()=>{
  const d=structuredClone(fixture);delete d.listings[0].mapsView;
  assert.ok(validateData(d).some(e=>e.includes('mapsView')));
  d.listings[0].mapsView={status:'unavailable',reason:' '};
  assert.ok(validateData(d).some(e=>e.includes('Grund')));
  d.listings[0].mapsView={status:'available',provider:'google-maps',kind:'satellite',embedUrl:'https://www.google.com/maps/embed?pb=!1m18!5e1',address:'Fiktiver Teststandort',locationPrecision:'street',verifiedAt:'2026-12-03'};
  d.listings[0].mapUrl='https://www.google.com/maps/search/?api=1&query=test';
  assert.deepEqual(validateData(d),[]);
  d.listings[0].mapsView.kind='roadmap';
  assert.ok(validateData(d).some(e=>e.includes('realistische')));
  d.listings[0].mapsView.kind='satellite';d.listings[0].mapUrl='https://evil.test';
  assert.ok(validateData(d).some(e=>e.includes('Ziellink')));
});
test('price, area, rooms and bedrooms filter inclusively and omit unknown values',()=>{
  const d=structuredClone(fixture.listings);
  d[0].bedrooms=2;
  Object.assign(d[1],{area:null,rooms:null});
  const f={priceMin:'1200',priceMax:'1200',roomsMin:'3',roomsMax:'3',areaMin:'80',areaMax:'80',bedroomsMin:'2'};
  assert.deepEqual(selectListings(d,f),[d[0]]);
  for (const [field,value] of Object.entries({priceMax:1199,priceMin:1201,areaMax:79,areaMin:81,roomsMin:4,roomsMax:2,bedroomsMin:3})) {
    assert.deepEqual(selectListings(d,{[field]:String(value)}),[],field);
  }
  assert.deepEqual(selectListings(d,{priceMin:'0'}),[d[0]]);
  assert.equal(selectListings(d,{priceMin:'',currency:'EUR'}).length,2);
  assert.equal(selectListings(d,{currency:'USD'}).length,0);
  const invalid=structuredClone(fixture);
  invalid.listings[0].bedrooms=1.5;
  assert.ok(validateData(invalid).some(s=>s.includes('Schlafzimmerzahl')));
});
test('optional alternative prices are sourced, sorted, and clipped to the requested price range',()=>{
  const d=structuredClone(fixture), [a,b]=d.listings;
  a.price.alternativeAmount=900;
  b.price.amount=1000;
  assert.ok(validateData(d).some(s=>s.includes('Zweitangebot')));
  a.alternativeSources=[{title:'Zweitanzeige',url:a.source.url}];
  assert.ok(validateData(d).some(s=>s.includes('Zweitangebot')));
  a.alternativeSources[0].url='https://example.com/alternative';
  assert.deepEqual(validateData(d),[]);
  const enabled={alternatives:'1'};
  assert.equal(filteredPrice(a),1200);
  assert.equal(filteredPrice(a,enabled),900);
  assert.equal(filteredPrice(a,{...enabled,priceMin:'1100'}),1200);
  assert.deepEqual(selectListings(d.listings,{priceMax:950}),[]);
  assert.deepEqual(selectListings(d.listings,{...enabled,priceMax:950}),[a]);
  assert.deepEqual(selectListings(d.listings,{sort:'price'}),[b,a]);
  assert.deepEqual(selectListings(d.listings,{...enabled,sort:'price'}),[a,b]);
  assert.deepEqual(selectListings(d.listings,{...enabled,sort:'expensive'}),[b,a]);
  assert.deepEqual(selectListings(d.listings,{...enabled,priceMin:950,priceMax:1100}),[b]);
  for(const bad of [-1,null,Infinity,'900',1200,1300]) {
    a.price.alternativeAmount=bad;
    assert.ok(validateData(d).some(s=>s.includes('Zweitangebot')));
  }
});
test('features distinguish private jets, broad tubs and shared amenities and point to the right photo',()=>{
  const a=structuredClone(fixture.listings[0]);
  a.features=['Penthouse auf zwei Wohnebenen','Separates Büro','Schwimmbad im Haus','Zwei eingerichtete Arbeitsplätze auf Fotos 2 und 5'];
  a.photos.push({alt:'Eckwanne mit Düsen'},{alt:'Weiße Whirlpoolwanne mit zwei schwarzen Kopfstützen'});
  const tags=featuresOf(a);
  for (const key of ['whirlpool','large','double','tub','study','office','desks','pool','duplex','penthouse']) assert.ok(tags.has(key),key);
  assert.equal(spaPhoto(a),2);
  assert.equal(selectListings([a],{features:['double','duplex','office']}).length,1);
  assert.equal(selectListings([a],{features:['double','duplex','sea']}).length,0);
  assert.deepEqual(selectListings([a],{portal:'example.com',district:a.district,query:'buro'}),[a]);
  assert.equal(indexListing(a).site,'example.com');
  assert.ok(!featuresOf({...a,features:[]}).has('pool'));
  a.features=['11. von 13 Etagen','Kein Whirlpool','Sauna im Bau','Jacuzzi laut Anzeige · Düsen unbestätigt','Whirlpool im Gemeinschaftsbereich'];
  a.photos=[{alt:'Freistehende Wanne am Fenster'}];
  const plain=featuresOf(a);
  assert.ok(plain.has('tub')&&plain.has('free'));
  for (const key of ['whirlpool','large','double','pool','duplex','sauna']) assert.ok(!plain.has(key),key);
  assert.equal(spaPhoto(a),0);
});
test('ratings remain separate from each other and from the editorial status',()=>{
  const [a,b]=fixture.listings;
  assert.deepEqual(Object.values(RATINGS),['Gefällt mir sehr','Mittelmäßig','Gefällt mir nicht']);
  for (const rating of Object.keys(RATINGS)){
    const state=groupRatings([{home:a.id,author:'Jameel',rating},{home:a.id,author:'Leonora',rating}],'Jameel');
    const view=f=>selectListings([a,b],f,state,'Jameel');
    assert.deepEqual(view({mood:rating}),[a]);
    assert.deepEqual(view({mood:'todo'}),[b]);
    assert.equal(view({mood:'keep'}).length,rating==='no'?1:2);
    assert.equal(view({mood:rating,status:'favorite'}).length,0);
  }
});
test('both profiles see identical results for every possible concealed vote, including no vote',()=>{
  const options=[undefined,...Object.keys(RATINGS)];
  for (const a of options) for (const b of options) {
    const rows=[{home:'x',author:'Leonora',rating:b},{home:'x',author:'Jameel',rating:a}].filter(row=>row.rating);
    const raw=Object.fromEntries(rows.map(row=>[row.author,row]));
    for (const [user,mine,partner,other] of [['Jameel',a,'Leonora',b],['Leonora',b,'Jameel',a]]) {
      const visible=groupRatings(rows,user).get('x');
      assert.deepEqual(visible,mine ? raw : undefined);
      const expected={
        love:a==='love'&&b==='love',maybe:a==='maybe'&&b==='maybe',no:a==='no'&&b==='no',
        mine:mine==='love',todo:!mine,keep:!mine||(a!=='no'&&b!=='no'),
        different:!!a&&!!b&&a!==b,pending:!!mine&&!other,
      };
      for (const votes of [raw,visible]) {
        assert.equal(voteFor(votes,user,partner),mine ? other||'unrated' : 'hidden');
        assert.equal(voteFor(votes,user,user),mine||'unrated');
        for (const mood of Object.keys(MOODS))
          assert.equal(matchesRatings(votes,{mood},user),expected[mood],[user,a,b,mood].join(' '));
        for (const vote of options) {
          const filter=vote||'unrated';
          assert.equal(matchesRatings(votes,{[partner.toLowerCase()]:filter},user),!!mine&&vote===other);
          assert.equal(matchesRatings(votes,{[user.toLowerCase()]:filter},user),vote===mine);
        }
        assert.equal(matchesRatings(votes,{jameel:a||'unrated',leonora:b||'unrated'},user),!!mine);
      }
    }
    for (const user of [undefined,'unknown']) {
      assert.equal(groupRatings(rows,user).size,0);
      assert.equal(voteFor(raw,user,'Jameel'),'hidden');
      assert.equal(matchesRatings(raw,{mood:'keep'},user),false);
      assert.equal(matchesRatings(raw,{},user),true);
    }
  }
});
test('named filters, counts and other listing criteria cannot reveal hidden votes',()=>{
  const [a,b]=fixture.listings;
  const votes=groupRatings([{home:a.id,author:'Jameel',rating:'love'},{home:a.id,author:'unknown',rating:'no'},
    {home:a.id,author:'Leonora',rating:'invalid'},{home:b.id,author:'unknown',rating:'love'},
    {home:b.id,author:'Leonora',rating:'maybe'},{home:b.id,author:'Jameel',rating:'no'}],'Leonora');
  const view=f=>selectListings([a,b],f,votes,'Leonora');
  assert.deepEqual(view({jameel:'love',leonora:'unrated',features:['balcony']}),[]);
  assert.deepEqual(view({leonora:'unrated',features:['balcony']}),[a]);
  assert.deepEqual(view({jameel:'unrated'}),[]);
  assert.deepEqual(view({jameel:'no',leonora:'maybe',mood:'different'}),[b]);
  assert.deepEqual(view({mood:'todo'}),[a]);
  assert.deepEqual(view({mood:'mine'}),[]);
  assert.deepEqual(view({mood:'love'}),[]);
  assert.deepEqual(view({leonora:'maybe',jameel:'love'}),[]);
  assert.deepEqual(view({mood:'pending',leonora:'unrated'}),[]);
  assert.equal(votes.has(a.id),false);
  assert.equal(Object.keys(votes.get(b.id)).length,2);
  assert.equal(needsRatings({}),false);
  for(const k of ['mood','jameel','leonora']) assert.equal(needsRatings({[k]:'love'}),true);
});
test('versioned imports have one revision and the client contains no legacy comment widget',async()=>{
  const source=async path=>readFile(new URL('../'+path,import.meta.url),'utf8');
  const html=await source('index.html');
  const version=html.match(/styles\.css\?v=([\w-]+)/)[1];
  assert.ok(html.includes('app.mjs?v='+version));
  for(const mod of ['app','feedback','filters','ui','photos']) {
    const code=await source(mod+'.mjs');
    for(const [,path] of code.matchAll(/from '(\.\/[^']+)'/g)) assert.ok(path.endsWith('.mjs?v='+version),path);
    assert.doesNotMatch(code+html,/giscus\.app|innerHTML\s*=|PROFILE_PIN/);
  }
});

test('dated searches can overlap, keep the original comparison and find secondary listing numbers',()=>{
  const data=structuredClone(fixture),[a,b]=data.listings;
  const manual='jameel-2026-12-29',category='anlagen-2026-12-29';
  a.research=[manual,category];
  b.research=[category];
  a.comparison={id:'erstes-mal',label:'Test',code:'AA-01'};
  a.alternativeSources=[{title:'Zweitanzeige',url:'https://example.com/123457'}];
  assert.deepEqual(validateData(data),[]);
  assert.equal(researchLabel(manual),'29.12.2026 · Jameel manuell');
  assert.equal(researchLabel(category),'29.12.2026 · Wohnanlagen & Hotels');
  const find=f=>selectListings(data.listings,f);
  assert.deepEqual(find({research:manual}),[a]);
  assert.equal(find({research:category}).length,2);
  assert.deepEqual(find({comparison:'erstes-mal',research:category,features:['balcony'],areaMin:80}),[a]);
  assert.deepEqual(find({research:manual,areaMin:81}),[]);
  assert.deepEqual(find({query:'jameel manuell 29.12.2026'}),[a]);
  assert.deepEqual(find({query:'123457'}),[a]);
  assert.deepEqual(find({research:'jameel-2026-12-28'}),[]);
  assert.equal(commentTerm(a.id),commentTerm(fixture.listings[0].id));
});
test('invalid, duplicated and impossible dated searches are refused',()=>{
  const d=structuredClone(fixture), item='whirlpool-2026-12-29';
  for(const v of ['luxus-2026-02-29','other-2026-12-29','anlagen-2026-13-01','jameel-29.12.2026','constructor-2026-01-01',null,3]){
    assert.equal(researchLabel(v),'');
    d.listings[0].research=[v];
    assert.ok(validateData(d).some(x=>x.includes('Suchmarkierung')));
  }
  for(const x of [[item,item],null,item]) {
    d.listings[0].research=x;
    assert.ok(validateData(d).some(x=>x.includes('Suchmarkierung')));
  }
});
test('a defective Jacuzzi and the name of a search are not evidence of a working private whirlpool',()=>{
  const a=structuredClone(fixture.listings[0]);
  a.research=['whirlpool-2026-12-29'];
  a.photos=[{alt:'Eckbadewanne mit defektem Jacuzzi'}];
  a.features=['Badewanne','Jacuzzi funktioniert nicht','Hydromassage außer Betrieb','Whirlpool defekt','Whirlpool im Spa'];
  assert.ok(featuresOf(a).has('tub'));
  assert.deepEqual(selectListings([a],{features:['whirlpool']}),[]);
});

test('a gallery title is optional and can only point to a validated source',()=>{
  const d=structuredClone(fixture);
  const site={url:'https://example.com/gallery',title:'Anlage und Fotos',gallery:'Blick auf den Innenhof'};
  d.listings[0].neighborhood.sources=[site];
  assert.deepEqual(validateData(d),[]);
  site.gallery=' ';
  assert.ok(validateData(d).some(x=>x.includes('Galerietitel')));
  site.url='javascript:alert(1)';
  assert.ok(validateData(d).some(x=>x.includes('Umgebungsquelle')));
});

test('district aliases share one filter and plural sauna facilities match',()=>{
  const [a,b]=structuredClone(fixture.listings);
  a.district='New Boulevard · Küste';
  a.features=['Zwei Saunen und Schwimmbecken im Sportclub'];
  b.district='Chughureti · Marjanishvili';
  assert.deepEqual(selectListings([a,b],{district:'Neuer Boulevard',features:['sauna']}),[a]);
  assert.deepEqual(selectListings([a,b],{district:'Chugureti'}),[b]);
});

test('bath previews are scoped to bathtub selections and do not change the result set or photo order',()=>{
  for (const f of [{research:'whirlpool-2026-12-29'},{comparison:'whirlpool-2026-12-27'},...['free','tub','whirlpool','double','large'].map(k=>({features:[k]}))]) assert.equal(canPreviewBaths(f),true);
  for (const f of [{},{research:'jameel-2026-12-29'},{features:['pool','gym']},{photos:'bad'}]) assert.equal(canPreviewBaths(f),false);
  const l=structuredClone(fixture.listings[0]);
  l.photos.push({alt:'Bad mit Whirlpoolwanne am Fenster'});
  const before=structuredClone(l.photos);
  assert.equal(spaPhoto(l),before.length-1);
  assert.deepEqual(selectListings([l],{features:['whirlpool'],photos:'bad'}),[l]);
  assert.deepEqual(before,l.photos);
  assert.equal(spaPhoto({photos:[{alt:'Küche'}]}),-1);
});
