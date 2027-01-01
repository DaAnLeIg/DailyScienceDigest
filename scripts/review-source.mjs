import {readFile,stat} from 'node:fs/promises';
import {assessSample} from './reviewed-feeds.mjs';
const [site,path]=process.argv.slice(2);
if(!site||!path||(await stat(path)).size>2000000)throw Error('Provide a site and a local JSON sample up to 2 MB');
const {items,...summary}=assessSample(site,JSON.parse(await readFile(path,'utf8')));
console.log(JSON.stringify(summary,null,2));
if(!items.length)process.exitCode=1;
