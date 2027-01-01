import {mkdir,readFile,writeFile} from 'node:fs/promises';
const out=process.argv[2];
for(const file of ['index.html','bookmarks.html','articles.html','policy.html','terms.html','about.html','style.css','config.js','script.js','src/digest-core.mjs','src/storage.mjs','src/i18n.mjs']){
  let s=await readFile(file,'utf8');
  if(file.endsWith('.html'))s=s.replace('onclick="location.reload()"','id="retryDigest"');
  if(file==='script.js')s+="\ndocument.getElementById('retryDigest')?.addEventListener('click',()=>location.reload());\n";
  if(file==='config.js')s=s.replace("'./data.json'","'https://daanleig.github.io/DailyScienceDigest/data.json'");
  if(file==='script.js'){
    const before=s;
    s=s.replace(/^  \$\('exportBookmarks'\)\.onclick=.*$/m,"  $('exportBookmarks').onclick=()=>window.DigestFiles.save(JSON.stringify({schema:1,bookmarks},null,2));");
    if(s===before)throw Error('Check export integration');
  }
  if(file==='about.html')s=s.replace('medical and life science publications','scientific publications across six sections').replace('Machine translation, preprints','Preprints').replace('local browser storage','local app storage');
  if(file==='terms.html')s=s.replace('Automatically translated text and preprints','Preprints').replace('abstracts and translations','abstracts');
  if(file==='policy.html')s=s.replace('December 2026','January 2027').replace('No Personal Data Collection','Daily Science Digest for Android').replace('saved articles, translations and the cached digest are stored locally in your browser','saved articles and the cached digest are stored locally in the app').replace('clearing site data or browser storage','uninstalling the app or clearing app storage').replace(/If a remote translation service.*applies\./,'Article translation is disabled. Search, bookmark storage and filters run on your device. Exported bookmarks go to the location you choose.').replace('Basic technical information','The app downloads the public digest from GitHub Pages over HTTPS. Basic technical information').replace('such as server logs','such as the IP address and request time');
  if(file==='script.js')s=s.replace('AbortSignal.timeout(20000)','(AbortSignal.timeout ? AbortSignal.timeout(60000) : undefined)');
  if(file==='src/digest-core.mjs'||file==='script.js')s=s.replaceAll('Object.hasOwn(','Object.prototype.hasOwnProperty.call(');
  await mkdir(out+'/src',{recursive:true});
  await writeFile(out+'/'+file,s);
}
