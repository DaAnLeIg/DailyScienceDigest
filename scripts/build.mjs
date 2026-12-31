import {veterinaryCategories} from '../src/digest-core.mjs';
import {readFile,writeFile,cp,mkdir,rm} from 'node:fs/promises';
const out=new URL('../dist/',import.meta.url);
await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});
const files=['google3aef0b97138831b9.html','google2cca46dee5050cfe.html','index.html','articles.html','bookmarks.html','about.html','terms.html','policy.html','style.css','script.js','config.js','data.json','src/digest-core.mjs','src/storage.mjs','src/translation.mjs','src/i18n.mjs'];
for(const file of files){const target=new URL(file,out);await mkdir(new URL('./',target),{recursive:true});await cp(new URL('../'+file,import.meta.url),target)}
// Include publications collected before the veterinary section was introduced.
const path=new URL('data.json',out);
const digest=JSON.parse(await readFile(path,'utf8'));
let count=0;
for(const article of digest.articles){
  article.categories=[...new Set([...article.categories,...veterinaryCategories(article)])];
  if(article.categories.some(k=>k.startsWith('vet')))count++;
}
digest.veterinaryIndexed=true;
await writeFile(path,JSON.stringify(digest));
console.log('Veterinary articles:',count);
console.log('Static site built: dist/');
