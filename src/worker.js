export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname !== "/api/digest.json") {
      return new Response("Not found", { status: 404 });
    }

    const today = new Date().toISOString().slice(0,10);
    const keys = [today, isoDaysAgo(1)]; // fallback на вчера
    for (const d of keys) {
      const k = `digest:${d}`;
      const cached = await env.KV.get(k, "json");
      if (cached && Array.isArray(cached.articles)) {
        return json(cached, { headers: withCachingHeaders(60) });
      }
    }

    // если нет — соберём прямо сейчас и запишем (ленивая регенерация)
    const data = await buildDigest();            // подтягивает 3 источника и дедуплит
    await env.KV.put(`digest:${today}`, JSON.stringify(data), { expirationTtl: 60*60*48 }); // 48ч
    return json(data, { headers: withCachingHeaders(60) });
  },

  async scheduled(event, env, ctx) {
    // Check if current time is between 1-2 AM
    const now = new Date();
    const hour = now.getUTCHours();
    
    // Only run between 1-2 AM UTC
    if (hour >= 1 && hour < 2) {
      console.log('Running daily article update at', now.toISOString());
      
      try {
        // Generate fresh digest
        const data = await buildDigest();
        const today = new Date().toISOString().slice(0,10);
        
        // Store in KV with 48-hour expiration
        await env.KV.put(`digest:${today}`, JSON.stringify(data), { 
          expirationTtl: 60*60*48 
        });
        
        console.log('Daily article update completed successfully');
      } catch (error) {
        console.error('Daily article update failed:', error);
      }
    }
  },
};

function withCachingHeaders(maxAge) {
  return {
    "content-type": "application/json; charset=utf-8",
    // браузеру можно дать короткий max-age, чтобы SW/IndexedDB рулили,
    // а CDN/Workers всё равно быстро отдадут
    "cache-control": `public, max-age=${maxAge}, s-maxage=${maxAge}, stale-while-revalidate=600`,
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET, OPTIONS",
    "access-control-allow-headers": "Content-Type"
  };
}

function isoDaysAgo(n){
  const d = new Date(); d.setDate(d.getDate()-n);
  return d.toISOString().slice(0,10);
}

function json(obj, init={}) { 
  return new Response(JSON.stringify(obj), init); 
}

// ---- минимальная сборка из трёх источников (без ключей) ----
async function buildDigest(){
  const q = '("science" OR "technology")';
  const [oa, cr, ep] = await Promise.allSettled([
    fetchOpenAlex(q), fetchCrossref(q), fetchEuropePMC(q)
  ]);
  const list = []
    .concat(oa.value || [])
    .concat(cr.value || [])
    .concat(ep.value || []);
  return { generatedAt: new Date().toISOString(), articles: dedup(list) };
}

