// Configuration for API keys and settings
// DO NOT commit this file to public repositories - it contains sensitive keys

window.APP_CONFIG = {
  // Semantic Scholar API (requires registration)
  S2_API_KEY: '',
  
  // CORE API (requires registration)
  CORE_API_KEY: '',
  
  // Unpaywall (requires email)
  UNPAYWALL_EMAIL: '',
  
  // Crossref (optional but recommended)
  CROSSREF_MAILTO: '',
  
  // NCBI API (optional for higher limits)
  NCBI_API_KEY: '',
  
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
