// Example configuration file
// Copy this to config.local.js and add your actual API keys

window.APP_CONFIG = {
  // Semantic Scholar API (get from: https://www.semanticscholar.org/product/api)
  S2_API_KEY: 'your_semantic_scholar_key_here',
  
  // CORE API (get from: https://core.ac.uk/api-v2)
  CORE_API_KEY: 'your_core_api_key_here',
  
  // Unpaywall (just your email address)
  UNPAYWALL_EMAIL: 'your_email@example.com',
  
  // Crossref (just your email address)
  CROSSREF_MAILTO: 'your_email@example.com',
  
  // NCBI API (optional, get from: https://www.ncbi.nlm.nih.gov/account/settings/)
  NCBI_API_KEY: 'your_ncbi_api_key_here',
  
  // API settings
  DEFAULT_RESULTS_PER_PAGE: 20,
  MAX_RESULTS_PER_SOURCE: 50,
  
  // Timeout settings (in milliseconds)
  API_TIMEOUT: 10000,
  
  // Fallback settings
  ENABLE_FALLBACKS: true,
  CACHE_DURATION: 300000 // 5 minutes
};

// For Vite users, you can also use environment variables:
// These will override the values above if available
if (typeof import !== 'undefined' && import.meta && import.meta.env) {
  window.APP_CONFIG.S2_API_KEY = import.meta.env.VITE_S2_API_KEY || window.APP_CONFIG.S2_API_KEY;
  window.APP_CONFIG.CORE_API_KEY = import.meta.env.VITE_CORE_API_KEY || window.APP_CONFIG.CORE_API_KEY;
  window.APP_CONFIG.UNPAYWALL_EMAIL = import.meta.env.VITE_UNPAYWALL_EMAIL || window.APP_CONFIG.UNPAYWALL_EMAIL;
  window.APP_CONFIG.CROSSREF_MAILTO = import.meta.env.VITE_CROSSREF_MAILTO || window.APP_CONFIG.CROSSREF_MAILTO;
  window.APP_CONFIG.NCBI_API_KEY = import.meta.env.VITE_NCBI_API_KEY || window.APP_CONFIG.NCBI_API_KEY;
}