// Function to categorize articles based on content
function categorizeArticle(article) {
  const title = (article.title || '').toLowerCase();
  const abstract = (article.abstract || '').toLowerCase();
  const source = (article.source || '').toLowerCase();
  const content = `${title} ${abstract} ${source}`;
  
  const categoryKeywords = {
    'Life Sciences & Biomedicine': ['biology', 'biomedicine', 'life sciences', 'genetics', 'molecular biology', 'cell biology', 'immunology', 'neuroscience', 'medicine', 'pharmacology', 'biomedical', 'genetic', 'protein', 'dna', 'rna', 'enzyme', 'metabolism', 'pathogen', 'vaccine', 'antibody', 'cancer', 'oncology', 'tumor', 'clinical', 'medical', 'healthcare', 'diagnosis', 'treatment', 'drug', 'pharmaceutical', 'biotechnology', 'synthetic biology'],
    'Genomics & Proteomics': ['genomics', 'proteomics', 'genome', 'proteome', 'dna sequencing', 'gene expression', 'protein analysis', 'genomic', 'proteomic', 'transcriptomics', 'metabolomics'],
    'Systems Biology & Bioinformatics': ['systems biology', 'bioinformatics', 'computational biology', 'network biology', 'pathway analysis', 'systems', 'network', 'pathway', 'computational'],
    'Medicine & Nursing': ['medicine', 'clinical', 'medical', 'nursing', 'healthcare', 'patient care', 'diagnosis', 'treatment', 'clinical trial', 'patient', 'hospital', 'therapy'],
    'Neuroscience & Cognitive Science': ['neuroscience', 'brain', 'cognitive', 'neural', 'neurobiology', 'psychology', 'behavior', 'neural network', 'cognition', 'mental', 'neurological'],
    'Molecular & Cellular Biology': ['molecular biology', 'cell biology', 'cellular', 'molecular', 'protein', 'enzyme', 'metabolism', 'cell', 'molecule', 'biochemical'],
    'Immunology & Infectious Diseases': ['immunology', 'immune system', 'infectious disease', 'pathogen', 'vaccine', 'antibody', 'immune', 'infection', 'virus', 'bacteria', 'microbial'],
    'Cancer Biology & Oncology': ['cancer', 'oncology', 'tumor', 'carcinoma', 'metastasis', 'chemotherapy', 'cancer therapy', 'malignant', 'neoplasm', 'carcinogenesis'],
    'Pharmacology & Drug Development': ['pharmacology', 'drug development', 'pharmaceutical', 'medication', 'drug discovery', 'clinical trial', 'pharmacokinetic', 'pharmacodynamic', 'therapeutic'],
    'Synthetic Biology & Biotechnology': ['synthetic biology', 'biotechnology', 'genetic engineering', 'synthetic', 'biotech', 'engineered', 'synthetic', 'bioprocess'],
    'Physical Sciences': ['physics', 'physical sciences', 'quantum', 'materials', 'condensed matter', 'particle physics', 'mechanical', 'electromagnetic', 'thermodynamic'],
    'Condensed Matter & Materials Science': ['condensed matter', 'materials science', 'solid state', 'crystal', 'semiconductor', 'superconductor', 'crystal', 'material', 'solid'],
    'Quantum Physics & Quantum Information': ['quantum physics', 'quantum mechanics', 'quantum information', 'quantum computing', 'quantum entanglement', 'quantum', 'quantum state', 'quantum coherence'],
    'Astrophysics & Cosmology': ['astrophysics', 'cosmology', 'astronomy', 'galaxy', 'star', 'planet', 'universe', 'black hole', 'cosmic', 'stellar', 'planetary', 'astronomical'],
    'Nuclear & Particle Physics': ['nuclear physics', 'particle physics', 'nuclear', 'particle accelerator', 'elementary particles', 'nuclear', 'particle', 'hadron', 'lepton'],
    'Plasma Physics & Fusion Energy': ['plasma physics', 'fusion energy', 'plasma', 'fusion', 'tokamak', 'nuclear fusion', 'plasma', 'fusion', 'magnetic confinement'],
    'Geophysics & Planetary Science': ['geophysics', 'planetary science', 'geology', 'earth science', 'seismology', 'planetary', 'geological', 'seismic', 'tectonic'],
    'Chemistry & Chemical Engineering': ['chemistry', 'chemical engineering', 'chemical', 'reaction', 'synthesis', 'catalysis', 'chemical', 'molecular', 'reaction', 'catalyst'],
    'Theoretical & Computational Chemistry': ['theoretical chemistry', 'computational chemistry', 'quantum chemistry', 'molecular modeling', 'theoretical', 'computational', 'modeling'],
    'Organic & Inorganic Synthesis': ['organic synthesis', 'inorganic synthesis', 'organic chemistry', 'inorganic chemistry', 'synthesis', 'organic', 'inorganic', 'synthetic'],
    'Catalysis & Reaction Engineering': ['catalysis', 'reaction engineering', 'catalyst', 'chemical reaction', 'reaction kinetics', 'catalyst', 'reaction', 'kinetics'],
    'Polymer & Supramolecular Chemistry': ['polymer chemistry', 'supramolecular chemistry', 'polymer', 'supramolecular', 'macromolecule', 'polymer', 'supramolecular', 'macromolecular'],
    'Green Chemistry & Sustainable Processes': ['green chemistry', 'sustainable chemistry', 'green synthesis', 'sustainable processes', 'green', 'sustainable', 'environmental'],
    'Nanochemistry & Surface Science': ['nanochemistry', 'surface science', 'nanotechnology', 'nano', 'surface chemistry', 'nanotechnology', 'nano', 'surface', 'nanomaterial'],
    'Engineering & Applied Sciences': ['engineering', 'applied sciences', 'mechanical engineering', 'electrical engineering', 'engineering', 'mechanical', 'electrical', 'civil'],
    'Artificial Intelligence & Machine Learning': ['artificial intelligence', 'machine learning', 'ai', 'ml', 'neural network', 'deep learning', 'artificial intelligence', 'machine learning', 'neural', 'algorithm'],
    'Robotics & Autonomous Systems': ['robotics', 'autonomous systems', 'robot', 'automation', 'autonomous vehicle', 'robotics', 'robot', 'autonomous', 'automation'],
    'Aerospace Engineering': ['aerospace engineering', 'aviation', 'spacecraft', 'aircraft', 'aerospace', 'aviation technology', 'aerospace', 'aviation', 'aircraft', 'spacecraft'],
    'Biomedical Engineering': ['biomedical engineering', 'medical device', 'biomedical', 'medical engineering', 'biomedical', 'medical device', 'prosthetic'],
    'Energy Systems & Clean Tech': ['energy systems', 'clean technology', 'renewable energy', 'solar', 'wind energy', 'energy storage', 'energy', 'renewable', 'solar', 'wind', 'battery'],
    'Civil & Structural Engineering': ['civil engineering', 'structural engineering', 'construction', 'infrastructure', 'structural', 'civil', 'construction', 'infrastructure'],
    'Computational Fluid Dynamics & Mechanics': ['computational fluid dynamics', 'cfd', 'fluid mechanics', 'mechanics', 'fluid dynamics', 'fluid', 'mechanics', 'dynamics'],
    'Environmental & Earth Sciences': ['environmental science', 'earth sciences', 'environment', 'climate', 'ecology', 'environmental', 'earth', 'climate', 'ecological'],
    'Climate Science & Modeling': ['climate science', 'climate modeling', 'climate change', 'global warming', 'climate model', 'climate', 'warming', 'greenhouse', 'carbon'],
    'Sustainability & Renewable Resources': ['sustainability', 'renewable resources', 'sustainable', 'renewable', 'conservation', 'sustainable', 'renewable', 'conservation'],
    'Environmental Toxicology & Pollution Control': ['environmental toxicology', 'pollution control', 'environmental pollution', 'toxicology', 'pollution', 'toxic', 'contamination'],
    'Geology & Mineral Sciences': ['geology', 'mineral sciences', 'geological', 'mineralogy', 'petrology', 'geological', 'mineral', 'rock', 'fossil'],
    'Hydrology & Oceanography': ['hydrology', 'oceanography', 'water science', 'marine science', 'ocean', 'hydrological', 'marine', 'oceanic', 'aquatic'],
    'Biodiversity & Conservation Biology': ['biodiversity', 'conservation biology', 'conservation', 'ecosystem', 'species', 'biodiversity', 'conservation', 'ecosystem', 'wildlife'],
    'Mathematics & Computer Science': ['mathematics', 'computer science', 'math', 'computing', 'algorithm', 'mathematical', 'computational', 'algorithmic'],
    'Applied & Computational Mathematics': ['applied mathematics', 'computational mathematics', 'numerical analysis', 'mathematical modeling', 'applied math', 'numerical', 'modeling'],
    'Topology, Geometry & Algebra': ['topology', 'geometry', 'algebra', 'mathematical', 'geometric', 'algebraic', 'topological', 'geometric', 'algebraic'],
    'Complex Systems & Chaos Theory': ['complex systems', 'chaos theory', 'complexity', 'chaos', 'nonlinear dynamics', 'complex', 'chaos', 'nonlinear', 'dynamics'],
    'Algorithms & Data Structures': ['algorithms', 'data structures', 'algorithm design', 'computational complexity', 'algorithm', 'data structure', 'computational'],
    'Cryptography & Security': ['cryptography', 'security', 'encryption', 'cybersecurity', 'cryptographic', 'cryptographic', 'encryption', 'security'],
    'Human–Computer Interaction': ['human-computer interaction', 'hci', 'user interface', 'user experience', 'interaction design', 'interface', 'user experience', 'interaction'],
    'High-Performance Computing': ['high-performance computing', 'hpc', 'parallel computing', 'supercomputing', 'parallel', 'supercomputing', 'distributed'],
    'Interdisciplinary / Emerging Fields': ['interdisciplinary', 'emerging fields', 'cross-disciplinary', 'transdisciplinary', 'interdisciplinary', 'emerging', 'cross-disciplinary'],
    'Cognitive Robotics & Human Augmentation': ['cognitive robotics', 'human augmentation', 'cognitive', 'augmentation', 'cognitive', 'augmentation', 'enhancement'],
    'Neuroengineering & Brain–Machine Interfaces': ['neuroengineering', 'brain-machine interface', 'neural interface', 'bci', 'neural interface', 'brain-computer'],
    'Quantum Computing & Post-Quantum Cryptography': ['quantum computing', 'post-quantum cryptography', 'quantum algorithm', 'quantum computer', 'post-quantum'],
    'Astrobiology & Origins of Life': ['astrobiology', 'origins of life', 'exobiology', 'life origin', 'astrobiology', 'origin of life', 'exobiology'],
    'Computational Social Science': ['computational social science', 'social computing', 'social network analysis', 'social', 'computational social'],
    'Digital Health & Telemedicine': ['digital health', 'telemedicine', 'health technology', 'digital medicine', 'digital health', 'telemedicine', 'e-health'],
    'Ethics, Policy & Science Communication': ['science communication', 'science policy', 'research ethics', 'science ethics', 'science communication', 'policy', 'ethics']
  };
  
  let bestMatch = 'Interdisciplinary / Emerging Fields';
  let maxMatches = 0;
  
  for (const [category, keywords] of Object.entries(categoryKeywords)) {
    let matches = 0;
    for (const keyword of keywords) {
      if (content.includes(keyword)) {
        matches++;
      }
    }
    if (matches > maxMatches) {
      maxMatches = matches;
      bestMatch = category;
    }
  }
  
  return maxMatches > 0 ? bestMatch : 'Interdisciplinary / Emerging Fields';
}

