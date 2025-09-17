// Global state
let articles = [];
let selectedCategories = ['all'];
let selectedLanguage = 'en';
let isTranslating = false;

// Storage keys
const STORAGE_KEYS = {
  CATEGORIES: 'dailyScienceDigest_categories',
  LANGUAGE: 'dailyScienceDigest_language'
};

// Save state to localStorage
function saveState() {
  try {
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(selectedCategories));
    localStorage.setItem(STORAGE_KEYS.LANGUAGE, selectedLanguage);
  } catch (error) {
    console.warn('Failed to save state to localStorage:', error);
  }
}

// Load state from localStorage
function loadState() {
  try {
    // Load categories
    const savedCategories = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
    if (savedCategories) {
      const parsed = JSON.parse(savedCategories);
      if (Array.isArray(parsed) && parsed.length > 0) {
        selectedCategories = parsed;
      }
    }
    
    // Load language
    const savedLanguage = localStorage.getItem(STORAGE_KEYS.LANGUAGE);
    if (savedLanguage && translations[savedLanguage]) {
      selectedLanguage = savedLanguage;
    }
  } catch (error) {
    console.warn('Failed to load state from localStorage:', error);
  }
}

// --- Remote sources config ---
const USE_REMOTE = true;                  // включить загрузку из интернета
const DEFAULT_QUERY = '("science" OR "technology")';
const DAYS_WINDOW = 2;                    // последние 2 дня
const CROSSREF_MAILTO = 'you@example.com'; // поставь свой e-mail (вежливость для Crossref)

// --- IndexedDB config ---
const DIGEST_KEY = 'latest-digest';       // один ключ на суточный дайджест
const TTL_MS = 48*60*60*1000;            // 48 часов
const DB_NAME = 'digest-db';
const STORE = 'digests';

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

// нормализация к вашему формату карточки
const toCard = (o) => {
  const article = {
    id: o.id || o.DOI || o.pmid || o.arxivId || (self.crypto?.randomUUID?.() || String(Math.random())),
    title: o.title || o.display_name || o.title_text || (Array.isArray(o.title) ? o.title[0] : ''),
    authors: o.authors
      || (o.authors_list?.join(', ') ?? o.authorString)
      || (o.authorships?.map(a=>a.author?.display_name).filter(Boolean).join(', '))
      || (o.author?.map(a=>[a.given,a.family].filter(Boolean).join(' ')).join(', '))
      || '',
    abstract: o.abstract || o.abstractText || o.abstracts?.[0]?.text || '',
    goals: '',
    results: '',
    source: o.source || o.host_venue?.display_name || o.journal?.title || o.sourceTitle || o.journalTitle || '—',
    url: o.url
      || o.openAccessPdf?.url
      || o.best_oa_location?.url
      || o.fulltextUrl
      || o.fullTextUrlList?.fullTextUrl?.[0]?.url
      || o.link
      || o.primary_location?.source?.url
      || o.URL
      || '',
    time: o.published_date || o.publication_date || o.createdDate || o.pubYear || o.year || o.pubdate || ''
  };
  
  // Categorize the article based on its content
  article.category = categorizeArticle(article);
  
  return article;
};

// утилиты даты
function isoDaysAgo(n){
  const d = new Date();
  d.setDate(d.getDate()-n);
  return d.toISOString().slice(0,10);
}
const FROM_DATE = isoDaysAgo(DAYS_WINDOW);
const TO_DATE   = new Date().toISOString().slice(0,10);

// Configuration from config.js
const config = window.APP_CONFIG || {};

