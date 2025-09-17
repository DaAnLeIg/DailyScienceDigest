// Global state
let articles = [];
let selectedCategories = ['all'];
let selectedLanguage = 'en';
let isTranslating = false;

// --- Remote sources config ---
const USE_REMOTE = true;                  // включить загрузку из интернета
const DEFAULT_QUERY = '("science" OR "technology")';
const DAYS_WINDOW = 2;                    // последние 2 дня
const CROSSREF_MAILTO = 'you@example.com'; // поставь свой e-mail (вежливость для Crossref)

// нормализация к вашему формату карточки
const toCard = (o) => ({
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
  category: '—',
  time: o.published_date || o.publication_date || o.createdDate || o.pubYear || o.year || o.pubdate || ''
});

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
  // ... other locales trimmed for brevity in this backup ...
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
    all: 'Все'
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
  if (document.getElementById('articlesGrid')) initializeArticlesPage();
  initializeLanguageSelection();
  initializeCategoryFilter();
});

function initializeArticlesPage() {
  loadArticles();          // updated to accept default query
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

// Load articles from data.json or API sources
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

      <div class="article-category">${article.category || '—'}</div>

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

    // mock translation for backup
    const prefix = `[${selectedLanguage.toUpperCase()}] `;
    if (titleEl) titleEl.textContent = prefix + (article.title || '');
    if (abstractEl) abstractEl.textContent = prefix + (article.abstract || '');
    if (goalsEl) goalsEl.textContent = prefix + (article.goals || '');
    if (resultsEl) resultsEl.textContent = prefix + (article.results || '');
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
      updateLanguage();
      loadArticles(); // reload with default query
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
      loadArticles(); // Load default articles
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

    await loadArticles(query);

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
    selectedLanguage = languageSelect.value;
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

  // initial
  selectedCategories = ['all'];
  updateCategoryCount();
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

  if (document.getElementById('articlesGrid')) {
    loadArticles();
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