const toCard = (o) => {
  const article = {
    id: o.id || o.DOI || crypto.randomUUID(),
    title: o.title || o.display_name || (Array.isArray(o.title)?o.title[0]:''),
    authors: o.authors || o.authorString || '',
    abstract: o.abstract || o.abstractText || '',
    goals: '', results: '',
    source: o.source || o.host_venue?.display_name || o.journalTitle || o.sourceTitle || '—',
    url: o.url || o.primary_location?.source?.url || o.URL || '',
    time: o.published_date || o.publication_date || o.pubYear || o.year || ''
  };
  
  // Categorize the article based on its content
  article.category = categorizeArticle(article);
  
  return article;
};

async function fetchOpenAlex(q){
  const FROM = isoDaysAgo(2), TO = new Date().toISOString().slice(0,10);
  const u = `https://api.openalex.org/works?search=${encodeURIComponent(q)}&from_publication_date=${FROM}&to_publication_date=${TO}&per_page=20`;
  const r = await fetch(u); 
  if (!r.ok) throw new Error('OpenAlex HTTP ' + r.status);
  const j = await r.json();
  return (j.results||[]).map(w => toCard({
    id:w.id, title:w.title,
    authors: w.authorships?.map(a=>a.author?.display_name).filter(Boolean).join(', '),
    abstract: w.abstract_inverted_index ? Object.entries(w.abstract_inverted_index).flatMap(([w2,idx])=>idx.map(()=>w2)).join(' ') : '',
    source: w.host_venue?.display_name,
    url: w.primary_location?.source?.url || w.open_access?.oa_url,
    published_date: w.publication_date
  }));
}

