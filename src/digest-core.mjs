// Shared deterministic normalization: browser, build job, Worker.
export const WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
export const LANGUAGES = ['en','zh','es','fr','pt','de','he','ru','ja','ko','it','tr','ar'];
export const CATEGORIES = {
  medicine: /\b(medicin\w*|medical|clinical|patient\w*|diagnos\w*|disease\w*|cancer|oncolog\w*|surg\w*|cardiolog\w*|neurolog\w*|psychiatr\w*|radiolog\w*|immunotherap\w*|infectious|infection\w*|diabet\w*|stroke|patholog\w*|pediatr\w*|obstetric\w*|therapeutic\w*|nephrolog\w*|pulmonar\w*|gastroenterolog\w*|ophthalm\w*|hematolog\w*|dermatolog\w*|anesthes\w*)\b|медицин|клиническ|пациент|онколог|болезн|רפוא|קליני|מטופל|医学|临床|疾病|医療|의학|طب(ية|ي)?/iu,
  healthcare: /\b(health\s*care|public health|health services|health systems|health policy|epidemiolog\w*|health equit\w*|global health|health economics|health promotion|disease prevention|telemedicine|digital health|health informatics|hospital\w*)\b|здравоохран|эпидемиолог|בריאות הציבור|公共卫生|医疗卫生/iu,
  nursing: /\b(nurs(?:e|es|ing)|nurse practitioner|midwi(?:fe|fery)|pressure (?:injur\w*|ulcer\w*)|wound care)\b|сестрин|медсестр|медбрат|סיעוד|护理|看護/iu,
  pharmacology: /\b(pharmac\w*|drug (?:discovery|development|delivery|therapy|interaction\w*|resistance|safety|metabolism)|medication\w*|antibiotic\w*|antimicrobial\w*|antiviral\w*|pharmaco\w*|toxicolog\w*|medicinal chemistry|vaccin\w*)\b|фармаколог|лекарствен|фармакокин|תרופ|药理|药物/iu,
  physiotherapy: /\b(physiotherap\w*|physical therap\w*|rehabilitat\w*|occupational therap\w*|exercise therap\w*|musculoskeletal pain|gait training|manual therapy|physical medicine|kinesiolog\w*)\b|физиотерап|реабилитац|פיזיותרפ|物理治疗|康复/iu,
  biology: /\b(biolog\w*|biomedic\w*|life sciences|cell(s|ular)? (?:biology|signaling|signalling|culture|proliferation|differentiation)|molecular biology|immunolog\w*|microbiolog\w*|neuroscien\w*|physiolog\w*|biochem\w*|biophys\w*|protein\w*|enzyme\w*|microbiom\w*|bacteri\w*|virus\w*|fung\w*|botan\w*|zoolog\w*|ecology|biodiversity|evolutionary biology|metabolom\w*|proteom\w*|rna|dna)\b|биолог|биохим|иммунолог|микроби|белок|ביולוג|生物|细胞|蛋白质/iu,
  genetics: /\b(genetic\w*|genom\w*|gene expression|genetic variation|transcriptom\w*|heredit\w*|epigenet\w*|chromosom\w*|allele\w*|mutation\w*|sequencing)\b|генетик|геном|наследствен|גנטיק|基因|遗传/iu,
  geneEngineering: /\b(genetic engineering|gene edit\w*|genome edit\w*|gene therap\w*|crispr|synthetic biology|recombinant dna|transgenic\w*|genetically engineered|gene transfer)\b|генн[а-я]+ инженер|редактировани[ея] ген|הנדסה גנטית|基因工程|基因编辑/iu,
  alternative: /\b(complementary (?:medicine|therap\w*|health)|alternative medicine|integrative medicine|traditional (?:chinese )?medicine|acupuncture|ayurved\w*|homeopath\w*|naturopat\w*|herbal medicine|phytotherap\w*|mind.body therap\w*)\b|альтернативн[а-я]+ медицин|комплементарн|иглоукалыв|רפואה משלימה|中医|针灸/iu,
  biotechnology: /\b(biotech\w*|bioprocess\w*|biomanufactur\w*|biomaterial\w*|tissue engineering|organoid\w*|biomedical engineering|biosensor\w*|bioprint\w*)\b|биотехнолог|ביוטכנולוג|生物技术/iu,
  medicalRobotics: /\b(robot\w*|robotics|exoskeleton\w*|autonomous (?:robot\w*|vehicle\w*|system\w*))\b/iu,
  medicalAI: /\b(artificial intelligence|machine learning|deep learning|large language model\w*|neural network\w*|computer vision|ai)\b|искусственн[а-я]+ интеллект|人工智能|למידת מכונה/iu,
  bioinformatics: /\b(bioinformatic\w*|computational biology|systems biology|genome informatic\w*|clinical informatic\w*|sequence alignment|biological data)\b|биоинформат|ביואינפורמט|生物信息/iu
};
const MEDICAL_IDS = Object.keys(CATEGORIES);
const MORE_CATEGORIES = {
  mathematics: /\b(mathematics|mathematical|algebra|geometry|topology|number theory|differential equations|calculus|combinatorics|mathematical analysis)\b|математ|数学|מתמטיק/iu,
  physics: /\b(physics|physical sciences|quantum|mechanics|thermodynamics|particle physics|optics|photonics|condensed matter|electromagnetism|superconduct\w*)\b|физик|物理学|פיזיק/iu,
  chemistry: /\b(chemistry|chemical sciences|chemical engineering|cataly\w*|electrochem\w*|organic synthesis|inorganic compounds)\b|хими[яич]|化学|כימיה/iu,
  astronomy: /\b(astronomy|astrophys\w*|cosmolog\w*|galax\w*|astronomical|exoplanet\w*|stellar|space science|orbital mechanics|planetary science)\b|астроном|астрофиз|天文学|אסטרונומ/iu,
  computerScience: /\b(computer science|computing|algorithms|software engineering|computer networks|cybersecurity|databases|programming|information systems|computational complexity)\b|информатик|计算机科学|מדעי המחשב/iu,
  engineering: /\b(engineering|mechanical design|electronics|electrical systems|civil engineering|energy systems|renewable energy|solar power|manufacturing|control systems|structural engineering)\b|инженер|工程|הנדס/iu,
  materialsScience: /\b(materials science|nanomaterial\w*|nanotechnolog\w*|alloys|polymers|composites|semiconductors|metallurgy)\b|материаловед|材料科学|מדע החומרים/iu,
  earthScience: /\b(earth science\w*|geolog\w*|geophys\w*|geochem\w*|seismolog\w*|mineralog\w*|meteorolog\w*|atmospheric science\w*)\b|геолог|геофиз|地球科学|גאולוג/iu,
  statistics: /\b(statistics|statistical methods|probability theory|bayesian inference|statistical modeling|stochastic processes)\b|статистик|统计学|סטטיסטיק/iu,
  artificialIntelligence: CATEGORIES.medicalAI,
  robotics: CATEGORIES.medicalRobotics,
  history: /\b(history|historical study|historiography|historical research|historical documents|ancient history)\b|историограф|историческ|历史学|היסטורי/iu,
  philosophy: /\b(philosoph\w*|epistemolog\w*|metaphysic\w*|ethics|moral theory|logic and reasoning)\b|философ|哲学|פילוסופ/iu,
  linguistics: /\b(linguistic\w*|language acquisition|phonolog\w*|syntax|semantics|sociolinguistic\w*|translation studies)\b|лингвист|языкозн|语言学|בלשנות/iu,
  literatureArts: /\b(literary|literature studies|literary criticism|art history|fine arts|musicolog\w*|film studies|visual culture|performing arts)\b|литературовед|искусствовед|文学研究|תולדות האמנות/iu,
  archaeology: /\b(archaeolog\w*|archeolog\w*|palaeoanthropolog\w*|cultural heritage|archaeometry)\b|археолог|考古学|ארכאולוג/iu,
  sociology: /\b(sociolog\w*|social sciences|social inequality|social movements|social policy|demograph\w*|social stratification)\b|социолог|社会学|סוציולוג/iu,
  psychology: /\b(psycholog\w*|cognitive science|behavioral science|behavioural science|developmental psychology|social cognition)\b|психолог|心理学|פסיכולוג/iu,
  education: /\b(education|educational research|pedagog\w*|curriculum|teaching methods|learning outcomes|teacher training)\b|педагог|образовани|教育学|חינוך/iu,
  economics: /\b(economics|econometric\w*|economic growth|finance|financial markets|macroeconom\w*|microeconom\w*)\b|экономик|эконометр|经济学|כלכלה/iu,
  politicsLaw: /\b(political science|politics|public administration|international relations|law|jurisprudence|legal studies|governance|public policy)\b|политолог|правовед|政治学|法学|מדע המדינה|משפטים/iu,
  anthropology: /\b(anthropolog\w*|ethnograph\w*|cultural studies|ethnolog\w*)\b|антрополог|этнограф|人类学|אנתרופולוג/iu,
  agronomy: /\b(agricultur\w*|agronom\w*|crop production|farming|agroecolog\w*|horticultur\w*)\b|агроном|сельск[а-я]+ хозяйств|农业|חקלאות/iu,
  cropScience: /\b(crop\w*|plant science|plant breeding|seed germination|plant physiology|plant genetics|cultivar\w*|horticulture)\b|растениевод|育种|גידולי שדה/iu,
  animalHusbandry: /\b(livestock|animal husbandry|animal science|animal breeding|poultry|cattle|dairy cattle|veterinary science|animal nutrition)\b|животновод|畜牧|משק חי/iu,
  soilScience: /\b(soil\w*|pedology|soil science|fertili[sz]er\w*|soil fertility|soil carbon|agricultural water|irrigation)\b|почвовед|почвен|土壤|קרקע/iu,
  forestry: /\b(forestry|forest science|silviculture|forest management|agroforestry|forest ecology)\b|лесовод|лесн[а-я]+ хозяйств|林业|יערנות/iu,
  agriculturalEngineering: /\b(agricultural engineering|precision agriculture|smart farming|agricultural robot\w*|farm machinery|agricultural automation|agricultural remote sensing)\b|точн[а-я]+ земледел|农业工程|חקלאות מדייקת/iu,
  foodScience: /\b(food science|food technolog\w*|food processing|food safety|food chemistry|food preservation|food microbiology)\b|пищев[а-я]+ технолог|食品科学|מדעי המזון/iu,
  plantProtection: /\b(plant pathology|plant disease\w*|crop protection|pest management|plant protection|phytopatholog\w*|integrated pest management)\b|защит[а-я]+ растений|植物保护|הגנת הצומח/iu,
  sustainableAgriculture: /\b(sustainable agriculture|agricultural economics|agroecosystem\w*|food security|agricultural sustainability|regenerative agriculture|organic farming)\b|устойчив[а-я]+ земледел|粮食安全|חקלאות בת קיימא/iu,
  physicalOceanography: /\b(oceanograph\w*|ocean current\w*|ocean circulation|ocean dynamics|sea level|ocean wave\w*|marine hydrodynamics|ocean mixing|ocean temperature)\b|океанограф|океанолог|海洋学|אוקיינוגרפ/iu,
  chemicalOceanography: /\b(chemical oceanography|marine chemistry|ocean acidification|ocean biogeochemistry|seawater chemistry|marine biogeochemistry|ocean carbon)\b|хими[яич][а-я]* океан|海洋化学|כימיה ימית/iu,
  marineBiology: /\b(marine biolog\w*|marine organism\w*|marine microbiolog\w*|marine biodiversity|marine species|plankton|phytoplankton|zooplankton|coral\w*|marine mammals)\b|морск[а-я]+ биолог|海洋生物|ביולוגיה ימית/iu,
  marineGeology: /\b(marine geology|marine geophysics|seafloor|sea floor|ocean floor|marine sediment\w*|hydrothermal vent\w*|submarine volcan\w*)\b|морск[а-я]+ геолог|海洋地质|גאולוגיה ימית/iu,
  marineEcology: /\b(marine ecolog\w*|marine ecosystem\w*|ocean pollution|marine pollution|marine conservation|marine plastic\w*|seagrass|ocean biodiversity)\b|морск[а-я]+ эколог|海洋生态|אקולוגיה ימית/iu,
  oceanClimate: /\b(ocean climate|ocean.atmosphere|marine heatwave\w*|ocean warming|ocean heat|el ni[nñ]o|la ni[nñ]a|ocean climate change)\b|океан[а-я]* климат|海洋气候|אקלים האוקיינוס/iu,
  fisheries: /\b(fisheries|aquaculture|fishery|fisheries science|fish stock\w*|marine fish|fish population\w*|fish farming)\b|рыболов|аквакультур|渔业|水产养殖|דיג|חקלאות ימית/iu,
  marineEngineering: /\b(marine engineering|ocean engineering|underwater robotics|autonomous underwater vehicle\w*|ocean observing|ocean sensors|ocean technology|offshore engineering)\b|морск[а-я]+ инженер|海洋工程|הנדסה ימית/iu,
  coastalScience: /\b(coastal science|coastal engineering|coastal erosion|coastal ecosystem\w*|coastal oceanography|estuaries|estuarine|coastal management|tidal dynamics)\b|прибрежн[а-я]+ зон|海岸科学|מדעי החוף/iu
};
Object.assign(CATEGORIES,MORE_CATEGORIES);
const vetTopics = {
  vetGeneral: /\bveterinar\w*|\bvétérinair|\bveterinári|ветеринар|וטרינר|兽医|獸醫|獣医|수의학|بيطر/iu,
  vetPets: /\b(?:dogs?|cats?|canine|feline|pupp(?:y|ies)|kittens?|companion animals?|pets?)\b|собак|кошек|кошк|כלבים|חתולים|犬|猫/iu,
  vetLivestock: /\b(?:livestock|cattle|cows?|bovine|calves|sheep|ovine|goats?|caprine|pigs?|swine|porcine|poultry|chickens?|broilers?|ruminants?)\b|скота|коров|свиней|овец|птицевод|בקר|家畜|家禽/iu,
  vetEquine: /\b(?:equine|horses?|foals?|mares?|ponies|donkeys?)\b|лошад|סוסים/iu,
  vetInfections: /\b(?:infect\w*|zoono\w*|parasit\w*|viral|virus\w*|bacterial|rabies|vaccin\w*|outbreaks?|parvovirus|distemper|brucellosis|avian influenza|african swine fever|foot.and.mouth disease)\b|инфекц|зооноз|паразит|заразн|זיהו[םמ]|感染/iu
};
const animalCare = /\b(?:animal (?:health|diseases?|hospital|clinics?)|herd health|poultry medicine|small animal practice|avian influenza|african swine fever|foot.and.mouth disease)\b|здоровь[ея] животных|болезни животных|בריאות בעלי חיים|动物医学/iu;
const clinical = /\b(?:disease\w*|disorders?|syndrome|diagnos\w*|treat\w*|therap\w*|surg\w*|clinical|health|injur\w*|fractures?|tumou?rs?|cancer|lymphoma|mastitis|lameness|colic|pain|arthritis|dermatitis|cardiomyopathy|leukemia|ana?esthesia|mortality|patholog\w*|veterinar\w*)\b|лечени|заболеван|болезн|диагностик|мастит|מחלה|טיפול|疾病/iu;
export function veterinaryCategories(a){
  const title=String(a.title||'').replace(/\b(?:PET|CAT)\b/g,'');
  const context=[title,a.source,a.classificationText].filter(Boolean).join(' ');
  const direct=vetTopics.vetGeneral.test(context)||animalCare.test(context);
  const species=['vetPets','vetLivestock','vetEquine'].filter(k=>vetTopics[k].test(direct?context:title));
  if(!direct && (!species.length || !(clinical.test(title)||vetTopics.vetInfections.test(title))))return [];
  if(!direct && /\b(?:animal model|murine model|mouse model|rat model|human patients?|dog bites? in children|canine teeth|canine impaction|PET scan)\b/i.test(title))return [];
  const tags=direct?['vetGeneral',...species]:species;
  if(vetTopics.vetInfections.test(context))tags.push('vetInfections');
  return tags;
}
Object.assign(CATEGORIES,vetTopics);
export const SECTIONS = Object.freeze({
  medicine: MEDICAL_IDS,
  exact: ['mathematics','physics','chemistry','astronomy','computerScience','engineering','materialsScience','earthScience','statistics','artificialIntelligence','robotics'],
  humanities: ['history','philosophy','linguistics','literatureArts','archaeology','sociology','psychology','education','economics','politicsLaw','anthropology'],
  agriculture: ['agronomy','cropScience','animalHusbandry','soilScience','forestry','agriculturalEngineering','foodScience','plantProtection','sustainableAgriculture'],
  oceanology: ['physicalOceanography','chemicalOceanography','marineBiology','marineGeology','marineEcology','oceanClimate','fisheries','marineEngineering','coastalScience'],
  veterinary: Object.keys(vetTopics)
});
export const SECTION_IDS = Object.keys(SECTIONS);
export const CATEGORY_IDS = Object.keys(CATEGORIES);
export function sanitizeSection(v){return SECTION_IDS.includes(v)?v:'medicine'}
export function sanitizeSubcategories(section,values){
  if(!Array.isArray(values)||values.includes('all'))return ['all'];
  const picked=[...new Set(values.filter(x=>SECTIONS[sanitizeSection(section)].includes(x)))];
  return picked.length?picked:['all'];
}
export function sectionMatches(a,section,values=['all']){
  const ids=SECTIONS[sanitizeSection(section)],selected=sanitizeSubcategories(section,values);
  return Array.isArray(a?.categories)&&a.categories.some(x=>ids.includes(x)&&(selected.includes('all')||selected.includes(x)));
}
const inter = ['medicalRobotics','medicalAI'];
export function classify(a) {
  const txt = [a.title,a.abstract,a.classificationText,a.source].filter(Boolean).join(' ');
  const matches = CATEGORY_IDS.filter(k=>!Object.hasOwn(vetTopics,k) && !inter.includes(k) && CATEGORIES[k].test(txt));
  // AI and general-purpose robotics alone are not biomedical subjects.
  if (matches.some(k=>MEDICAL_IDS.includes(k))) for (const k of inter) if(CATEGORIES[k].test(txt)) matches.push(k);
  return matches.concat(veterinaryCategories(a));
}
export function plain(v) {
  if(typeof v !== 'string')return '';
  return v.replace(/<[^>]*>/g,' ').replace(/&(?:amp|lt|gt|quot|apos|nbsp);/g,m=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'",'&nbsp;':' '})[m]).replace(/\s+/g,' ').trim();
}
export function urlSafe(v) {
  if(typeof v !== 'string')return '';
  try {const u=new URL(v);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password?u.href:''}catch{return ''}
}
export function doiNorm(v) {
  const d=String(v||'').trim().replace(/^https?:\/\/(?:dx\.)?doi\.org\//i,'').replace(/^doi:\s*/i,'').toLowerCase();
  return /^10\.\d{4,9}\/[^\s<>"]+$/i.test(d)?d:'';
}
export function doiURL(doi){doi=doiNorm(doi);return doi?'https://doi.org/'+doi.split('/').map(encodeURIComponent).join('/'):''}
export function normalizedTitle(v){return plain(v).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()}
export function publicationDate(v) {
  if (Array.isArray(v)) {
    if(v.length<3)return '';
    v=v.map((x,i)=>String(x).padStart(i===0?4:2,'0')).join('-');
  }
  if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(v))return '';
  const day=new Date(v.slice(0,10)+'T00:00:00Z');
  if(!Number.isFinite(day.getTime())||day.toISOString().slice(0,10)!==v.slice(0,10))return '';
  const d=new Date(v.length===10?v+'T00:00:00Z':v);
  if(!Number.isFinite(d.getTime()))return '';
  return v.length===10?v:d.toISOString();
}
export function inWindow(date,now=Date.now()) {
  const v=publicationDate(date);
  if(!v)return false;
  const ts=Date.parse(v);
  return ts>=now-WINDOW_MS && ts<=now;
}
export function interval(now=Date.now()){return {from:new Date(now-WINDOW_MS).toISOString().slice(0,10),to:new Date(now).toISOString().slice(0,10)}}
export function abstractFromIndex(index){
  if(!index||typeof index!=='object')return '';
  const words=[];for(const [word,positions] of Object.entries(index)) for(const p of positions||[])if(Number.isInteger(p)&&p>=0&&p<30000)words[p]=word;
  return words.filter(Boolean).join(' ');
}
export function reusableLicense(v){
  const s=String(v||'').toLowerCase().replace(/_/g,'-').replace(/\s+/g,'-');
  return /(?:creativecommons\.org\/(?:licenses\/by(?:-sa)?\/|publicdomain\/zero\/)|^cc-?by(?:-sa)?(?:-?\d(?:\.\d)?)?$|^cc0(?:-?1(?:\.0)?)?$)/.test(s)&&!/(?:-nd|\/by-nd|\/by-nc-nd)/.test(s);
}
export function stableId(a){return a.doi?'doi:'+a.doi:a.pmid?'pmid:'+a.pmid:a.pmcid?'pmcid:'+a.pmcid:a.providerId?'provider:'+a.providerId:'title:'+normalizedTitle(a.title)+'|'+a.date.slice(0,10)}
export function normalize(raw){
  const title=plain(raw.title),doi=doiNorm(raw.doi),date=publicationDate(raw.date);
  if(!title)return null;
  const pmid=/^\d+$/.test(String(raw.pmid||''))?String(raw.pmid):'';
  const pmcid=/^PMC\d+$/i.test(String(raw.pmcid||''))?String(raw.pmcid).toUpperCase():'';
  const source=plain(raw.source);
  const originalUrl=doiURL(doi)||urlSafe(raw.originalUrl)||(pmid?'https://pubmed.ncbi.nlm.nih.gov/'+pmid+'/':pmcid?'https://pmc.ncbi.nlm.nih.gov/articles/'+pmcid+'/':'');
  const abstract=plain(raw.abstract).slice(0,30000);
  const a={title,doi,date,pmid,pmcid,source,authors:plain(raw.authors).slice(0,10000),abstract,classificationText:plain(raw.classificationText).slice(0,10000),language:String(raw.language||'').toLowerCase().slice(0,20),license:plain(raw.license),originalUrl,oaUrl:urlSafe(raw.oaUrl),isOA:raw.isOA===true,preprint:raw.preprint===true,retracted:raw.retracted===true,retractionNotice:raw.retractionNotice===true,type:plain(raw.type),sources:[...new Set((Array.isArray(raw.sources)?raw.sources:[raw.provider]).filter(x=>typeof x==='string'&&x.length<120))],providerId:plain(raw.providerId),trialIds:[...new Set((raw.trialIds||[]).filter(s=>/^NCT\d{8}$/.test(s)))],peerReviewed:raw.peerReviewed===true,abstractReusable:reusableLicense(raw.license)};
  a.categories=classify(a);a.id=stableId(a);
  return a;
}
function aliases(a){const t=normalizedTitle(a.title);return [a.doi&&'doi:'+a.doi,a.pmid&&'pmid:'+a.pmid,a.pmcid&&'pmcid:'+a.pmcid,a.providerId&&'provider:'+a.providerId,t.length>=24&&'title:'+t].filter(Boolean)}
function merge(a,b){
  const date=a.date&&b.date?(Date.parse(a.date)<=Date.parse(b.date)?a.date:b.date):a.date||b.date;
  const abs=[a,b].filter(x=>x.abstractReusable&&x.abstract).sort((x,y)=>y.abstract.length-x.abstract.length)[0]||[a,b].sort((x,y)=>y.abstract.length-x.abstract.length)[0];
  const r={...a,doi:a.doi||b.doi,pmid:a.pmid||b.pmid,pmcid:a.pmcid||b.pmcid,date,originalUrl:doiURL(a.doi||b.doi)||a.originalUrl||b.originalUrl,oaUrl:a.oaUrl||b.oaUrl,isOA:a.isOA||b.isOA,abstract:abs.abstract,license:abs.license||a.license||b.license,abstractReusable:abs.abstractReusable,authors:a.authors||b.authors,source:a.source||b.source,language:a.language||b.language,type:a.type||b.type,preprint:a.preprint||b.preprint,retracted:a.retracted||b.retracted,retractionNotice:a.retractionNotice||b.retractionNotice,peerReviewed:a.peerReviewed||b.peerReviewed,sources:[...new Set([...a.sources,...b.sources])],categories:[...new Set([...a.categories,...b.categories])],trialIds:[...new Set([...a.trialIds,...b.trialIds])]};
  r.id=stableId(r);return r;
}
export function deduplicate(items){
  const groups=new Set(),idx=new Map();
  for(const raw of items){const a=raw?.categories?raw:normalize(raw);if(!a)continue;let matches=[...new Set(aliases(a).map(x=>idx.get(x)).filter(Boolean))];
    // Equal titles alone cannot merge different DOIs (preprint vs published paper).
    matches=matches.filter(b=>!a.doi||!b.doi||a.doi===b.doi);
    let combined=a;for(const b of matches){combined=merge(b,combined);groups.delete(b);for(const k of aliases(b))idx.set(k,combined)}
    groups.add(combined);for(const k of aliases(combined))idx.set(k,combined);
  }return [...groups];
}
export function eligible(items,now=Date.now()){
  return deduplicate(items).filter(a=>a.isOA && a.oaUrl && a.originalUrl && a.categories.length && inWindow(a.date,now) && (!a.type || !/^(?:dataset|book|book-chapter|dissertation|report|paratext|news|editorial|letter|erratum|reference-entry|standard|peer-review|grant)$/i.test(a.type) || a.retractionNotice)).map(a=>{
    // Do not redistribute or translate abstracts with no compatible reuse permission.
    const {classificationText,providerId,abstractReusable,...record}=a;
    const abstract=a.abstractReusable?a.abstract:'';
    const trialIds=[...new Set([...a.trialIds,...(a.abstract.match(/\bNCT\d{8}\b/g)||[])])];
    return {...record,abstract,trialIds,abstractAvailable:!!abstract,category:record.categories[0]};
  }).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)||a.title.localeCompare(b.title));
}
export function validateSaved(a){
  if(!a||typeof a!=='object'||typeof a.title!=='string'||a.title.length>3000||!urlSafe(a.originalUrl)||!publicationDate(a.date))return null;
  const n=normalize({...a,providerId:a.providerId||(!a.doi&&!a.pmid&&!a.pmcid&&typeof a.id==='string'&&a.id.startsWith('provider:')?a.id.slice(9):''),abstractReusable:a.abstractReusable===true||reusableLicense(a.license)});
  if(!n||!n.isOA||!n.oaUrl||!Array.isArray(a.categories)||!a.categories.some(x=>CATEGORY_IDS.includes(x)))return null;
  n.categories=[...new Set(a.categories.filter(x=>CATEGORY_IDS.includes(x)))];
  const safe={...n,abstract:n.abstractReusable?n.abstract:'',category:n.categories[0],savedAt:typeof a.savedAt==='string'?a.savedAt:new Date().toISOString()};
  safe.verifiedTrials=Array.isArray(a.verifiedTrials)?a.verifiedTrials.filter(x=>/^NCT\d{8}$/.test(x)):[];
  if(a.translations&&typeof a.translations==='object'){safe.translations={};for(const lang of LANGUAGES){const v=a.translations[lang];if(v&&typeof v.title==='string'&&v.title.length<=10000&&typeof v.abstract==='string'&&v.abstract.length<=60000)safe.translations[lang]={title:v.title,abstract:safe.abstract?v.abstract:''}}}
  return safe;
}
