# API Setup Guide for Article Sources

This guide explains how to set up API keys for the various article sources integrated into your Daily Science Digest application.

## Quick Setup

1. **Copy the configuration file:**
   ```bash
   cp config.js config.local.js
   ```

2. **Edit `config.local.js`** and add your API keys (see details below)

3. **Update `index.html`** to load your local config:
   ```html
   <script src="./config.local.js"></script>
   <script defer src="./script.js"></script>
   ```

## API Sources & Setup

### 1. OpenAlex ✅ (No Key Required)
- **What it is:** Global index with millions of publications in multiple languages
- **Setup:** No configuration needed
- **Usage:** `fetchOpenAlex(query)`

### 2. Crossref ✅ (No Key Required, but Polite)
- **What it is:** Metadata for articles/DOIs, multilingual support
- **Setup:** Add your email to `CROSSREF_MAILTO`
- **Usage:** `fetchCrossref(query)`
- **Why:** Helps Crossref understand usage patterns

### 3. Europe PMC ✅ (No Key Required)
- **What it is:** European PubMed Central + preprints, supports JSON and multi-language search
- **Setup:** No configuration needed
- **Usage:** `fetchEuropePMC(query)`

### 4. PubMed/NCBI E-utilities ✅ (Optional Key)
- **What it is:** Medical and scientific literature database
- **Setup:** Optional - add `NCBI_API_KEY` for higher rate limits
- **Usage:** `fetchPubMed(query)`
- **Get API key:** https://www.ncbi.nlm.nih.gov/account/settings/

### 5. arXiv ✅ (No Key Required)
- **What it is:** Preprints (physics, mathematics, CS, etc.)
- **Setup:** No configuration needed
- **Usage:** `fetchArxiv(query)`

### 6. DOAJ ✅ (No Key Required)
- **What it is:** Directory of Open Access Journals
- **Setup:** No configuration needed (key only needed for publishers)
- **Usage:** `fetchDOAJ(query)`

### 7. Unpaywall ⚠️ (Email Required)
- **What it is:** Finds open-access PDFs for DOIs
- **Setup:** Add your email to `UNPAYWALL_EMAIL`
- **Usage:** `fetchUnpaywall(doi)` (helper function)
- **Note:** Email is required by their terms of service

### 8. Semantic Scholar 🔑 (API Key Required)
- **What it is:** AI-powered academic search engine
- **Setup:** Add your API key to `S2_API_KEY`
- **Usage:** `fetchSemanticScholar(query)`
- **Get API key:** https://www.semanticscholar.org/product/api
- **Rate limits:** Free tier available

### 9. CORE 🔑 (API Key Required)
- **What it is:** Global aggregator of open-access publications (multilingual)
- **Setup:** Add your API key to `CORE_API_KEY`
- **Usage:** `fetchCORE(query)`
- **Get API key:** https://core.ac.uk/api-v2
- **Rate limits:** Free tier available

### 10. OpenAIRE Graph ✅ (No Key Required)
- **What it is:** European research infrastructure for open science
- **Setup:** No configuration needed
- **Usage:** `fetchOpenAIRE(query)`

## Configuration Examples

### Basic Setup (No Keys)
```javascript
window.APP_CONFIG = {
  UNPAYWALL_EMAIL: 'your_email@example.com',
  CROSSREF_MAILTO: 'your_email@example.com',
  // Other settings...
};
```

### Full Setup (With All Keys)
```javascript
window.APP_CONFIG = {
  S2_API_KEY: 'your_semantic_scholar_key',
  CORE_API_KEY: 'your_core_api_key',
  UNPAYWALL_EMAIL: 'your_email@example.com',
  CROSSREF_MAILTO: 'your_email@example.com',
  NCBI_API_KEY: 'your_ncbi_api_key', // optional
  DEFAULT_RESULTS_PER_PAGE: 20,
  MAX_RESULTS_PER_SOURCE: 50,
  API_TIMEOUT: 10000
};
```

### For Vite Users (Environment Variables)
Create a `.env` file:
```bash
VITE_S2_API_KEY=your_semantic_scholar_key
VITE_CORE_API_KEY=your_core_api_key
VITE_UNPAYWALL_EMAIL=your_email@example.com
VITE_CROSSREF_MAILTO=your_email@example.com
VITE_NCBI_API_KEY=your_ncbi_api_key
```

## Usage Examples

### Single Source Search
```javascript
// Search OpenAlex
const articles = await fetchOpenAlex('machine learning');

// Search Semantic Scholar (requires API key)
const articles = await fetchSemanticScholar('artificial intelligence');
```

### Combined Search
```javascript
// Search all available sources
const articles = await searchAllSources('climate change', {
  sources: ['openalex', 'crossref', 'arxiv'], // specify which sources to use
  maxResultsPerSource: 10,
  timeout: 15000
});
```

### Custom Search Configuration
```javascript
// Search only sources that don't require keys
const articles = await searchAllSources('neuroscience', {
  sources: ['openalex', 'crossref', 'europepmc', 'pubmed', 'arxiv', 'doaj', 'openaire'],
  maxResultsPerSource: 25
});
```

## Security Notes

⚠️ **Important:** Never commit API keys to public repositories!

1. **Use `config.local.js`** instead of `config.js` for your keys
2. **Add `config.local.js` to `.gitignore`**
3. **Use environment variables** for production deployments
4. **Rotate keys regularly** for security

## Rate Limits & Best Practices

- **OpenAlex:** No formal limits, but be respectful
- **Crossref:** 50 requests/second, 500,000/month
- **Europe PMC:** 15 requests/second
- **PubMed:** 3 requests/second without key, 10 with key
- **arXiv:** No formal limits
- **Semantic Scholar:** Varies by plan (free tier available)
- **CORE:** Varies by plan (free tier available)

## Error Handling

All functions include proper error handling:
- Network failures return empty arrays
- API errors are logged to console
- Timeouts are configurable
- Graceful degradation when keys are missing

## Testing Your Setup

You can test individual APIs in the browser console:

```javascript
// Test OpenAlex
fetchOpenAlex('machine learning').then(console.log);

// Test with your API key
fetchSemanticScholar('AI').then(console.log);

// Test combined search
searchAllSources('climate change').then(console.log);
```

## Troubleshooting

### Common Issues:

1. **CORS errors:** Some APIs may require server-side requests
2. **Rate limiting:** Implement delays between requests if needed
3. **Missing keys:** Functions will log warnings and skip those sources
4. **Network timeouts:** Increase `API_TIMEOUT` in config

### Debug Mode:
Enable detailed logging by setting:
```javascript
window.APP_CONFIG.DEBUG = true;
```

This will log detailed information about API requests and responses.