async function fetchCrossref(q){
  const FROM = isoDaysAgo(2), TO = new Date().toISOString().slice(0,10);
  const mail = "you@example.com";
  const u = `https://api.crossref.org/works?query=${encodeURIComponent(q)}&filter=from-pub-date:${FROM},until-pub-date:${TO}&rows=20&mailto=${encodeURIComponent(mail)}`;
  const r = await fetch(u); 
  if (!r.ok) throw new Error('Crossref HTTP ' + r.status);
  const j = await r.json();
  return (j.message?.items||[]).map(it => toCard({
    id: it.DOI, title: it.title?.[0],
    authors: it.author?.map(a=>[a.given,a.family].filter(Boolean).join(' ')).join(', '),
    abstract: it.abstract ? it.abstract.replace(/<[^>]+>/g,'') : '',
    sourceTitle: it['container-title']?.[0],
    URL: it.URL,
    year: it['published-online']?.['date-parts']?.[0]?.[0] || it['issued']?.['date-parts']?.[0]?.[0]
  }));
}

async function fetchEuropePMC(q){
  const FROM = isoDaysAgo(2), TO = new Date().toISOString().slice(0,10);
  const epmcQuery = `${q} AND FIRST_PDATE:[${FROM} TO ${TO}]`;
  const u = `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(epmcQuery)}&resulttype=core&format=json&pageSize=20`;
  const r = await fetch(u); 
  if (!r.ok) throw new Error('EuropePMC HTTP ' + r.status);
  const j = await r.json();
  return (j.resultList?.result||[]).map(it => toCard({
    id: it.id, title: it.title, authorString: it.authorString,
    abstractText: it.abstractText, journalTitle: it.journalTitle,
    url: it.fullTextUrlList?.fullTextUrl?.[0]?.url, pubYear: it.pubYear
  }));
}

function dedup(items){
  const seen = new Set(); const out = [];
  for(const a of items){
    const key = (a.url || a.id || a.title || '').toLowerCase();
    if(!key || seen.has(key)) continue;
    seen.add(key); out.push(a);
  }
  return out;
}
