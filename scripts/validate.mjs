import {readFile,access} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateData} from '../model.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
try {
  const data=JSON.parse(await readFile(resolve(root,'data/listings.json'),'utf8'));
  const errors=validateData(data);
  for(const l of data.listings||[])for(const p of [...(l.photos||[]),...(l.neighborhood?.photos||[])])if(p.src?.startsWith('assets/'))try{await access(resolve(root,p.src));}catch{errors.push(`${l.id}: Bilddatei fehlt: ${p.src}`);}
  if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}else console.log(`OK: ${data.listings.length} Wohnungen, alle Angaben und lokalen Bildpfade geprüft.`);
}catch(error){console.error(error.message);process.exitCode=1;}