// --- IndexedDB helpers ---
function openDB(){
  return new Promise((resolve,reject)=>{
    const req = indexedDB.open(DB_NAME,1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet(key){
  const db = await openDB();
  return new Promise((res,rej)=>{
    const tx = db.transaction(STORE,'readonly');
    const req = tx.objectStore(STORE).get(key);
    req.onsuccess = () => res(req.result || null);
    req.onerror = () => rej(req.error);
  });
}

async function idbSet(key, val){
  const db = await openDB();
  return new Promise((res,rej)=>{
    const tx = db.transaction(STORE,'readwrite');
    tx.objectStore(STORE).put(val, key);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}

// Translation data
const translations = {
  en: {
    categories: 'Categories',
    translate: 'Translate',
    translating: 'Translating...',
    readFullArticle: 'Read Full Article',
    abstract: 'Abstract:',
    goals: 'Goals:',
    results: 'Results & Conclusions:',
    source: 'Source:',
    loadingArticles: 'Loading articles...',
    noArticlesFound: 'No articles found for the selected category.',
    tryAgain: 'Try again',
    terms: 'Terms',
    privacyPolicy: 'Privacy Policy',
    about: 'About',
    mission: 'Our mission is to democratize scientific knowledge and keep the world informed about the latest discoveries. We aggregate and present scientific articles from open access sources to promote science literacy and accessibility.',
    copyright: '© 2025 Daily Science Digest. All rights reserved.',
    home: 'Home',
    siteTitle: 'Daily Science Digest',
    siteSubtitle: 'Latest scientific discoveries from the past 48 hours',
    all: 'All',
    // Category translations
    'Life Sciences & Biomedicine': 'Life Sciences & Biomedicine',
    'Genomics & Proteomics': 'Genomics & Proteomics',
    'Systems Biology & Bioinformatics': 'Systems Biology & Bioinformatics',
    'Medicine & Nursing': 'Medicine & Nursing',
    'Neuroscience & Cognitive Science': 'Neuroscience & Cognitive Science',
    'Molecular & Cellular Biology': 'Molecular & Cellular Biology',
    'Immunology & Infectious Diseases': 'Immunology & Infectious Diseases',
    'Cancer Biology & Oncology': 'Cancer Biology & Oncology',
    'Pharmacology & Drug Development': 'Pharmacology & Drug Development',
    'Synthetic Biology & Biotechnology': 'Synthetic Biology & Biotechnology',
    'Physical Sciences': 'Physical Sciences',
    'Condensed Matter & Materials Science': 'Condensed Matter & Materials Science',
    'Quantum Physics & Quantum Information': 'Quantum Physics & Quantum Information',
    'Astrophysics & Cosmology': 'Astrophysics & Cosmology',
    'Nuclear & Particle Physics': 'Nuclear & Particle Physics',
    'Plasma Physics & Fusion Energy': 'Plasma Physics & Fusion Energy',
    'Geophysics & Planetary Science': 'Geophysics & Planetary Science',
    'Chemistry & Chemical Engineering': 'Chemistry & Chemical Engineering',
    'Theoretical & Computational Chemistry': 'Theoretical & Computational Chemistry',
    'Organic & Inorganic Synthesis': 'Organic & Inorganic Synthesis',
    'Catalysis & Reaction Engineering': 'Catalysis & Reaction Engineering',
    'Polymer & Supramolecular Chemistry': 'Polymer & Supramolecular Chemistry',
    'Green Chemistry & Sustainable Processes': 'Green Chemistry & Sustainable Processes',
    'Nanochemistry & Surface Science': 'Nanochemistry & Surface Science',
    'Engineering & Applied Sciences': 'Engineering & Applied Sciences',
    'Artificial Intelligence & Machine Learning': 'Artificial Intelligence & Machine Learning',
    'Robotics & Autonomous Systems': 'Robotics & Autonomous Systems',
    'Aerospace Engineering': 'Aerospace Engineering',
    'Biomedical Engineering': 'Biomedical Engineering',
    'Energy Systems & Clean Tech': 'Energy Systems & Clean Tech',
    'Civil & Structural Engineering': 'Civil & Structural Engineering',
    'Computational Fluid Dynamics & Mechanics': 'Computational Fluid Dynamics & Mechanics',
    'Environmental & Earth Sciences': 'Environmental & Earth Sciences',
    'Climate Science & Modeling': 'Climate Science & Modeling',
    'Sustainability & Renewable Resources': 'Sustainability & Renewable Resources',
    'Environmental Toxicology & Pollution Control': 'Environmental Toxicology & Pollution Control',
    'Geology & Mineral Sciences': 'Geology & Mineral Sciences',
    'Hydrology & Oceanography': 'Hydrology & Oceanography',
    'Biodiversity & Conservation Biology': 'Biodiversity & Conservation Biology',
    'Mathematics & Computer Science': 'Mathematics & Computer Science',
    'Applied & Computational Mathematics': 'Applied & Computational Mathematics',
    'Topology, Geometry & Algebra': 'Topology, Geometry & Algebra',
    'Complex Systems & Chaos Theory': 'Complex Systems & Chaos Theory',
    'Algorithms & Data Structures': 'Algorithms & Data Structures',
    'Cryptography & Security': 'Cryptography & Security',
    'Human–Computer Interaction': 'Human–Computer Interaction',
    'High-Performance Computing': 'High-Performance Computing',
    'Interdisciplinary / Emerging Fields': 'Interdisciplinary / Emerging Fields',
    'Cognitive Robotics & Human Augmentation': 'Cognitive Robotics & Human Augmentation',
    'Neuroengineering & Brain–Machine Interfaces': 'Neuroengineering & Brain–Machine Interfaces',
    'Quantum Computing & Post-Quantum Cryptography': 'Quantum Computing & Post-Quantum Cryptography',
    'Astrobiology & Origins of Life': 'Astrobiology & Origins of Life',
    'Computational Social Science': 'Computational Social Science',
    'Digital Health & Telemedicine': 'Digital Health & Telemedicine',
    'Ethics, Policy & Science Communication': 'Ethics, Policy & Science Communication'
  },
  zh: {
    categories: '分类',
    translate: '翻译',
    translating: '翻译中...',
    readFullArticle: '阅读全文',
    abstract: '摘要：',
    goals: '目标：',
    results: '结果与结论：',
    source: '来源：',
    loadingArticles: '正在加载文章...',
    noArticlesFound: '未找到所选分类的文章。',
    tryAgain: '重试',
    terms: '条款',
    privacyPolicy: '隐私政策',
    about: '关于',
    mission: '我们的使命是民主化科学知识，让世界了解最新发现。我们聚合和展示来自开放获取来源的科学文章，以促进科学素养和可访问性。',
    copyright: '© 2025 每日科学文摘。保留所有权利。',
    home: '首页',
    siteTitle: '每日科学文摘',
    siteSubtitle: '过去48小时的最新科学发现',
    all: '全部',
    // Category translations
    'Life Sciences & Biomedicine': '生命科学与生物医学',
    'Genomics & Proteomics': '基因组学与蛋白质组学',
    'Systems Biology & Bioinformatics': '系统生物学与生物信息学',
    'Medicine & Nursing': '医学与护理',
    'Neuroscience & Cognitive Science': '神经科学与认知科学',
    'Molecular & Cellular Biology': '分子与细胞生物学',
    'Immunology & Infectious Diseases': '免疫学与传染病',
    'Cancer Biology & Oncology': '癌症生物学与肿瘤学',
    'Pharmacology & Drug Development': '药理学与药物开发',
    'Synthetic Biology & Biotechnology': '合成生物学与生物技术',
    'Physical Sciences': '物理科学',
    'Condensed Matter & Materials Science': '凝聚态物理与材料科学',
    'Quantum Physics & Quantum Information': '量子物理与量子信息',
    'Astrophysics & Cosmology': '天体物理学与宇宙学',
    'Nuclear & Particle Physics': '核物理与粒子物理',
    'Plasma Physics & Fusion Energy': '等离子体物理与聚变能',
    'Geophysics & Planetary Science': '地球物理与行星科学',
    'Chemistry & Chemical Engineering': '化学与化学工程',
    'Theoretical & Computational Chemistry': '理论与计算化学',
    'Organic & Inorganic Synthesis': '有机与无机合成',
    'Catalysis & Reaction Engineering': '催化与反应工程',
    'Polymer & Supramolecular Chemistry': '聚合物与超分子化学',
    'Green Chemistry & Sustainable Processes': '绿色化学与可持续工艺',
    'Nanochemistry & Surface Science': '纳米化学与表面科学',
    'Engineering & Applied Sciences': '工程与应用科学',
    'Artificial Intelligence & Machine Learning': '人工智能与机器学习',
    'Robotics & Autonomous Systems': '机器人学与自主系统',
    'Aerospace Engineering': '航空航天工程',
    'Biomedical Engineering': '生物医学工程',
    'Energy Systems & Clean Tech': '能源系统与清洁技术',
    'Civil & Structural Engineering': '土木与结构工程',
    'Computational Fluid Dynamics & Mechanics': '计算流体动力学与力学',
    'Environmental & Earth Sciences': '环境与地球科学',
    'Climate Science & Modeling': '气候科学与建模',
    'Sustainability & Renewable Resources': '可持续性与可再生资源',
    'Environmental Toxicology & Pollution Control': '环境毒理学与污染控制',
    'Geology & Mineral Sciences': '地质学与矿物科学',
    'Hydrology & Oceanography': '水文学与海洋学',
    'Biodiversity & Conservation Biology': '生物多样性与保护生物学',
    'Mathematics & Computer Science': '数学与计算机科学',
    'Applied & Computational Mathematics': '应用与计算数学',
    'Topology, Geometry & Algebra': '拓扑学、几何学与代数',
    'Complex Systems & Chaos Theory': '复杂系统与混沌理论',
    'Algorithms & Data Structures': '算法与数据结构',
    'Cryptography & Security': '密码学与安全',
    'Human–Computer Interaction': '人机交互',
    'High-Performance Computing': '高性能计算',
    'Interdisciplinary / Emerging Fields': '跨学科/新兴领域',
    'Cognitive Robotics & Human Augmentation': '认知机器人学与人类增强',
    'Neuroengineering & Brain–Machine Interfaces': '神经工程与脑机接口',
    'Quantum Computing & Post-Quantum Cryptography': '量子计算与后量子密码学',
    'Astrobiology & Origins of Life': '天体生物学与生命起源',
    'Computational Social Science': '计算社会科学',
    'Digital Health & Telemedicine': '数字健康与远程医疗',
    'Ethics, Policy & Science Communication': '伦理学、政策与科学传播'
  },
  es: {
    categories: 'Categorías',
    translate: 'Traducir',
    translating: 'Traduciendo...',
    readFullArticle: 'Leer artículo completo',
    abstract: 'Resumen:',
    goals: 'Objetivos:',
    results: 'Resultados y conclusiones:',
    source: 'Fuente:',
    loadingArticles: 'Cargando artículos...',
    noArticlesFound: 'No se encontraron artículos para la categoría seleccionada.',
    tryAgain: 'Intentar de nuevo',
    terms: 'Términos',
    privacyPolicy: 'Política de privacidad',
    about: 'Acerca de',
    mission: 'Nuestra misión es democratizar el conocimiento científico y mantener al mundo informado sobre los últimos descubrimientos. Agregamos y presentamos artículos científicos de fuentes de acceso abierto para promover la alfabetización científica y la accesibilidad.',
    copyright: '© 2025 Resumen Científico Diario. Todos los derechos reservados.',
    home: 'Inicio',
    siteTitle: 'Resumen Científico Diario',
    siteSubtitle: 'Últimos descubrimientos científicos de las últimas 48 horas',
    all: 'Todos',
    // Category translations
    'Life Sciences & Biomedicine': 'Ciencias de la Vida y Biomedicina',
    'Genomics & Proteomics': 'Genómica y Proteómica',
    'Systems Biology & Bioinformatics': 'Biología de Sistemas y Bioinformática',
    'Medicine & Nursing': 'Medicina y Enfermería',
    'Neuroscience & Cognitive Science': 'Neurociencia y Ciencia Cognitiva',
    'Molecular & Cellular Biology': 'Biología Molecular y Celular',
    'Immunology & Infectious Diseases': 'Inmunología y Enfermedades Infecciosas',
    'Cancer Biology & Oncology': 'Biología del Cáncer y Oncología',
    'Pharmacology & Drug Development': 'Farmacología y Desarrollo de Medicamentos',
    'Synthetic Biology & Biotechnology': 'Biología Sintética y Biotecnología',
    'Physical Sciences': 'Ciencias Físicas',
    'Condensed Matter & Materials Science': 'Materia Condensada y Ciencia de Materiales',
    'Quantum Physics & Quantum Information': 'Física Cuántica e Información Cuántica',
    'Astrophysics & Cosmology': 'Astrofísica y Cosmología',
    'Nuclear & Particle Physics': 'Física Nuclear y de Partículas',
    'Plasma Physics & Fusion Energy': 'Física de Plasmas y Energía de Fusión',
    'Geophysics & Planetary Science': 'Geofísica y Ciencia Planetaria',
    'Chemistry & Chemical Engineering': 'Química e Ingeniería Química',
    'Theoretical & Computational Chemistry': 'Química Teórica y Computacional',
    'Organic & Inorganic Synthesis': 'Síntesis Orgánica e Inorgánica',
    'Catalysis & Reaction Engineering': 'Catálisis e Ingeniería de Reacciones',
    'Polymer & Supramolecular Chemistry': 'Química de Polímeros y Supramolecular',
    'Green Chemistry & Sustainable Processes': 'Química Verde y Procesos Sostenibles',
    'Nanochemistry & Surface Science': 'Nanoquímica y Ciencia de Superficies',
    'Engineering & Applied Sciences': 'Ingeniería y Ciencias Aplicadas',
    'Artificial Intelligence & Machine Learning': 'Inteligencia Artificial y Aprendizaje Automático',
    'Robotics & Autonomous Systems': 'Robótica y Sistemas Autónomos',
    'Aerospace Engineering': 'Ingeniería Aeroespacial',
    'Biomedical Engineering': 'Ingeniería Biomédica',
    'Energy Systems & Clean Tech': 'Sistemas Energéticos y Tecnología Limpia',
    'Civil & Structural Engineering': 'Ingeniería Civil y Estructural',
    'Computational Fluid Dynamics & Mechanics': 'Dinámica de Fluidos Computacional y Mecánica',
    'Environmental & Earth Sciences': 'Ciencias Ambientales y de la Tierra',
    'Climate Science & Modeling': 'Ciencia del Clima y Modelado',
    'Sustainability & Renewable Resources': 'Sostenibilidad y Recursos Renovables',
    'Environmental Toxicology & Pollution Control': 'Toxicología Ambiental y Control de Contaminación',
    'Geology & Mineral Sciences': 'Geología y Ciencias Minerales',
    'Hydrology & Oceanography': 'Hidrología y Oceanografía',
    'Biodiversity & Conservation Biology': 'Biodiversidad y Biología de la Conservación',
    'Mathematics & Computer Science': 'Matemáticas y Ciencias de la Computación',
    'Applied & Computational Mathematics': 'Matemáticas Aplicadas y Computacionales',
    'Topology, Geometry & Algebra': 'Topología, Geometría y Álgebra',
    'Complex Systems & Chaos Theory': 'Sistemas Complejos y Teoría del Caos',
    'Algorithms & Data Structures': 'Algoritmos y Estructuras de Datos',
    'Cryptography & Security': 'Criptografía y Seguridad',
    'Human–Computer Interaction': 'Interacción Humano-Computadora',
    'High-Performance Computing': 'Computación de Alto Rendimiento',
    'Interdisciplinary / Emerging Fields': 'Campos Interdisciplinarios / Emergentes',
    'Cognitive Robotics & Human Augmentation': 'Robótica Cognitiva y Aumento Humano',
    'Neuroengineering & Brain–Machine Interfaces': 'Neuroingeniería e Interfaces Cerebro-Máquina',
    'Quantum Computing & Post-Quantum Cryptography': 'Computación Cuántica y Criptografía Post-Cuántica',
    'Astrobiology & Origins of Life': 'Astrobiología y Orígenes de la Vida',
    'Computational Social Science': 'Ciencia Social Computacional',
    'Digital Health & Telemedicine': 'Salud Digital y Telemedicina',
    'Ethics, Policy & Science Communication': 'Ética, Política y Comunicación Científica'
  },
  fr: {
    categories: 'Catégories',
    translate: 'Traduire',
    translating: 'Traduction...',
    readFullArticle: 'Lire l\'article complet',
    abstract: 'Résumé :',
    goals: 'Objectifs :',
    results: 'Résultats et conclusions :',
    source: 'Source :',
    loadingArticles: 'Chargement des articles...',
    noArticlesFound: 'Aucun article trouvé pour la catégorie sélectionnée.',
    tryAgain: 'Réessayer',
    terms: 'Conditions',
    privacyPolicy: 'Politique de confidentialité',
    about: 'À propos',
    mission: 'Notre mission est de démocratiser les connaissances scientifiques et de tenir le monde informé des dernières découvertes. Nous agrégeons et présentons des articles scientifiques de sources en libre accès pour promouvoir la culture scientifique et l\'accessibilité.',
    copyright: '© 2025 Résumé Scientifique Quotidien. Tous droits réservés.',
    home: 'Accueil',
    siteTitle: 'Résumé Scientifique Quotidien',
    siteSubtitle: 'Dernières découvertes scientifiques des dernières 48 heures',
    all: 'Tous',
    // Category translations
    'Life Sciences & Biomedicine': 'Sciences de la Vie et Biomédecine',
    'Genomics & Proteomics': 'Génomique et Protéomique',
    'Systems Biology & Bioinformatics': 'Biologie des Systèmes et Bioinformatique',
    'Medicine & Nursing': 'Médecine et Soins Infirmiers',
    'Neuroscience & Cognitive Science': 'Neurosciences et Sciences Cognitives',
    'Molecular & Cellular Biology': 'Biologie Moléculaire et Cellulaire',
    'Immunology & Infectious Diseases': 'Immunologie et Maladies Infectieuses',
    'Cancer Biology & Oncology': 'Biologie du Cancer et Oncologie',
    'Pharmacology & Drug Development': 'Pharmacologie et Développement de Médicaments',
    'Synthetic Biology & Biotechnology': 'Biologie Synthétique et Biotechnologie',
    'Physical Sciences': 'Sciences Physiques',
    'Condensed Matter & Materials Science': 'Matière Condensée et Science des Matériaux',
    'Quantum Physics & Quantum Information': 'Physique Quantique et Information Quantique',
    'Astrophysics & Cosmology': 'Astrophysique et Cosmologie',
    'Nuclear & Particle Physics': 'Physique Nucléaire et des Particules',
    'Plasma Physics & Fusion Energy': 'Physique des Plasmas et Énergie de Fusion',
    'Geophysics & Planetary Science': 'Géophysique et Sciences Planétaires',
    'Chemistry & Chemical Engineering': 'Chimie et Génie Chimique',
    'Theoretical & Computational Chemistry': 'Chimie Théorique et Computationnelle',
    'Organic & Inorganic Synthesis': 'Synthèse Organique et Inorganique',
    'Catalysis & Reaction Engineering': 'Catalyse et Génie des Réactions',
    'Polymer & Supramolecular Chemistry': 'Chimie des Polymères et Supramoléculaire',
    'Green Chemistry & Sustainable Processes': 'Chimie Verte et Procédés Durables',
    'Nanochemistry & Surface Science': 'Nanochimie et Science des Surfaces',
    'Engineering & Applied Sciences': 'Ingénierie et Sciences Appliquées',
    'Artificial Intelligence & Machine Learning': 'Intelligence Artificielle et Apprentissage Automatique',
    'Robotics & Autonomous Systems': 'Robotique et Systèmes Autonomes',
    'Aerospace Engineering': 'Ingénierie Aérospatiale',
    'Biomedical Engineering': 'Ingénierie Biomédicale',
    'Energy Systems & Clean Tech': 'Systèmes Énergétiques et Technologies Propres',
    'Civil & Structural Engineering': 'Génie Civil et Structural',
    'Computational Fluid Dynamics & Mechanics': 'Dynamique des Fluides Computationnelle et Mécanique',
    'Environmental & Earth Sciences': 'Sciences de l\'Environnement et de la Terre',
    'Climate Science & Modeling': 'Science du Climat et Modélisation',
    'Sustainability & Renewable Resources': 'Durabilité et Ressources Renouvelables',
    'Environmental Toxicology & Pollution Control': 'Toxicologie Environnementale et Contrôle de la Pollution',
    'Geology & Mineral Sciences': 'Géologie et Sciences Minérales',
    'Hydrology & Oceanography': 'Hydrologie et Océanographie',
    'Biodiversity & Conservation Biology': 'Biodiversité et Biologie de la Conservation',
    'Mathematics & Computer Science': 'Mathématiques et Informatique',
    'Applied & Computational Mathematics': 'Mathématiques Appliquées et Computationnelles',
    'Topology, Geometry & Algebra': 'Topologie, Géométrie et Algèbre',
    'Complex Systems & Chaos Theory': 'Systèmes Complexes et Théorie du Chaos',
    'Algorithms & Data Structures': 'Algorithmes et Structures de Données',
    'Cryptography & Security': 'Cryptographie et Sécurité',
    'Human–Computer Interaction': 'Interaction Humain-Ordinateur',
    'High-Performance Computing': 'Calcul Haute Performance',
    'Interdisciplinary / Emerging Fields': 'Domaines Interdisciplinaires / Émergents',
    'Cognitive Robotics & Human Augmentation': 'Robotique Cognitive et Augmentation Humaine',
    'Neuroengineering & Brain–Machine Interfaces': 'Neuro-ingénierie et Interfaces Cerveau-Machine',
    'Quantum Computing & Post-Quantum Cryptography': 'Informatique Quantique et Cryptographie Post-Quantique',
    'Astrobiology & Origins of Life': 'Astrobiologie et Origines de la Vie',
    'Computational Social Science': 'Science Sociale Computationnelle',
    'Digital Health & Telemedicine': 'Santé Numérique et Télémédecine',
    'Ethics, Policy & Science Communication': 'Éthique, Politique et Communication Scientifique'
  },
  pt: {
    categories: 'Categorias',
    translate: 'Traduzir',
    translating: 'Traduzindo...',
    readFullArticle: 'Ler artigo completo',
    abstract: 'Resumo:',
    goals: 'Objetivos:',
    results: 'Resultados e conclusões:',
    source: 'Fonte:',
    loadingArticles: 'Carregando artigos...',
    noArticlesFound: 'Nenhum artigo encontrado para a categoria selecionada.',
    tryAgain: 'Tentar novamente',
    terms: 'Termos',
    privacyPolicy: 'Política de privacidade',
    about: 'Sobre',
    mission: 'Nossa missão é democratizar o conhecimento científico e manter o mundo informado sobre as últimas descobertas. Agregamos e apresentamos artigos científicos de fontes de acesso aberto para promover a alfabetização científica e acessibilidade.',
    copyright: '© 2025 Resumo Científico Diário. Todos os direitos reservados.',
    home: 'Início',
    siteTitle: 'Resumo Científico Diário',
    siteSubtitle: 'Últimas descobertas científicas das últimas 48 horas',
    all: 'Todos',
    // Category translations
    'Life Sciences & Biomedicine': 'Ciências da Vida e Biomedicina',
    'Genomics & Proteomics': 'Genômica e Proteômica',
    'Systems Biology & Bioinformatics': 'Biologia de Sistemas e Bioinformática',
    'Medicine & Nursing': 'Medicina e Enfermagem',
    'Neuroscience & Cognitive Science': 'Neurociência e Ciência Cognitiva',
    'Molecular & Cellular Biology': 'Biologia Molecular e Celular',
    'Immunology & Infectious Diseases': 'Imunologia e Doenças Infecciosas',
    'Cancer Biology & Oncology': 'Biologia do Câncer e Oncologia',
    'Pharmacology & Drug Development': 'Farmacologia e Desenvolvimento de Medicamentos',
    'Synthetic Biology & Biotechnology': 'Biologia Sintética e Biotecnologia',
    'Physical Sciences': 'Ciências Físicas',
    'Condensed Matter & Materials Science': 'Matéria Condensada e Ciência dos Materiais',
    'Quantum Physics & Quantum Information': 'Física Quântica e Informação Quântica',
    'Astrophysics & Cosmology': 'Astrofísica e Cosmologia',
    'Nuclear & Particle Physics': 'Física Nuclear e de Partículas',
    'Plasma Physics & Fusion Energy': 'Física de Plasmas e Energia de Fusão',
    'Geophysics & Planetary Science': 'Geofísica e Ciência Planetária',
    'Chemistry & Chemical Engineering': 'Química e Engenharia Química',
    'Theoretical & Computational Chemistry': 'Química Teórica e Computacional',
    'Organic & Inorganic Synthesis': 'Síntese Orgânica e Inorgânica',
    'Catalysis & Reaction Engineering': 'Catálise e Engenharia de Reações',
    'Polymer & Supramolecular Chemistry': 'Química de Polímeros e Supramolecular',
    'Green Chemistry & Sustainable Processes': 'Química Verde e Processos Sustentáveis',
    'Nanochemistry & Surface Science': 'Nanoquímica e Ciência de Superfícies',
    'Engineering & Applied Sciences': 'Engenharia e Ciências Aplicadas',
    'Artificial Intelligence & Machine Learning': 'Inteligência Artificial e Aprendizado de Máquina',
    'Robotics & Autonomous Systems': 'Robótica e Sistemas Autônomos',
    'Aerospace Engineering': 'Engenharia Aeroespacial',
    'Biomedical Engineering': 'Engenharia Biomédica',
    'Energy Systems & Clean Tech': 'Sistemas Energéticos e Tecnologia Limpa',
    'Civil & Structural Engineering': 'Engenharia Civil e Estrutural',
    'Computational Fluid Dynamics & Mechanics': 'Dinâmica dos Fluidos Computacional e Mecânica',
    'Environmental & Earth Sciences': 'Ciências Ambientais e da Terra',
    'Climate Science & Modeling': 'Ciência do Clima e Modelagem',
    'Sustainability & Renewable Resources': 'Sustentabilidade e Recursos Renováveis',
    'Environmental Toxicology & Pollution Control': 'Toxicologia Ambiental e Controle de Poluição',
    'Geology & Mineral Sciences': 'Geologia e Ciências Minerais',
    'Hydrology & Oceanography': 'Hidrologia e Oceanografia',
    'Biodiversity & Conservation Biology': 'Biodiversidade e Biologia da Conservação',
    'Mathematics & Computer Science': 'Matemática e Ciência da Computação',
    'Applied & Computational Mathematics': 'Matemática Aplicada e Computacional',
    'Topology, Geometry & Algebra': 'Topologia, Geometria e Álgebra',
    'Complex Systems & Chaos Theory': 'Sistemas Complexos e Teoria do Caos',
    'Algorithms & Data Structures': 'Algoritmos e Estruturas de Dados',
    'Cryptography & Security': 'Criptografia e Segurança',
    'Human–Computer Interaction': 'Interação Humano-Computador',
    'High-Performance Computing': 'Computação de Alto Desempenho',
    'Interdisciplinary / Emerging Fields': 'Campos Interdisciplinares / Emergentes',
    'Cognitive Robotics & Human Augmentation': 'Robótica Cognitiva e Aumento Humano',
    'Neuroengineering & Brain–Machine Interfaces': 'Neuroengenharia e Interfaces Cérebro-Máquina',
    'Quantum Computing & Post-Quantum Cryptography': 'Computação Quântica e Criptografia Pós-Quântica',
    'Astrobiology & Origins of Life': 'Astrobiologia e Origens da Vida',
    'Computational Social Science': 'Ciência Social Computacional',
    'Digital Health & Telemedicine': 'Saúde Digital e Telemedicina',
    'Ethics, Policy & Science Communication': 'Ética, Política e Comunicação Científica'
  },
  de: {
    categories: 'Kategorien',
    translate: 'Übersetzen',
    translating: 'Übersetzung...',
    readFullArticle: 'Vollständigen Artikel lesen',
    abstract: 'Zusammenfassung:',
    goals: 'Ziele:',
    results: 'Ergebnisse und Schlussfolgerungen:',
    source: 'Quelle:',
    loadingArticles: 'Artikel werden geladen...',
    noArticlesFound: 'Keine Artikel für die ausgewählte Kategorie gefunden.',
    tryAgain: 'Erneut versuchen',
    terms: 'Bedingungen',
    privacyPolicy: 'Datenschutzrichtlinie',
    about: 'Über uns',
    mission: 'Unsere Mission ist es, wissenschaftliches Wissen zu demokratisieren und die Welt über die neuesten Entdeckungen zu informieren. Wir sammeln und präsentieren wissenschaftliche Artikel aus Open-Access-Quellen, um wissenschaftliche Bildung und Zugänglichkeit zu fördern.',
    copyright: '© 2025 Täglicher Wissenschafts-Digest. Alle Rechte vorbehalten.',
    home: 'Startseite',
    siteTitle: 'Täglicher Wissenschafts-Digest',
    siteSubtitle: 'Neueste wissenschaftliche Entdeckungen der letzten 48 Stunden',
    all: 'Alle',
    // Category translations
    'Life Sciences & Biomedicine': 'Lebenswissenschaften und Biomedizin',
    'Genomics & Proteomics': 'Genomik und Proteomik',
    'Systems Biology & Bioinformatics': 'Systembiologie und Bioinformatik',
    'Medicine & Nursing': 'Medizin und Pflege',
    'Neuroscience & Cognitive Science': 'Neurowissenschaften und Kognitionswissenschaft',
    'Molecular & Cellular Biology': 'Molekular- und Zellbiologie',
    'Immunology & Infectious Diseases': 'Immunologie und Infektionskrankheiten',
    'Cancer Biology & Oncology': 'Krebsbiologie und Onkologie',
    'Pharmacology & Drug Development': 'Pharmakologie und Arzneimittelentwicklung',
    'Synthetic Biology & Biotechnology': 'Synthetische Biologie und Biotechnologie',
    'Physical Sciences': 'Physikalische Wissenschaften',
    'Condensed Matter & Materials Science': 'Kondensierte Materie und Materialwissenschaften',
    'Quantum Physics & Quantum Information': 'Quantenphysik und Quanteninformation',
    'Astrophysics & Cosmology': 'Astrophysik und Kosmologie',
    'Nuclear & Particle Physics': 'Kern- und Teilchenphysik',
    'Plasma Physics & Fusion Energy': 'Plasmaphysik und Fusionsenergie',
    'Geophysics & Planetary Science': 'Geophysik und Planetenwissenschaft',
    'Chemistry & Chemical Engineering': 'Chemie und Chemieingenieurwesen',
    'Theoretical & Computational Chemistry': 'Theoretische und Computerchemie',
    'Organic & Inorganic Synthesis': 'Organische und Anorganische Synthese',
    'Catalysis & Reaction Engineering': 'Katalyse und Reaktionsingenieurwesen',
    'Polymer & Supramolecular Chemistry': 'Polymer- und Supramolekulare Chemie',
    'Green Chemistry & Sustainable Processes': 'Grüne Chemie und Nachhaltige Prozesse',
    'Nanochemistry & Surface Science': 'Nanochemie und Oberflächenwissenschaft',
    'Engineering & Applied Sciences': 'Ingenieurwesen und Angewandte Wissenschaften',
    'Artificial Intelligence & Machine Learning': 'Künstliche Intelligenz und Maschinelles Lernen',
    'Robotics & Autonomous Systems': 'Robotik und Autonome Systeme',
    'Aerospace Engineering': 'Luft- und Raumfahrttechnik',
    'Biomedical Engineering': 'Biomedizintechnik',
    'Energy Systems & Clean Tech': 'Energiesysteme und Saubere Technologien',
    'Civil & Structural Engineering': 'Bau- und Strukturtechnik',
    'Computational Fluid Dynamics & Mechanics': 'Numerische Strömungsmechanik und Mechanik',
    'Environmental & Earth Sciences': 'Umwelt- und Geowissenschaften',
    'Climate Science & Modeling': 'Klimawissenschaft und Modellierung',
    'Sustainability & Renewable Resources': 'Nachhaltigkeit und Erneuerbare Ressourcen',
    'Environmental Toxicology & Pollution Control': 'Umwelttoxikologie und Schadstoffkontrolle',
    'Geology & Mineral Sciences': 'Geologie und Mineralwissenschaften',
    'Hydrology & Oceanography': 'Hydrologie und Ozeanographie',
    'Biodiversity & Conservation Biology': 'Biodiversität und Naturschutzbiologie',
    'Mathematics & Computer Science': 'Mathematik und Informatik',
    'Applied & Computational Mathematics': 'Angewandte und Computer-Mathematik',
    'Topology, Geometry & Algebra': 'Topologie, Geometrie und Algebra',
    'Complex Systems & Chaos Theory': 'Komplexe Systeme und Chaostheorie',
    'Algorithms & Data Structures': 'Algorithmen und Datenstrukturen',
    'Cryptography & Security': 'Kryptographie und Sicherheit',
    'Human–Computer Interaction': 'Mensch-Computer-Interaktion',
    'High-Performance Computing': 'Hochleistungsrechnen',
    'Interdisciplinary / Emerging Fields': 'Interdisziplinäre / Aufkommende Bereiche',
    'Cognitive Robotics & Human Augmentation': 'Kognitive Robotik und Menschliche Erweiterung',
    'Neuroengineering & Brain–Machine Interfaces': 'Neuroingenieurwesen und Gehirn-Maschine-Schnittstellen',
    'Quantum Computing & Post-Quantum Cryptography': 'Quantencomputing und Post-Quanten-Kryptographie',
    'Astrobiology & Origins of Life': 'Astrobiologie und Ursprünge des Lebens',
    'Computational Social Science': 'Computationale Sozialwissenschaft',
    'Digital Health & Telemedicine': 'Digitale Gesundheit und Telemedizin',
    'Ethics, Policy & Science Communication': 'Ethik, Politik und Wissenschaftskommunikation'
  },
  he: {
    categories: 'קטגוריות',
    translate: 'תרגום',
    translating: 'מתרגם...',
    readFullArticle: 'קרא מאמר מלא',
    abstract: 'תקציר:',
    goals: 'מטרות:',
    results: 'תוצאות ומסקנות:',
    source: 'מקור:',
    loadingArticles: 'טוען מאמרים...',
    noArticlesFound: 'לא נמצאו מאמרים לקטגוריה שנבחרה.',
    tryAgain: 'נסה שוב',
    terms: 'תנאים',
    privacyPolicy: 'מדיניות פרטיות',
    about: 'אודות',
    mission: 'המשימה שלנו היא לדמוקרטיזציה של ידע מדעי ולעדכן את העולם על התגליות האחרונות. אנו אוספים ומציגים מאמרים מדעיים ממקורות גישה פתוחה כדי לקדם אוריינות מדעית ונגישות.',
    copyright: '© 2025 סיכום מדעי יומי. כל הזכויות שמורות.',
    home: 'בית',
    siteTitle: 'סיכום מדעי יומי',
    siteSubtitle: 'התגליות המדעיות האחרונות מ-48 השעות האחרונות',
    all: 'הכל',
    // Category translations
    'Life Sciences & Biomedicine': 'מדעי החיים וביורפואה',
    'Genomics & Proteomics': 'גנומיקה ופרוטאומיקה',
    'Systems Biology & Bioinformatics': 'ביולוגיה מערכתית וביואינפורמטיקה',
    'Medicine & Nursing': 'רפואה וסיעוד',
    'Neuroscience & Cognitive Science': 'מדעי המוח ומדעי הקוגניציה',
    'Molecular & Cellular Biology': 'ביולוגיה מולקולרית ותאית',
    'Immunology & Infectious Diseases': 'אימונולוגיה ומחלות זיהומיות',
    'Cancer Biology & Oncology': 'ביולוגיה של סרטן ואונקולוגיה',
    'Pharmacology & Drug Development': 'פרמקולוגיה ופיתוח תרופות',
    'Synthetic Biology & Biotechnology': 'ביולוגיה סינתטית וביוטכנולוגיה',
    'Physical Sciences': 'מדעי הפיזיקה',
    'Condensed Matter & Materials Science': 'חומר מעובה ומדעי החומרים',
    'Quantum Physics & Quantum Information': 'פיזיקה קוונטית ומידע קוונטי',
    'Astrophysics & Cosmology': 'אסטרופיזיקה וקוסמולוגיה',
    'Nuclear & Particle Physics': 'פיזיקה גרעינית וחלקיקים',
    'Plasma Physics & Fusion Energy': 'פיזיקת פלזמה ואנרגיית היתוך',
    'Geophysics & Planetary Science': 'גיאופיזיקה ומדעי כוכבי לכת',
    'Chemistry & Chemical Engineering': 'כימיה והנדסה כימית',
    'Theoretical & Computational Chemistry': 'כימיה תיאורטית וחישובית',
    'Organic & Inorganic Synthesis': 'סינתזה אורגנית ואי-אורגנית',
    'Catalysis & Reaction Engineering': 'זרז והנדסת תגובות',
    'Polymer & Supramolecular Chemistry': 'כימיה של פולימרים וסופרמולקולרית',
    'Green Chemistry & Sustainable Processes': 'כימיה ירוקה ותהליכים ברי קיימא',
    'Nanochemistry & Surface Science': 'ננו-כימיה ומדעי פני השטח',
    'Engineering & Applied Sciences': 'הנדסה ומדעים יישומיים',
    'Artificial Intelligence & Machine Learning': 'בינה מלאכותית ולמידת מכונה',
    'Robotics & Autonomous Systems': 'רובוטיקה ומערכות אוטונומיות',
    'Aerospace Engineering': 'הנדסת אווירונאוטיקה וחלל',
    'Biomedical Engineering': 'הנדסה ביו-רפואית',
    'Energy Systems & Clean Tech': 'מערכות אנרגיה וטכנולוגיה נקייה',
    'Civil & Structural Engineering': 'הנדסה אזרחית ומבנית',
    'Computational Fluid Dynamics & Mechanics': 'דינמיקת זורמים חישובית ומכניקה',
    'Environmental & Earth Sciences': 'מדעי הסביבה והארץ',
    'Climate Science & Modeling': 'מדעי האקלים ומודלים',
    'Sustainability & Renewable Resources': 'קיימות ומשאבים מתחדשים',
    'Environmental Toxicology & Pollution Control': 'טוקסיקולוגיה סביבתית ובקרת זיהום',
    'Geology & Mineral Sciences': 'גיאולוגיה ומדעי המינרלים',
    'Hydrology & Oceanography': 'הידרולוגיה ואוקיינוגרפיה',
    'Biodiversity & Conservation Biology': 'מגוון ביולוגי וביולוגיה של שימור',
    'Mathematics & Computer Science': 'מתמטיקה ומדעי המחשב',
    'Applied & Computational Mathematics': 'מתמטיקה יישומית וחישובית',
    'Topology, Geometry & Algebra': 'טופולוגיה, גיאומטריה ואלגברה',
    'Complex Systems & Chaos Theory': 'מערכות מורכבות ותיאוריית הכאוס',
    'Algorithms & Data Structures': 'אלגוריתמים ומבני נתונים',
    'Cryptography & Security': 'קריפטוגרפיה ואבטחה',
    'Human–Computer Interaction': 'אינטראקציה אדם-מחשב',
    'High-Performance Computing': 'מחשוב ביצועים גבוהים',
    'Interdisciplinary / Emerging Fields': 'תחומים רב-תחומיים / מתפתחים',
    'Cognitive Robotics & Human Augmentation': 'רובוטיקה קוגניטיבית והגברת האדם',
    'Neuroengineering & Brain–Machine Interfaces': 'הנדסה נוירולוגית וממשקי מוח-מכונה',
    'Quantum Computing & Post-Quantum Cryptography': 'מחשוב קוונטי וקריפטוגרפיה פוסט-קוונטית',
    'Astrobiology & Origins of Life': 'אסטרוביולוגיה ומקורות החיים',
    'Computational Social Science': 'מדעי החברה חישוביים',
    'Digital Health & Telemedicine': 'בריאות דיגיטלית וטלרפואה',
    'Ethics, Policy & Science Communication': 'אתיקה, מדיניות ותקשורת מדעית'
  },
  ru: {
    categories: 'Категории',
    translate: 'Перевести',
    translating: 'Переводим...',
    readFullArticle: 'Читать полную статью',
    abstract: 'Аннотация:',
    goals: 'Цели:',
    results: 'Результаты и выводы:',
    source: 'Источник:',
    loadingArticles: 'Загружаем статьи...',
    noArticlesFound: 'Статьи для выбранной категории не найдены.',
    tryAgain: 'Попробовать снова',
    terms: 'Условия',
    privacyPolicy: 'Политика конфиденциальности',
    about: 'О нас',
    mission: 'Наша миссия - демократизировать научные знания и информировать мир о последних открытиях. Мы собираем и представляем научные статьи из открытых источников для продвижения научной грамотности и доступности.',
    copyright: '© 2025 Daily Science Digest. All rights reserved.',
    home: 'Главная',
    siteTitle: 'Ежедневный научный дайджест',
    siteSubtitle: 'Последние научные открытия за последние 48 часов',
    all: 'Все',
    // Category translations
    'Life Sciences & Biomedicine': 'Науки о жизни и биомедицина',
    'Genomics & Proteomics': 'Геномика и протеомика',
    'Systems Biology & Bioinformatics': 'Системная биология и биоинформатика',
    'Medicine & Nursing': 'Медицина и сестринское дело',
    'Neuroscience & Cognitive Science': 'Нейронауки и когнитивная наука',
    'Molecular & Cellular Biology': 'Молекулярная и клеточная биология',
    'Immunology & Infectious Diseases': 'Иммунология и инфекционные заболевания',
    'Cancer Biology & Oncology': 'Биология рака и онкология',
    'Pharmacology & Drug Development': 'Фармакология и разработка лекарств',
    'Synthetic Biology & Biotechnology': 'Синтетическая биология и биотехнология',
    'Physical Sciences': 'Физические науки',
    'Condensed Matter & Materials Science': 'Физика конденсированного состояния и материаловедение',
    'Quantum Physics & Quantum Information': 'Квантовая физика и квантовая информация',
    'Astrophysics & Cosmology': 'Астрофизика и космология',
    'Nuclear & Particle Physics': 'Ядерная и физика частиц',
    'Plasma Physics & Fusion Energy': 'Физика плазмы и термоядерная энергия',
    'Geophysics & Planetary Science': 'Геофизика и планетология',
    'Chemistry & Chemical Engineering': 'Химия и химическая инженерия',
    'Theoretical & Computational Chemistry': 'Теоретическая и вычислительная химия',
    'Organic & Inorganic Synthesis': 'Органический и неорганический синтез',
    'Catalysis & Reaction Engineering': 'Катализ и инженерия реакций',
    'Polymer & Supramolecular Chemistry': 'Химия полимеров и супрамолекулярная химия',
    'Green Chemistry & Sustainable Processes': 'Зеленая химия и устойчивые процессы',
    'Nanochemistry & Surface Science': 'Нанохимия и наука о поверхностях',
    'Engineering & Applied Sciences': 'Инженерия и прикладные науки',
    'Artificial Intelligence & Machine Learning': 'Искусственный интеллект и машинное обучение',
    'Robotics & Autonomous Systems': 'Робототехника и автономные системы',
    'Aerospace Engineering': 'Авиакосмическая инженерия',
    'Biomedical Engineering': 'Биомедицинская инженерия',
    'Energy Systems & Clean Tech': 'Энергетические системы и чистые технологии',
    'Civil & Structural Engineering': 'Гражданское и структурное строительство',
    'Computational Fluid Dynamics & Mechanics': 'Вычислительная гидродинамика и механика',
    'Environmental & Earth Sciences': 'Науки об окружающей среде и Земле',
    'Climate Science & Modeling': 'Климатология и моделирование',
    'Sustainability & Renewable Resources': 'Устойчивость и возобновляемые ресурсы',
    'Environmental Toxicology & Pollution Control': 'Экологическая токсикология и контроль загрязнения',
    'Geology & Mineral Sciences': 'Геология и минералогия',
    'Hydrology & Oceanography': 'Гидрология и океанография',
    'Biodiversity & Conservation Biology': 'Биоразнообразие и биология сохранения',
    'Mathematics & Computer Science': 'Математика и информатика',
    'Applied & Computational Mathematics': 'Прикладная и вычислительная математика',
    'Topology, Geometry & Algebra': 'Топология, геометрия и алгебра',
    'Complex Systems & Chaos Theory': 'Сложные системы и теория хаоса',
    'Algorithms & Data Structures': 'Алгоритмы и структуры данных',
    'Cryptography & Security': 'Криптография и безопасность',
    'Human–Computer Interaction': 'Человеко-компьютерное взаимодействие',
    'High-Performance Computing': 'Высокопроизводительные вычисления',
    'Interdisciplinary / Emerging Fields': 'Междисциплинарные / развивающиеся области',
    'Cognitive Robotics & Human Augmentation': 'Когнитивная робототехника и человеческое усиление',
    'Neuroengineering & Brain–Machine Interfaces': 'Нейроинженерия и интерфейсы мозг-машина',
    'Quantum Computing & Post-Quantum Cryptography': 'Квантовые вычисления и пост-квантовая криптография',
    'Astrobiology & Origins of Life': 'Астробиология и происхождение жизни',
    'Computational Social Science': 'Вычислительная социальная наука',
    'Digital Health & Telemedicine': 'Цифровое здравоохранение и телемедицина',
    'Ethics, Policy & Science Communication': 'Этика, политика и научная коммуникация'
  },
  ja: {
    categories: 'カテゴリ',
    translate: '翻訳',
    translating: '翻訳中...',
    readFullArticle: '全文を読む',
    abstract: '要約：',
    goals: '目標：',
    results: '結果と結論：',
    source: '出典：',
    loadingArticles: '記事を読み込み中...',
    noArticlesFound: '選択されたカテゴリの記事が見つかりません。',
    tryAgain: '再試行',
    terms: '利用規約',
    privacyPolicy: 'プライバシーポリシー',
    about: 'について',
    mission: '私たちの使命は、科学知識を民主化し、世界に最新の発見について知らせることです。科学リテラシーとアクセシビリティを促進するために、オープンアクセスソースから科学記事を集約し、提示します。',
    copyright: '© 2025 デイリーサイエンスダイジェスト。全著作権所有。',
    home: 'ホーム',
    siteTitle: 'デイリーサイエンスダイジェスト',
    siteSubtitle: '過去48時間の最新科学発見',
    all: 'すべて',
    // Category translations
    'Life Sciences & Biomedicine': '生命科学とバイオメディシン',
    'Genomics & Proteomics': 'ゲノミクスとプロテオミクス',
    'Systems Biology & Bioinformatics': 'システム生物学とバイオインフォマティクス',
    'Medicine & Nursing': '医学と看護学',
    'Neuroscience & Cognitive Science': '神経科学と認知科学',
    'Molecular & Cellular Biology': '分子生物学と細胞生物学',
    'Immunology & Infectious Diseases': '免疫学と感染症',
    'Cancer Biology & Oncology': 'がん生物学と腫瘍学',
    'Pharmacology & Drug Development': '薬理学と薬物開発',
    'Synthetic Biology & Biotechnology': '合成生物学とバイオテクノロジー',
    'Physical Sciences': '物理科学',
    'Condensed Matter & Materials Science': '凝縮系物理学と材料科学',
    'Quantum Physics & Quantum Information': '量子物理学と量子情報',
    'Astrophysics & Cosmology': '天体物理学と宇宙論',
    'Nuclear & Particle Physics': '原子核物理学と素粒子物理学',
    'Plasma Physics & Fusion Energy': 'プラズマ物理学と核融合エネルギー',
    'Geophysics & Planetary Science': '地球物理学と惑星科学',
    'Chemistry & Chemical Engineering': '化学と化学工学',
    'Theoretical & Computational Chemistry': '理論化学と計算化学',
    'Organic & Inorganic Synthesis': '有機合成と無機合成',
    'Catalysis & Reaction Engineering': '触媒と反応工学',
    'Polymer & Supramolecular Chemistry': '高分子化学と超分子化学',
    'Green Chemistry & Sustainable Processes': 'グリーンケミストリーと持続可能なプロセス',
    'Nanochemistry & Surface Science': 'ナノ化学と表面科学',
    'Engineering & Applied Sciences': '工学と応用科学',
    'Artificial Intelligence & Machine Learning': '人工知能と機械学習',
    'Robotics & Autonomous Systems': 'ロボティクスと自律システム',
    'Aerospace Engineering': '航空宇宙工学',
    'Biomedical Engineering': '生体医工学',
    'Energy Systems & Clean Tech': 'エネルギーシステムとクリーンテック',
    'Civil & Structural Engineering': '土木工学と構造工学',
    'Computational Fluid Dynamics & Mechanics': '計算流体力学と力学',
    'Environmental & Earth Sciences': '環境科学と地球科学',
    'Climate Science & Modeling': '気候科学とモデリング',
    'Sustainability & Renewable Resources': '持続可能性と再生可能資源',
    'Environmental Toxicology & Pollution Control': '環境毒性学と汚染制御',
    'Geology & Mineral Sciences': '地質学と鉱物科学',
    'Hydrology & Oceanography': '水文学と海洋学',
    'Biodiversity & Conservation Biology': '生物多様性と保全生物学',
    'Mathematics & Computer Science': '数学とコンピュータサイエンス',
    'Applied & Computational Mathematics': '応用数学と計算数学',
    'Topology, Geometry & Algebra': '位相幾何学、幾何学と代数学',
    'Complex Systems & Chaos Theory': '複雑系とカオス理論',
    'Algorithms & Data Structures': 'アルゴリズムとデータ構造',
    'Cryptography & Security': '暗号学とセキュリティ',
    'Human–Computer Interaction': 'ヒューマンコンピュータインタラクション',
    'High-Performance Computing': '高性能計算',
    'Interdisciplinary / Emerging Fields': '学際的/新興分野',
    'Cognitive Robotics & Human Augmentation': '認知ロボティクスとヒューマンオーグメンテーション',
    'Neuroengineering & Brain–Machine Interfaces': '神経工学とブレイン・マシン・インターフェース',
    'Quantum Computing & Post-Quantum Cryptography': '量子コンピューティングとポスト量子暗号',
    'Astrobiology & Origins of Life': '宇宙生物学と生命の起源',
    'Computational Social Science': '計算社会科学',
    'Digital Health & Telemedicine': 'デジタルヘルスとテレメディシン',
    'Ethics, Policy & Science Communication': '倫理、政策と科学コミュニケーション'
  },
  ko: {
    categories: '카테고리',
    translate: '번역',
    translating: '번역 중...',
    readFullArticle: '전체 기사 읽기',
    abstract: '요약:',
    goals: '목표:',
    results: '결과 및 결론:',
    source: '출처:',
    loadingArticles: '기사를 로드하는 중...',
    noArticlesFound: '선택한 카테고리에 대한 기사를 찾을 수 없습니다.',
    tryAgain: '다시 시도',
    terms: '이용약관',
    privacyPolicy: '개인정보 보호정책',
    about: '소개',
    mission: '우리의 사명은 과학 지식을 민주화하고 세계에 최신 발견에 대해 알리는 것입니다. 과학 문해력과 접근성을 촉진하기 위해 오픈 액세스 소스에서 과학 기사를 집계하고 제시합니다.',
    copyright: '© 2025 데일리 사이언스 다이제스트. 모든 권리 보유.',
    home: '홈',
    siteTitle: '데일리 사이언스 다이제스트',
    siteSubtitle: '지난 48시간의 최신 과학 발견',
    all: '모두',
    // Category translations
    'Life Sciences & Biomedicine': '생명과학 및 생체의학',
    'Genomics & Proteomics': '유전체학 및 단백질체학',
    'Systems Biology & Bioinformatics': '시스템 생물학 및 생물정보학',
    'Medicine & Nursing': '의학 및 간호학',
    'Neuroscience & Cognitive Science': '신경과학 및 인지과학',
    'Molecular & Cellular Biology': '분자생물학 및 세포생물학',
    'Immunology & Infectious Diseases': '면역학 및 감염병',
    'Cancer Biology & Oncology': '암생물학 및 종양학',
    'Pharmacology & Drug Development': '약리학 및 약물개발',
    'Synthetic Biology & Biotechnology': '합성생물학 및 생명공학',
    'Physical Sciences': '물리과학',
    'Condensed Matter & Materials Science': '응집물질 및 재료과학',
    'Quantum Physics & Quantum Information': '양자물리학 및 양자정보',
    'Astrophysics & Cosmology': '천체물리학 및 우주론',
    'Nuclear & Particle Physics': '핵물리학 및 입자물리학',
    'Plasma Physics & Fusion Energy': '플라즈마 물리학 및 핵융합 에너지',
    'Geophysics & Planetary Science': '지구물리학 및 행성과학',
    'Chemistry & Chemical Engineering': '화학 및 화학공학',
    'Theoretical & Computational Chemistry': '이론화학 및 계산화학',
    'Organic & Inorganic Synthesis': '유기 및 무기 합성',
    'Catalysis & Reaction Engineering': '촉매 및 반응공학',
    'Polymer & Supramolecular Chemistry': '고분자 및 초분자화학',
    'Green Chemistry & Sustainable Processes': '친환경화학 및 지속가능한 공정',
    'Nanochemistry & Surface Science': '나노화학 및 표면과학',
    'Engineering & Applied Sciences': '공학 및 응용과학',
    'Artificial Intelligence & Machine Learning': '인공지능 및 기계학습',
    'Robotics & Autonomous Systems': '로봇공학 및 자율시스템',
    'Aerospace Engineering': '항공우주공학',
    'Biomedical Engineering': '생체의공학',
    'Energy Systems & Clean Tech': '에너지시스템 및 클린테크',
    'Civil & Structural Engineering': '토목 및 구조공학',
    'Computational Fluid Dynamics & Mechanics': '전산유체역학 및 역학',
    'Environmental & Earth Sciences': '환경 및 지구과학',
    'Climate Science & Modeling': '기후과학 및 모델링',
    'Sustainability & Renewable Resources': '지속가능성 및 재생에너지',
    'Environmental Toxicology & Pollution Control': '환경독성학 및 오염통제',
    'Geology & Mineral Sciences': '지질학 및 광물과학',
    'Hydrology & Oceanography': '수문학 및 해양학',
    'Biodiversity & Conservation Biology': '생물다양성 및 보전생물학',
    'Mathematics & Computer Science': '수학 및 컴퓨터과학',
    'Applied & Computational Mathematics': '응용수학 및 계산수학',
    'Topology, Geometry & Algebra': '위상수학, 기하학 및 대수학',
    'Complex Systems & Chaos Theory': '복잡계 및 카오스이론',
    'Algorithms & Data Structures': '알고리즘 및 자료구조',
    'Cryptography & Security': '암호학 및 보안',
    'Human–Computer Interaction': '인간-컴퓨터 상호작용',
    'High-Performance Computing': '고성능컴퓨팅',
    'Interdisciplinary / Emerging Fields': '학제간/신흥분야',
    'Cognitive Robotics & Human Augmentation': '인지로봇공학 및 인간증강',
    'Neuroengineering & Brain–Machine Interfaces': '신경공학 및 뇌-기계 인터페이스',
    'Quantum Computing & Post-Quantum Cryptography': '양자컴퓨팅 및 후양자암호학',
    'Astrobiology & Origins of Life': '우주생물학 및 생명의 기원',
    'Computational Social Science': '계산사회과학',
    'Digital Health & Telemedicine': '디지털헬스 및 원격의료',
    'Ethics, Policy & Science Communication': '윤리, 정책 및 과학커뮤니케이션'
  },
  it: {
    categories: 'Categorie',
    translate: 'Traduci',
    translating: 'Traduzione...',
    readFullArticle: 'Leggi articolo completo',
    abstract: 'Riassunto:',
    goals: 'Obiettivi:',
    results: 'Risultati e conclusioni:',
    source: 'Fonte:',
    loadingArticles: 'Caricamento articoli...',
    noArticlesFound: 'Nessun articolo trovato per la categoria selezionata.',
    tryAgain: 'Riprova',
    terms: 'Termini',
    privacyPolicy: 'Informativa sulla privacy',
    about: 'Chi siamo',
    mission: 'La nostra missione è democratizzare la conoscenza scientifica e tenere il mondo informato sulle ultime scoperte. Aggreghiamo e presentiamo articoli scientifici da fonti ad accesso aperto per promuovere l\'alfabetizzazione scientifica e l\'accessibilità.',
    copyright: '© 2025 Digest Scientifico Giornaliero. Tutti i diritti riservati.',
    home: 'Home',
    siteTitle: 'Digest Scientifico Giornaliero',
    siteSubtitle: 'Ultime scoperte scientifiche delle ultime 48 ore',
    all: 'Tutti',
    // Category translations
    'Life Sciences & Biomedicine': 'Scienze della Vita e Biomedicina',
    'Genomics & Proteomics': 'Genomica e Proteomica',
    'Systems Biology & Bioinformatics': 'Biologia dei Sistemi e Bioinformatica',
    'Medicine & Nursing': 'Medicina e Infermieristica',
    'Neuroscience & Cognitive Science': 'Neuroscienze e Scienze Cognitive',
    'Molecular & Cellular Biology': 'Biologia Molecolare e Cellulare',
    'Immunology & Infectious Diseases': 'Immunologia e Malattie Infettive',
    'Cancer Biology & Oncology': 'Biologia del Cancro e Oncologia',
    'Pharmacology & Drug Development': 'Farmacologia e Sviluppo di Farmaci',
    'Synthetic Biology & Biotechnology': 'Biologia Sintetica e Biotecnologia',
    'Physical Sciences': 'Scienze Fisiche',
    'Condensed Matter & Materials Science': 'Materia Condensata e Scienza dei Materiali',
    'Quantum Physics & Quantum Information': 'Fisica Quantistica e Informazione Quantistica',
    'Astrophysics & Cosmology': 'Astrofisica e Cosmologia',
    'Nuclear & Particle Physics': 'Fisica Nucleare e delle Particelle',
    'Plasma Physics & Fusion Energy': 'Fisica del Plasma ed Energia di Fusione',
    'Geophysics & Planetary Science': 'Geofisica e Scienze Planetarie',
    'Chemistry & Chemical Engineering': 'Chimica e Ingegneria Chimica',
    'Theoretical & Computational Chemistry': 'Chimica Teorica e Computazionale',
    'Organic & Inorganic Synthesis': 'Sintesi Organica e Inorganica',
    'Catalysis & Reaction Engineering': 'Catalisi e Ingegneria delle Reazioni',
    'Polymer & Supramolecular Chemistry': 'Chimica dei Polimeri e Supramolecolare',
    'Green Chemistry & Sustainable Processes': 'Chimica Verde e Processi Sostenibili',
    'Nanochemistry & Surface Science': 'Nanochimica e Scienza delle Superfici',
    'Engineering & Applied Sciences': 'Ingegneria e Scienze Applicate',
    'Artificial Intelligence & Machine Learning': 'Intelligenza Artificiale e Apprendimento Automatico',
    'Robotics & Autonomous Systems': 'Robotica e Sistemi Autonomi',
    'Aerospace Engineering': 'Ingegneria Aerospaziale',
    'Biomedical Engineering': 'Ingegneria Biomedica',
    'Energy Systems & Clean Tech': 'Sistemi Energetici e Tecnologie Pulite',
    'Civil & Structural Engineering': 'Ingegneria Civile e Strutturale',
    'Computational Fluid Dynamics & Mechanics': 'Dinamica dei Fluidi Computazionale e Meccanica',
    'Environmental & Earth Sciences': 'Scienze Ambientali e della Terra',
    'Climate Science & Modeling': 'Scienza del Clima e Modellazione',
    'Sustainability & Renewable Resources': 'Sostenibilità e Risorse Rinnovabili',
    'Environmental Toxicology & Pollution Control': 'Tossicologia Ambientale e Controllo dell\'Inquinamento',
    'Geology & Mineral Sciences': 'Geologia e Scienze Minerali',
    'Hydrology & Oceanography': 'Idrologia e Oceanografia',
    'Biodiversity & Conservation Biology': 'Biodiversità e Biologia della Conservazione',
    'Mathematics & Computer Science': 'Matematica e Informatica',
    'Applied & Computational Mathematics': 'Matematica Applicata e Computazionale',
    'Topology, Geometry & Algebra': 'Topologia, Geometria e Algebra',
    'Complex Systems & Chaos Theory': 'Sistemi Complessi e Teoria del Caos',
    'Algorithms & Data Structures': 'Algoritmi e Strutture Dati',
    'Cryptography & Security': 'Crittografia e Sicurezza',
    'Human–Computer Interaction': 'Interazione Uomo-Computer',
    'High-Performance Computing': 'Calcolo ad Alte Prestazioni',
    'Interdisciplinary / Emerging Fields': 'Campi Interdisciplinari / Emergenti',
    'Cognitive Robotics & Human Augmentation': 'Robotica Cognitiva e Potenziamento Umano',
    'Neuroengineering & Brain–Machine Interfaces': 'Neuroingegneria e Interfacce Cervello-Macchina',
    'Quantum Computing & Post-Quantum Cryptography': 'Calcolo Quantistico e Crittografia Post-Quantistica',
    'Astrobiology & Origins of Life': 'Astrobiologia e Origini della Vita',
    'Computational Social Science': 'Scienza Sociale Computazionale',
    'Digital Health & Telemedicine': 'Salute Digitale e Telemedicina',
    'Ethics, Policy & Science Communication': 'Etica, Politica e Comunicazione Scientifica'
  },
  tr: {
    categories: 'Kategoriler',
    translate: 'Çevir',
    translating: 'Çeviriliyor...',
    readFullArticle: 'Tam makaleyi oku',
    abstract: 'Özet:',
    goals: 'Hedefler:',
    results: 'Sonuçlar ve çıkarımlar:',
    source: 'Kaynak:',
    loadingArticles: 'Makaleler yükleniyor...',
    noArticlesFound: 'Seçilen kategori için makale bulunamadı.',
    tryAgain: 'Tekrar dene',
    terms: 'Şartlar',
    privacyPolicy: 'Gizlilik politikası',
    about: 'Hakkında',
    mission: 'Misyonumuz bilimsel bilgiyi demokratikleştirmek ve dünyayı son keşifler hakkında bilgilendirmektir. Bilim okuryazarlığını ve erişilebilirliği teşvik etmek için açık erişim kaynaklarından bilimsel makaleleri topluyor ve sunuyoruz.',
    copyright: '© 2025 Günlük Bilim Özeti. Tüm hakları saklıdır.',
    home: 'Ana sayfa',
    siteTitle: 'Günlük Bilim Özeti',
    siteSubtitle: 'Son 48 saatin en son bilimsel keşifleri',
    all: 'Tümü',
    // Category translations
    'Life Sciences & Biomedicine': 'Yaşam Bilimleri ve Biyomedikal',
    'Genomics & Proteomics': 'Genomik ve Proteomik',
    'Systems Biology & Bioinformatics': 'Sistem Biyolojisi ve Biyoinformatik',
    'Medicine & Nursing': 'Tıp ve Hemşirelik',
    'Neuroscience & Cognitive Science': 'Nörobilim ve Bilişsel Bilim',
    'Molecular & Cellular Biology': 'Moleküler ve Hücresel Biyoloji',
    'Immunology & Infectious Diseases': 'İmmünoloji ve Bulaşıcı Hastalıklar',
    'Cancer Biology & Oncology': 'Kanser Biyolojisi ve Onkoloji',
    'Pharmacology & Drug Development': 'Farmakoloji ve İlaç Geliştirme',
    'Synthetic Biology & Biotechnology': 'Sentetik Biyoloji ve Biyoteknoloji',
    'Physical Sciences': 'Fizik Bilimleri',
    'Condensed Matter & Materials Science': 'Yoğun Madde ve Malzeme Bilimi',
    'Quantum Physics & Quantum Information': 'Kuantum Fiziği ve Kuantum Bilgisi',
    'Astrophysics & Cosmology': 'Astrofizik ve Kozmoloji',
    'Nuclear & Particle Physics': 'Nükleer ve Parçacık Fiziği',
    'Plasma Physics & Fusion Energy': 'Plazma Fiziği ve Füzyon Enerjisi',
    'Geophysics & Planetary Science': 'Jeofizik ve Gezegen Bilimi',
    'Chemistry & Chemical Engineering': 'Kimya ve Kimya Mühendisliği',
    'Theoretical & Computational Chemistry': 'Teorik ve Hesaplamalı Kimya',
    'Organic & Inorganic Synthesis': 'Organik ve İnorganik Sentez',
    'Catalysis & Reaction Engineering': 'Kataliz ve Reaksiyon Mühendisliği',
    'Polymer & Supramolecular Chemistry': 'Polimer ve Supramoleküler Kimya',
    'Green Chemistry & Sustainable Processes': 'Yeşil Kimya ve Sürdürülebilir Süreçler',
    'Nanochemistry & Surface Science': 'Nano Kimya ve Yüzey Bilimi',
    'Engineering & Applied Sciences': 'Mühendislik ve Uygulamalı Bilimler',
    'Artificial Intelligence & Machine Learning': 'Yapay Zeka ve Makine Öğrenmesi',
    'Robotics & Autonomous Systems': 'Robotik ve Otonom Sistemler',
    'Aerospace Engineering': 'Havacılık ve Uzay Mühendisliği',
    'Biomedical Engineering': 'Biyomedikal Mühendislik',
    'Energy Systems & Clean Tech': 'Enerji Sistemleri ve Temiz Teknoloji',
    'Civil & Structural Engineering': 'İnşaat ve Yapı Mühendisliği',
    'Computational Fluid Dynamics & Mechanics': 'Hesaplamalı Akışkanlar Dinamiği ve Mekanik',
    'Environmental & Earth Sciences': 'Çevre ve Yer Bilimleri',
    'Climate Science & Modeling': 'İklim Bilimi ve Modelleme',
    'Sustainability & Renewable Resources': 'Sürdürülebilirlik ve Yenilenebilir Kaynaklar',
    'Environmental Toxicology & Pollution Control': 'Çevre Toksikolojisi ve Kirlilik Kontrolü',
    'Geology & Mineral Sciences': 'Jeoloji ve Mineral Bilimleri',
    'Hydrology & Oceanography': 'Hidroloji ve Oşinografi',
    'Biodiversity & Conservation Biology': 'Biyoçeşitlilik ve Koruma Biyolojisi',
    'Mathematics & Computer Science': 'Matematik ve Bilgisayar Bilimleri',
    'Applied & Computational Mathematics': 'Uygulamalı ve Hesaplamalı Matematik',
    'Topology, Geometry & Algebra': 'Topoloji, Geometri ve Cebir',
    'Complex Systems & Chaos Theory': 'Karmaşık Sistemler ve Kaos Teorisi',
    'Algorithms & Data Structures': 'Algoritmalar ve Veri Yapıları',
    'Cryptography & Security': 'Kriptografi ve Güvenlik',
    'Human–Computer Interaction': 'İnsan-Bilgisayar Etkileşimi',
    'High-Performance Computing': 'Yüksek Performanslı Hesaplama',
    'Interdisciplinary / Emerging Fields': 'Disiplinler Arası / Gelişmekte Olan Alanlar',
    'Cognitive Robotics & Human Augmentation': 'Bilişsel Robotik ve İnsan Artırımı',
    'Neuroengineering & Brain–Machine Interfaces': 'Nöromühendislik ve Beyin-Makine Arayüzleri',
    'Quantum Computing & Post-Quantum Cryptography': 'Kuantum Hesaplama ve Post-Kuantum Kriptografisi',
    'Astrobiology & Origins of Life': 'Astrobiyoloji ve Yaşamın Kökenleri',
    'Computational Social Science': 'Hesaplamalı Sosyal Bilim',
    'Digital Health & Telemedicine': 'Dijital Sağlık ve Telemedisin',
    'Ethics, Policy & Science Communication': 'Etik, Politika ve Bilim İletişimi'
  },
  ar: {
    categories: 'الفئات',
    translate: 'ترجمة',
    translating: 'جاري الترجمة...',
    readFullArticle: 'اقرأ المقال كاملاً',
    abstract: 'الملخص:',
    goals: 'الأهداف:',
    results: 'النتائج والاستنتاجات:',
    source: 'المصدر:',
    loadingArticles: 'جاري تحميل المقالات...',
    noArticlesFound: 'لم يتم العثور على مقالات للفئة المحددة.',
    tryAgain: 'حاول مرة أخرى',
    terms: 'الشروط',
    privacyPolicy: 'سياسة الخصوصية',
    about: 'حول',
    mission: 'مهمتنا هي ديمقراطية المعرفة العلمية وإبقاء العالم على اطلاع بأحدث الاكتشافات. نجمع ونقدم المقالات العلمية من مصادر الوصول المفتوح لتعزيز محو الأمية العلمية وإمكانية الوصول.',
    copyright: '© 2025 ملخص العلوم اليومي. جميع الحقوق محفوظة.',
    home: 'الرئيسية',
    siteTitle: 'ملخص العلوم اليومي',
    siteSubtitle: 'أحدث الاكتشافات العلمية من آخر 48 ساعة',
    all: 'الكل',
    // Category translations
    'Life Sciences & Biomedicine': 'علوم الحياة والطب الحيوي',
    'Genomics & Proteomics': 'علم الجينوم والبروتيوميات',
    'Systems Biology & Bioinformatics': 'بيولوجيا الأنظمة والمعلوماتية الحيوية',
    'Medicine & Nursing': 'الطب والتمريض',
    'Neuroscience & Cognitive Science': 'علم الأعصاب والعلوم المعرفية',
    'Molecular & Cellular Biology': 'البيولوجيا الجزيئية والخلوية',
    'Immunology & Infectious Diseases': 'علم المناعة والأمراض المعدية',
    'Cancer Biology & Oncology': 'بيولوجيا السرطان وعلم الأورام',
    'Pharmacology & Drug Development': 'علم الأدوية وتطوير العقاقير',
    'Synthetic Biology & Biotechnology': 'البيولوجيا التركيبية والتكنولوجيا الحيوية',
    'Physical Sciences': 'العلوم الفيزيائية',
    'Condensed Matter & Materials Science': 'فيزياء المادة المكثفة وعلوم المواد',
    'Quantum Physics & Quantum Information': 'الفيزياء الكمية ومعلومات الكم',
    'Astrophysics & Cosmology': 'الفيزياء الفلكية وعلم الكونيات',
    'Nuclear & Particle Physics': 'الفيزياء النووية وفيزياء الجسيمات',
    'Plasma Physics & Fusion Energy': 'فيزياء البلازما وطاقة الاندماج',
    'Geophysics & Planetary Science': 'الجيوفيزياء وعلوم الكواكب',
    'Chemistry & Chemical Engineering': 'الكيمياء والهندسة الكيميائية',
    'Theoretical & Computational Chemistry': 'الكيمياء النظرية والحاسوبية',
    'Organic & Inorganic Synthesis': 'التوليف العضوي وغير العضوي',
    'Catalysis & Reaction Engineering': 'الحفز وهندسة التفاعلات',
    'Polymer & Supramolecular Chemistry': 'كيمياء البوليمرات والكيمياء فوق الجزيئية',
    'Green Chemistry & Sustainable Processes': 'الكيمياء الخضراء والعمليات المستدامة',
    'Nanochemistry & Surface Science': 'كيمياء النانو وعلوم الأسطح',
    'Engineering & Applied Sciences': 'الهندسة والعلوم التطبيقية',
    'Artificial Intelligence & Machine Learning': 'الذكاء الاصطناعي والتعلم الآلي',
    'Robotics & Autonomous Systems': 'الروبوتات والأنظمة المستقلة',
    'Aerospace Engineering': 'الهندسة الجوية والفضائية',
    'Biomedical Engineering': 'الهندسة الطبية الحيوية',
    'Energy Systems & Clean Tech': 'أنظمة الطاقة والتكنولوجيا النظيفة',
    'Civil & Structural Engineering': 'الهندسة المدنية والإنشائية',
    'Computational Fluid Dynamics & Mechanics': 'ديناميكا الموائع الحاسوبية والميكانيكا',
    'Environmental & Earth Sciences': 'العلوم البيئية وعلوم الأرض',
    'Climate Science & Modeling': 'علم المناخ والنمذجة',
    'Sustainability & Renewable Resources': 'الاستدامة والموارد المتجددة',
    'Environmental Toxicology & Pollution Control': 'السمية البيئية ومكافحة التلوث',
    'Geology & Mineral Sciences': 'الجيولوجيا وعلوم المعادن',
    'Hydrology & Oceanography': 'الهيدرولوجيا وعلم المحيطات',
    'Biodiversity & Conservation Biology': 'التنوع البيولوجي وبيولوجيا الحفظ',
    'Mathematics & Computer Science': 'الرياضيات وعلوم الحاسوب',
    'Applied & Computational Mathematics': 'الرياضيات التطبيقية والحاسوبية',
    'Topology, Geometry & Algebra': 'الطوبولوجيا والهندسة والجبر',
    'Complex Systems & Chaos Theory': 'الأنظمة المعقدة ونظرية الفوضى',
    'Algorithms & Data Structures': 'الخوارزميات وهياكل البيانات',
    'Cryptography & Security': 'التشفير والأمان',
    'Human–Computer Interaction': 'التفاعل بين الإنسان والحاسوب',
    'High-Performance Computing': 'الحوسبة عالية الأداء',
    'Interdisciplinary / Emerging Fields': 'المجالات متعددة التخصصات / الناشئة',
    'Cognitive Robotics & Human Augmentation': 'الروبوتات المعرفية وتعزيز الإنسان',
    'Neuroengineering & Brain–Machine Interfaces': 'الهندسة العصبية وواجهات الدماغ والآلة',
    'Quantum Computing & Post-Quantum Cryptography': 'الحوسبة الكمية والتشفير ما بعد الكمي',
    'Astrobiology & Origins of Life': 'علم الأحياء الفلكية وأصول الحياة',
    'Computational Social Science': 'العلوم الاجتماعية الحاسوبية',
    'Digital Health & Telemedicine': 'الصحة الرقمية والطب عن بُعد',
    'Ethics, Policy & Science Communication': 'الأخلاق والسياسة والتواصل العلمي'
  }
};

// Category groups
const categoryGroups = [
  {
    label: 'Life Sciences & Biomedicine',
    categories: [
      'Genomics & Proteomics',
      'Systems Biology & Bioinformatics',
      'Medicine & Nursing',
      'Neuroscience & Cognitive Science',
      'Molecular & Cellular Biology',
      'Immunology & Infectious Diseases',
      'Cancer Biology & Oncology',
      'Pharmacology & Drug Development',
      'Synthetic Biology & Biotechnology'
    ]
  },
  {
    label: 'Physical Sciences',
    categories: [
      'Condensed Matter & Materials Science',
      'Quantum Physics & Quantum Information',
      'Astrophysics & Cosmology',
      'Nuclear & Particle Physics',
      'Plasma Physics & Fusion Energy',
      'Geophysics & Planetary Science'
    ]
  },
  {
    label: 'Chemistry & Chemical Engineering',
    categories: [
      'Theoretical & Computational Chemistry',
      'Organic & Inorganic Synthesis',
      'Catalysis & Reaction Engineering',
      'Polymer & Supramolecular Chemistry',
      'Green Chemistry & Sustainable Processes',
      'Nanochemistry & Surface Science'
    ]
  },
  {
    label: 'Engineering & Applied Sciences',
    categories: [
      'Artificial Intelligence & Machine Learning',
      'Robotics & Autonomous Systems',
      'Aerospace Engineering',
      'Biomedical Engineering',
      'Energy Systems & Clean Tech',
      'Civil & Structural Engineering',
      'Computational Fluid Dynamics & Mechanics'
    ]
  },
  {
    label: 'Environmental & Earth Sciences',
    categories: [
      'Climate Science & Modeling',
      'Sustainability & Renewable Resources',
      'Environmental Toxicology & Pollution Control',
      'Geology & Mineral Sciences',
      'Hydrology & Oceanography',
      'Biodiversity & Conservation Biology'
    ]
  },
  {
    label: 'Mathematics & Computer Science',
    categories: [
      'Applied & Computational Mathematics',
      'Topology, Geometry & Algebra',
      'Complex Systems & Chaos Theory',
      'Algorithms & Data Structures',
      'Cryptography & Security',
      'Human–Computer Interaction',
      'High-Performance Computing'
    ]
  },
  {
    label: 'Interdisciplinary / Emerging Fields',
    categories: [
      'Cognitive Robotics & Human Augmentation',
      'Neuroengineering & Brain–Machine Interfaces',
      'Quantum Computing & Post-Quantum Cryptography',
      'Astrobiology & Origins of Life',
      'Computational Social Science',
      'Digital Health & Telemedicine',
      'Ethics, Policy & Science Communication'
    ]
  }
];

// --- maps for group/leaf handling ---
const categoryMap = {};          // group -> [leaf...]
let allLeafCategories = [];      // flat list of all leaves

// i18n helper
function t(key) {
  return translations[selectedLanguage]?.[key] || translations.en[key] || key;
}

// Init
document.addEventListener('DOMContentLoaded', () => {
  // Load saved state first
  loadState();
  
  if (document.getElementById('articlesGrid')) initializeArticlesPage();
  initializeLanguageSelection();
  initializeCategoryFilter();
  updateLanguage(); // Ensure initial translation
});

function initializeArticlesPage() {
  loadFastDigestAndRender();  // вместо loadArticles()
  setupEventListeners();
}

// --- Remote fetchers with date window ---

// OpenAlex (без ключа)
async function fetchOpenAlex(q){
  const url = `https://api.openalex.org/works?search=${encodeURIComponent(q)}&from_publication_date=${FROM_DATE}&to_publication_date=${TO_DATE}&per_page=20`;
  const r = await fetch(url);
  if(!r.ok) throw new Error('OpenAlex HTTP '+r.status);
  const j = await r.json();
  return (j.results || []).map(w => toCard({
    id: w.id,
    title: w.title,
    authors: w,
    abstract: w.abstract_inverted_index
      ? Object.entries(w.abstract_inverted_index).flatMap(([word, idxs]) => idxs.map(()=>word)).join(' ')
      : '',
    source: w.host_venue?.display_name,
    url: w.primary_location?.source?.url || w.open_access?.oa_url,
    publication_date: w.publication_date
  }));
}

// Crossref (лучше указать mailto)
async function fetchCrossref(q){
  const url = `https://api.crossref.org/works?query=${encodeURIComponent(q)}&filter=from-pub-date:${FROM_DATE},until-pub-date:${TO_DATE}&rows=20&mailto=${encodeURIComponent(CROSSREF_MAILTO)}`;
  const r = await fetch(url);
  if(!r.ok) throw new Error('Crossref HTTP '+r.status);
  const j = await r.json();
  return (j.message?.items || []).map(it => toCard({
    DOI: it.DOI,
    title: it.title?.[0],
    author: it.author,
    abstract: it.abstract ? it.abstract.replace(/<[^>]+>/g,'') : '',
    sourceTitle: it['container-title']?.[0],
    URL: it.URL,
    year: it['published-online']?.['date-parts']?.[0]?.[0] || it['issued']?.['date-parts']?.[0]?.[0]
  }));
}

// Europe PMC (без ключа; фильтр по первой дате публикации)
async function fetchEuropePMC(q){
  // FIRST_PDATE:[YYYY-MM-DD TO YYYY-MM-DD]
  const epmcQuery = `${q} AND FIRST_PDATE:[${FROM_DATE} TO ${TO_DATE}]`;
  const url = `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(epmcQuery)}&resulttype=core&format=json&pageSize=20`;
  const r = await fetch(url);
  if(!r.ok) throw new Error('EuropePMC HTTP '+r.status);
  const j = await r.json();
  const arr = j.resultList?.result || [];
  return arr.map(it => toCard({
    id: it.id,
    title: it.title,
    authorString: it.authorString,
    abstractText: it.abstractText,
    journalTitle: it.journalTitle,
    url: it.fullTextUrlList?.fullTextUrl?.[0]?.url,
    pubYear: it.pubYear
  }));
}

// Generate category-specific search queries
function generateCategoryQuery(categories) {
  if (categories.includes('all')) {
    return DEFAULT_QUERY;
  }
  
  const categoryKeywords = {
    'Life Sciences & Biomedicine': ['biology', 'biomedicine', 'life sciences', 'genetics', 'molecular biology', 'cell biology', 'immunology', 'neuroscience', 'medicine', 'pharmacology'],
    'Genomics & Proteomics': ['genomics', 'proteomics', 'genome', 'proteome', 'DNA sequencing', 'gene expression', 'protein analysis'],
    'Systems Biology & Bioinformatics': ['systems biology', 'bioinformatics', 'computational biology', 'network biology', 'pathway analysis'],
    'Medicine & Nursing': ['medicine', 'clinical', 'medical', 'nursing', 'healthcare', 'patient care', 'diagnosis', 'treatment'],
    'Neuroscience & Cognitive Science': ['neuroscience', 'brain', 'cognitive', 'neural', 'neurobiology', 'psychology', 'behavior'],
    'Molecular & Cellular Biology': ['molecular biology', 'cell biology', 'cellular', 'molecular', 'protein', 'enzyme', 'metabolism'],
    'Immunology & Infectious Diseases': ['immunology', 'immune system', 'infectious disease', 'pathogen', 'vaccine', 'antibody'],
    'Cancer Biology & Oncology': ['cancer', 'oncology', 'tumor', 'carcinoma', 'metastasis', 'chemotherapy', 'cancer therapy'],
    'Pharmacology & Drug Development': ['pharmacology', 'drug development', 'pharmaceutical', 'medication', 'drug discovery', 'clinical trial'],
    'Synthetic Biology & Biotechnology': ['synthetic biology', 'biotechnology', 'genetic engineering', 'synthetic', 'biotech'],
    'Physical Sciences': ['physics', 'physical sciences', 'quantum', 'materials', 'condensed matter', 'particle physics'],
    'Condensed Matter & Materials Science': ['condensed matter', 'materials science', 'solid state', 'crystal', 'semiconductor', 'superconductor'],
    'Quantum Physics & Quantum Information': ['quantum physics', 'quantum mechanics', 'quantum information', 'quantum computing', 'quantum entanglement'],
    'Astrophysics & Cosmology': ['astrophysics', 'cosmology', 'astronomy', 'galaxy', 'star', 'planet', 'universe', 'black hole'],
    'Nuclear & Particle Physics': ['nuclear physics', 'particle physics', 'nuclear', 'particle accelerator', 'elementary particles'],
    'Plasma Physics & Fusion Energy': ['plasma physics', 'fusion energy', 'plasma', 'fusion', 'tokamak', 'nuclear fusion'],
    'Geophysics & Planetary Science': ['geophysics', 'planetary science', 'geology', 'earth science', 'seismology', 'planetary'],
    'Chemistry & Chemical Engineering': ['chemistry', 'chemical engineering', 'chemical', 'reaction', 'synthesis', 'catalysis'],
    'Theoretical & Computational Chemistry': ['theoretical chemistry', 'computational chemistry', 'quantum chemistry', 'molecular modeling'],
    'Organic & Inorganic Synthesis': ['organic synthesis', 'inorganic synthesis', 'organic chemistry', 'inorganic chemistry', 'synthesis'],
    'Catalysis & Reaction Engineering': ['catalysis', 'reaction engineering', 'catalyst', 'chemical reaction', 'reaction kinetics'],
    'Polymer & Supramolecular Chemistry': ['polymer chemistry', 'supramolecular chemistry', 'polymer', 'supramolecular', 'macromolecule'],
    'Green Chemistry & Sustainable Processes': ['green chemistry', 'sustainable chemistry', 'green synthesis', 'sustainable processes'],
    'Nanochemistry & Surface Science': ['nanochemistry', 'surface science', 'nanotechnology', 'nano', 'surface chemistry'],
    'Engineering & Applied Sciences': ['engineering', 'applied sciences', 'mechanical engineering', 'electrical engineering'],
    'Artificial Intelligence & Machine Learning': ['artificial intelligence', 'machine learning', 'AI', 'ML', 'neural network', 'deep learning'],
    'Robotics & Autonomous Systems': ['robotics', 'autonomous systems', 'robot', 'automation', 'autonomous vehicle'],
    'Aerospace Engineering': ['aerospace engineering', 'aviation', 'spacecraft', 'aircraft', 'aerospace', 'aviation technology'],
    'Biomedical Engineering': ['biomedical engineering', 'medical device', 'biomedical', 'medical engineering'],
    'Energy Systems & Clean Tech': ['energy systems', 'clean technology', 'renewable energy', 'solar', 'wind energy', 'energy storage'],
    'Civil & Structural Engineering': ['civil engineering', 'structural engineering', 'construction', 'infrastructure', 'structural'],
    'Computational Fluid Dynamics & Mechanics': ['computational fluid dynamics', 'CFD', 'fluid mechanics', 'mechanics', 'fluid dynamics'],
    'Environmental & Earth Sciences': ['environmental science', 'earth sciences', 'environment', 'climate', 'ecology'],
    'Climate Science & Modeling': ['climate science', 'climate modeling', 'climate change', 'global warming', 'climate model'],
    'Sustainability & Renewable Resources': ['sustainability', 'renewable resources', 'sustainable', 'renewable', 'conservation'],
    'Environmental Toxicology & Pollution Control': ['environmental toxicology', 'pollution control', 'environmental pollution', 'toxicology'],
    'Geology & Mineral Sciences': ['geology', 'mineral sciences', 'geological', 'mineralogy', 'petrology'],
    'Hydrology & Oceanography': ['hydrology', 'oceanography', 'water science', 'marine science', 'ocean'],
    'Biodiversity & Conservation Biology': ['biodiversity', 'conservation biology', 'conservation', 'ecosystem', 'species'],
    'Mathematics & Computer Science': ['mathematics', 'computer science', 'math', 'computing', 'algorithm'],
    'Applied & Computational Mathematics': ['applied mathematics', 'computational mathematics', 'numerical analysis', 'mathematical modeling'],
    'Topology, Geometry & Algebra': ['topology', 'geometry', 'algebra', 'mathematical', 'geometric', 'algebraic'],
    'Complex Systems & Chaos Theory': ['complex systems', 'chaos theory', 'complexity', 'chaos', 'nonlinear dynamics'],
    'Algorithms & Data Structures': ['algorithms', 'data structures', 'algorithm design', 'computational complexity'],
    'Cryptography & Security': ['cryptography', 'security', 'encryption', 'cybersecurity', 'cryptographic'],
    'Human–Computer Interaction': ['human-computer interaction', 'HCI', 'user interface', 'user experience', 'interaction design'],
    'High-Performance Computing': ['high-performance computing', 'HPC', 'parallel computing', 'supercomputing'],
    'Interdisciplinary / Emerging Fields': ['interdisciplinary', 'emerging fields', 'cross-disciplinary', 'transdisciplinary'],
    'Cognitive Robotics & Human Augmentation': ['cognitive robotics', 'human augmentation', 'cognitive', 'augmentation'],
    'Neuroengineering & Brain–Machine Interfaces': ['neuroengineering', 'brain-machine interface', 'neural interface', 'BCI'],
    'Quantum Computing & Post-Quantum Cryptography': ['quantum computing', 'post-quantum cryptography', 'quantum algorithm'],
    'Astrobiology & Origins of Life': ['astrobiology', 'origins of life', 'exobiology', 'life origin'],
    'Computational Social Science': ['computational social science', 'social computing', 'social network analysis'],
    'Digital Health & Telemedicine': ['digital health', 'telemedicine', 'health technology', 'digital medicine'],
    'Ethics, Policy & Science Communication': ['science communication', 'science policy', 'research ethics', 'science ethics']
  };
  
  const queryTerms = [];
  categories.forEach(category => {
    if (categoryKeywords[category]) {
      queryTerms.push(...categoryKeywords[category]);
    }
  });
  
  if (queryTerms.length === 0) {
    return DEFAULT_QUERY;
  }
  
  // Create OR query with the keywords
  const uniqueTerms = [...new Set(queryTerms)];
  return `(${uniqueTerms.slice(0, 10).map(term => `"${term}"`).join(' OR ')})`;
}

// объединяем, убираем дубли по URL/DOI/заголовку
async function fetchRemoteArticles(query){
  const results = [];
  const buckets = await Promise.allSettled([
    fetchOpenAlex(query),
    fetchCrossref(query),
    fetchEuropePMC(query)
  ]);
  buckets.forEach(b=>{
    if(b.status==='fulfilled' && Array.isArray(b.value)) results.push(...b.value);
  });
  // дедупликация
  const seen = new Set();
  const uniq = [];
  for(const a of results){
    const key = (a.url || a.id || a.title || '').toLowerCase();
    if(!key || seen.has(key)) continue;
    seen.add(key);
    uniq.push(a);
  }
  return uniq;
}

// Load articles from data.json or API sources (legacy function)
async function loadArticles(query = DEFAULT_QUERY) {
  const loading = document.getElementById('loading');
  const error = document.getElementById('error');
  const articlesGrid = document.getElementById('articlesGrid');
  const noArticles = document.getElementById('noArticles');

  try {
    loading.style.display = 'flex';
    error.style.display = 'none';
    articlesGrid.innerHTML = '';
    noArticles.style.display = 'none';

    let list = [];
    if (USE_REMOTE) {
      try {
        list = await fetchRemoteArticles(query);
      } catch (e) {
        console.warn('Remote fetch failed, fallback to data.json', e);
      }
    }

    if (!list.length) {
      const response = await fetch('./data.json', { cache: 'no-cache' });
      if (!response.ok) throw new Error('Failed to load articles');
      const data = await response.json();
      list = Array.isArray(data) ? data : data.articles;
    }

    articles = list;

    const filteredArticles = filterArticles(articles, selectedCategories);
    if (filteredArticles.length === 0) {
      noArticles.style.display = 'block';
    } else {
      renderArticles(filteredArticles);
    }
  } catch (err) {
    console.error('Error loading articles:', err);
    error.style.display = 'block';
    document.getElementById('errorText').textContent = err.message;
  } finally {
    loading.style.display = 'none';
  }
}

// Fast digest loading with IndexedDB cache
async function loadFastDigestAndRender() {
  const loading = document.getElementById('loading');
  const error = document.getElementById('error');
  const articlesGrid = document.getElementById('articlesGrid');
  const noArticles = document.getElementById('noArticles');

  try {
    loading.style.display = 'flex';
    error.style.display = 'none';
    articlesGrid.innerHTML = '';
    noArticles.style.display = 'none';

    // 1) Пытаемся показать мгновенно из IndexedDB
    const cached = await idbGet(DIGEST_KEY);
    if (cached && (Date.now() - (cached.savedAt||0) < TTL_MS) && Array.isArray(cached.articles)) {
      articles = cached.articles;
      const filteredArticles = filterArticles(articles, selectedCategories);
      if (filteredArticles.length === 0) {
        noArticles.style.display = 'block';
      } else {
        renderArticles(filteredArticles);
      }
      loading.style.display = 'none';
    }

    // 2) Фоново тянем свежие статьи из API источников на основе выбранных категорий
    try {
      const categoryQuery = generateCategoryQuery(selectedCategories);
      const freshArticles = await fetchRemoteArticles(categoryQuery);
      if (freshArticles && freshArticles.length > 0) {
        // Сохраняем в кэш
        await idbSet(DIGEST_KEY, { 
          articles: freshArticles, 
          generatedAt: Date.now(),
          savedAt: Date.now() 
        });
        
        // Обновляем отображение
        articles = freshArticles;
        const filteredArticles = filterArticles(articles, selectedCategories);
        if (filteredArticles.length === 0) {
          noArticles.style.display = 'block';
        } else {
          renderArticles(filteredArticles);
        }
      } else if (!cached) {
        // Если нет свежих статей и нет кэша
          noArticles.style.display = 'block';
      }
    } catch(e) {
      console.warn('Remote API error', e);
      // если вообще ничего нет — на самый край можно подгрузить data.json
      if (!cached) {
        const resp = await fetch('./data.json', { cache: 'no-cache' });
        const fallback = await resp.json();
        articles = Array.isArray(fallback) ? fallback : fallback.articles;
        const filteredArticles = filterArticles(articles, selectedCategories);
        if (filteredArticles.length === 0) {
          noArticles.style.display = 'block';
        } else {
          renderArticles(filteredArticles);
        }
      }
    }
  } catch (err) {
    console.error('Error loading articles:', err);
    error.style.display = 'block';
    document.getElementById('errorText').textContent = err.message;
  } finally {
    loading.style.display = 'none';
  }
}

// Filter by categories (fixed: don't drop everything on "All")
function filterArticles(list, categories) {
  // Если выбран "All" — не фильтруем
  if (categories.includes('all')) return list;
  return list.filter(a => categories.includes(a.category));
}

// Render articles in the grid
function renderArticles(articlesToRender) {
  const articlesGrid = document.getElementById('articlesGrid');

  articlesGrid.innerHTML = articlesToRender.map(article => `
    <article class="article-card">
      <div class="article-header">
        <button class="btn translate-btn" onclick="translateArticle('${article.id}')" ${isTranslating ? 'disabled' : ''}>
          ${isTranslating ? t('translating') : t('translate')}
        </button>
        <span class="article-time">${article.time || ''}</span>
      </div>

      <div class="article-category">${t(article.category) || '—'}</div>

      <div class="article-title" id="title-${article.id}">${article.title || ''}</div>
      <div class="article-authors">${article.authors || ''}</div>

      <div class="article-content">
        <div class="article-section">
          <h4>${t('abstract')}</h4>
          <p id="abstract-${article.id}">${article.abstract || ''}</p>
        </div>
        <div class="article-section">
          <h4>${t('goals')}</h4>
          <p id="goals-${article.id}">${article.goals || ''}</p>
        </div>
        <div class="article-section">
          <h4>${t('results')}</h4>
          <p id="results-${article.id}">${article.results || ''}</p>
        </div>
        <hr class="article-divider">
        <div class="article-source">${t('source')} ${article.source || '—'}</div>
      </div>

      <div class="article-link">
        <a href="${article.url || '#'}" target="_blank" rel="noopener noreferrer">
          ${t('readFullArticle')}
        </a>
      </div>
    </article>
  `).join('');
}

// Translate article content
async function translateArticle(articleId) {
  if (isTranslating) return;

  const article = articles.find(a => a.id === articleId);
  if (!article) return;

  try {
    isTranslating = true;

    const translateBtn = document.querySelector(`[onclick="translateArticle('${articleId}')"]`);
    if (translateBtn) {
      translateBtn.textContent = t('translating');
      translateBtn.disabled = true;
    }

    const titleEl = document.getElementById(`title-${articleId}`);
    const abstractEl = document.getElementById(`abstract-${articleId}`);
    const goalsEl = document.getElementById(`goals-${articleId}`);
    const resultsEl = document.getElementById(`results-${articleId}`);

    // Real translation using Google Translate API
    const translateText = async (text, targetLang) => {
      if (!text || text.trim() === '') return text;
      
      try {
        const response = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`);
        const data = await response.json();
        return data[0]?.[0]?.[0] || text;
      } catch (error) {
        console.warn('Translation API failed, using original text:', error);
        return text;
      }
    };

    const targetLang = selectedLanguage === 'en' ? 'en' : selectedLanguage;

    // Translate each field
    if (titleEl && article.title) {
      titleEl.textContent = await translateText(article.title, targetLang);
    }
    if (abstractEl && article.abstract) {
      abstractEl.textContent = await translateText(article.abstract, targetLang);
    }
    if (goalsEl && article.goals) {
      goalsEl.textContent = await translateText(article.goals, targetLang);
    }
    if (resultsEl && article.results) {
      resultsEl.textContent = await translateText(article.results, targetLang);
    }
  } catch (error) {
    console.error('Translation failed:', error);
    alert('Translation failed. Please try again.');
  } finally {
    isTranslating = false;

    const translateBtn = document.querySelector(`[onclick="translateArticle('${articleId}')"]`);
    if (translateBtn) {
      translateBtn.textContent = t('translate');
      translateBtn.disabled = false;
    }
  }
}

// Setup event listeners
function setupEventListeners() {
  const languageSelect = document.getElementById('languageSelect');
  if (languageSelect) {
    languageSelect.addEventListener('change', function(e) {
      selectedLanguage = e.target.value;
      saveState(); // Save language selection
      updateLanguage();
      loadFastDigestAndRender(); // reload with default query
    });
  }

  const categoryBtn = document.getElementById('categoryBtn');
  const categoryDropdown = document.getElementById('categoryDropdown');

  if (categoryBtn && categoryDropdown) {
    categoryBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      categoryDropdown.classList.toggle('show');
    });

    document.addEventListener('click', function(e) {
      if (!categoryBtn.contains(e.target) && !categoryDropdown.contains(e.target)) {
        categoryDropdown.classList.remove('show');
      }
    });
  }

  // Search functionality
  const searchInput = document.getElementById('searchInput');
  const searchBtn = document.getElementById('searchBtn');
  const clearSearchBtn = document.getElementById('clearSearchBtn');
  const searchStatus = document.getElementById('searchStatus');

  if (searchInput && searchBtn) {
    // Search on button click
    searchBtn.addEventListener('click', function() {
      const query = searchInput.value.trim();
      if (query) {
        performSearch(query);
      }
    });

    // Search on Enter key
    searchInput.addEventListener('keypress', function(e) {
      if (e.key === 'Enter') {
        const query = searchInput.value.trim();
        if (query) {
          performSearch(query);
        }
      }
    });

    // Show/hide clear button based on input
    if (clearSearchBtn) {
      searchInput.addEventListener('input', function() {
        if (searchInput.value.trim()) {
          clearSearchBtn.style.display = 'flex';
        } else {
          clearSearchBtn.style.display = 'none';
        }
      });
    }
  }

    if (clearSearchBtn) {
      clearSearchBtn.addEventListener('click', function() {
        if (searchInput) searchInput.value = '';
        clearSearchBtn.style.display = 'none';
        if (searchStatus) searchStatus.textContent = '';
        loadFastDigestAndRender(); // Load default articles
      });
    }
}

// Perform search across API sources
async function performSearch(query) {
  const searchBtn = document.getElementById('searchBtn');
  const searchStatus = document.getElementById('searchStatus');

  try {
    if (searchBtn) searchBtn.disabled = true;
    if (searchStatus) searchStatus.textContent = 'Searching across multiple sources...';

    // Combine user query with category-specific terms
    const categoryQuery = generateCategoryQuery(selectedCategories);
    const combinedQuery = selectedCategories.includes('all') ? query : `(${query}) AND ${categoryQuery}`;
    
    await loadArticles(combinedQuery); // для поиска используем старую функцию

    if (searchStatus) searchStatus.textContent = `Search completed for "${query}"`;
  } catch (error) {
    console.error('Search error:', error);
    if (searchStatus) searchStatus.textContent = 'Search failed. Please try again.';
  } finally {
    if (searchBtn) searchBtn.disabled = false;
  }
}

// Initialize language selection
function initializeLanguageSelection() {
  const languageSelect = document.getElementById('languageSelect');
  if (languageSelect) {
    // Set the select value to the loaded language
    languageSelect.value = selectedLanguage;
    updateLanguage();
  }
}

// Update language and RTL support
function updateLanguage() {
  const html = document.documentElement;
  const isRTL = ['he', 'ar'].includes(selectedLanguage);

  html.setAttribute('dir', isRTL ? 'rtl' : 'ltr');
  html.setAttribute('lang', selectedLanguage);

  // Update site navigation elements
  const siteTitle = document.getElementById('siteTitle');
  if (siteTitle) siteTitle.textContent = t('siteTitle');

  const siteSubtitle = document.getElementById('siteSubtitle');
  if (siteSubtitle) siteSubtitle.textContent = t('siteSubtitle');

  const categoriesText = document.getElementById('categoriesText');
  if (categoriesText) categoriesText.textContent = t('categories');

  const loadingText = document.getElementById('loadingText');
  if (loadingText) loadingText.textContent = t('loadingArticles');

  // Update main page title
  const mainTitle = document.querySelector('h1');
  if (mainTitle) mainTitle.textContent = t('siteTitle');

  // Update subtitle
  const subtitle = document.querySelector('.subtitle');
  if (subtitle) subtitle.textContent = t('siteSubtitle');

  // Update category button text
  const categoryBtn = document.getElementById('categoryBtn');
  if (categoryBtn) {
    const categoryCount = document.getElementById('categoryCount');
    if (categoryCount) {
      categoryCount.textContent = selectedCategories.includes('all') ? t('all') : selectedCategories.length;
    }
    // Update the button text while preserving the SVG
    const svg = categoryBtn.querySelector('svg');
    categoryBtn.innerHTML = `${t('categories')} (<span id="categoryCount">${selectedCategories.includes('all') ? t('all') : selectedCategories.length}</span>)`;
    if (svg) {
      categoryBtn.appendChild(svg);
    }
  }

  // Update loading text
  const loadingTextEl = document.getElementById('loadingText');
  if (loadingTextEl) loadingTextEl.textContent = t('loadingArticles');

  // Update error message
  const errorText = document.getElementById('errorText');
  if (errorText) errorText.textContent = t('noArticlesFound');

  const tryAgainBtn = document.querySelector('#error button');
  if (tryAgainBtn) tryAgainBtn.textContent = t('tryAgain');

  // Update no articles message
  const noArticlesMsg = document.querySelector('#noArticles p');
  if (noArticlesMsg) noArticlesMsg.textContent = t('noArticlesFound');

  // Update footer links
  const footerLinks = document.querySelectorAll('.footer-links a');
  footerLinks.forEach(link => {
    const href = link.getAttribute('href');
    if (href === 'terms.html') link.textContent = t('terms');
    if (href === 'policy.html') link.textContent = t('privacyPolicy');
    if (href === 'about.html') link.textContent = t('about');
  });

  // Update mission text
  const missionText = document.querySelector('.mission');
  if (missionText) missionText.textContent = t('mission');

  // Update copyright
  const copyright = document.querySelector('.copyright');
  if (copyright) copyright.textContent = t('copyright');

  // Update category filter "All" text
  updateCategoryCount();

  // Rebuild category filter with translated names
  initializeCategoryFilter();
}

// Build category filter
function initializeCategoryFilter() {
  const categoryDropdown = document.getElementById('categoryDropdown');
  if (!categoryDropdown) return;

  const content = categoryDropdown.querySelector('.category-content');
  content.innerHTML = ''; // reset

  // All
  const allItem = document.createElement('div');
  allItem.className = 'category-item';
  allItem.innerHTML = `
    <label>
      <input type="checkbox" value="all" data-type="all" checked>
      <span>${t('all')}</span>
    </label>
  `;
  content.appendChild(allItem);

  // build groups/leaves
  allLeafCategories = [];
  Object.keys(categoryMap).forEach(k => delete categoryMap[k]); // clear

  categoryGroups.forEach(group => {
    // group row
    const groupItem = document.createElement('div');
    groupItem.className = 'category-item';
    groupItem.innerHTML = `
      <label style="font-weight: 600;">
        <input type="checkbox" value="${group.label}" data-type="group" data-group="${group.label}">
        <span>${t(group.label)}</span>
      </label>
    `;
    content.appendChild(groupItem);

    // leaves
    categoryMap[group.label] = [...group.categories];
    group.categories.forEach(category => {
      const leafItem = document.createElement('div');
      leafItem.className = 'category-item';
      leafItem.innerHTML = `
        <label style="margin-left: 24px;">
          <input type="checkbox" value="${category}" data-type="leaf" data-group="${group.label}">
          <span>${t(category)}</span>
        </label>
      `;
      content.appendChild(leafItem);
      allLeafCategories.push(category);
    });
  });

  // delegate change
  content.addEventListener('change', function(e) {
    const target = e.target;
    if (target && target.type === 'checkbox') {
      handleCategoryChange(target);
    }
  });

  // Restore saved category selections
  restoreCategorySelections();
  updateCategoryCount();
}

// Restore category selections from saved state
function restoreCategorySelections() {
  const allCb = document.querySelector('#categoryDropdown input[type="checkbox"][data-type="all"]');
  const groupCbs = Array.from(document.querySelectorAll('#categoryDropdown input[type="checkbox"][data-type="group"]'));
  const leafCbs = Array.from(document.querySelectorAll('#categoryDropdown input[type="checkbox"][data-type="leaf"]'));

  // Reset all checkboxes
  if (allCb) allCb.checked = false;
  groupCbs.forEach(cb => cb.checked = false);
  leafCbs.forEach(cb => cb.checked = false);

  if (selectedCategories.includes('all')) {
    if (allCb) allCb.checked = true;
  } else {
    // Check selected categories
    selectedCategories.forEach(category => {
      // Check if it's a group
      const groupCb = document.querySelector(`#categoryDropdown input[type="checkbox"][data-type="group"][value="${category}"]`);
      if (groupCb) {
        groupCb.checked = true;
        // Also check all its children
        const children = Array.from(document.querySelectorAll(`#categoryDropdown input[type="checkbox"][data-type="leaf"][data-group="${category}"]`));
        children.forEach(cb => cb.checked = true);
      } else {
        // Check if it's a leaf
        const leafCb = document.querySelector(`#categoryDropdown input[type="checkbox"][data-type="leaf"][value="${category}"]`);
        if (leafCb) {
          leafCb.checked = true;
          // Check parent group if all children are selected
          const group = leafCb.dataset.group;
          const groupLeaves = Array.from(document.querySelectorAll(`#categoryDropdown input[type="checkbox"][data-type="leaf"][data-group="${group}"]`));
          const groupCb = document.querySelector(`#categoryDropdown input[type="checkbox"][data-type="group"][data-group="${group}"]`);
          if (groupCb && groupLeaves.every(cb => selectedCategories.includes(cb.value) || cb.checked)) {
            groupCb.checked = true;
          }
        }
      }
    });
  }
}

// group/leaf sync logic
function handleCategoryChange(checkbox) {
  const type = checkbox.dataset.type;
  const value = checkbox.value;

  const allCb = document.querySelector('#categoryDropdown input[type="checkbox"][data-type="all"]');
  const groupCbs = Array.from(document.querySelectorAll('#categoryDropdown input[type="checkbox"][data-type="group"]'));
  const leafCbs  = Array.from(document.querySelectorAll('#categoryDropdown input[type="checkbox"][data-type="leaf"]'));

  if (type === 'all') {
    if (checkbox.checked) {
      groupCbs.forEach(cb => cb.checked = false);
      leafCbs.forEach(cb => cb.checked = false);
      selectedCategories = ['all'];
    } else {
      // forbid empty state; keep All checked
      checkbox.checked = true;
      selectedCategories = ['all'];
    }
  } else if (type === 'group') {
    const group = value;
    const children = Array.from(document.querySelectorAll(`#categoryDropdown input[type="checkbox"][data-type="leaf"][data-group="${group}"]`));

    if (checkbox.checked) {
      if (allCb) allCb.checked = false;
      children.forEach(cb => cb.checked = true);
    } else {
      children.forEach(cb => cb.checked = false);
    }

    const selectedLeaves = leafCbs.filter(cb => cb.checked).map(cb => cb.value);
    selectedCategories = selectedLeaves.length ? selectedLeaves : ['all'];
    if (selectedCategories.includes('all') && allCb) allCb.checked = true;
  } else if (type === 'leaf') {
    if (allCb) allCb.checked = false;

    const group = checkbox.dataset.group;
    const groupLeaves = Array.from(document.querySelectorAll(`#categoryDropdown input[type="checkbox"][data-type="leaf"][data-group="${group}"]`));
    const groupCb = document.querySelector(`#categoryDropdown input[type="checkbox"][data-type="group"][data-group="${group}"]`);

    if (groupCb) {
      const allChecked = groupLeaves.every(cb => cb.checked);
      groupCb.checked = allChecked;
    }

    const selectedLeaves = leafCbs.filter(cb => cb.checked).map(cb => cb.value);
    if (selectedLeaves.length === 0) {
      if (allCb) allCb.checked = true;
      selectedCategories = ['all'];
    } else {
      selectedCategories = selectedLeaves;
    }
  }

  updateCategoryCount();
  saveState(); // Save category selection

  if (document.getElementById('articlesGrid')) {
    loadFastDigestAndRender();
  }
}

// Update category count display
function updateCategoryCount() {
  const categoryCount = document.getElementById('categoryCount');
  if (!categoryCount) return;

  if (selectedCategories.includes('all')) {
    categoryCount.textContent = t('all');
  } else {
    categoryCount.textContent = selectedCategories.length;
  }
}
