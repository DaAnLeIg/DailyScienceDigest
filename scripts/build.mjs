import {cp,mkdir,rm} from 'node:fs/promises';
const out=new URL('../dist/',import.meta.url);
await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});
const files=['google2cca46dee5050cfe.html','index.html','articles.html','bookmarks.html','about.html','terms.html','policy.html','style.css','script.js','config.js','data.json','src/digest-core.mjs','src/storage.mjs','src/translation.mjs','src/i18n.mjs'];
for(const file of files){const target=new URL(file,out);await mkdir(new URL('./',target),{recursive:true});await cp(new URL('../'+file,import.meta.url),target)}
console.log('Static site built: dist/');
