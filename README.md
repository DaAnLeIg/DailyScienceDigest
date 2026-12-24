# DailyScienceDigest

**A free science digest for curious readers, students and professionals.**

[**Open DailyScienceDigest**](https://daanleig.github.io/DailyScienceDigest/) · [Report a problem or suggest an improvement](https://github.com/DaAnLeIg/DailyScienceDigest/issues)

Explore a rolling seven-day selection of research publications, follow links to the originals and save useful articles for later. The app runs in a browser on a phone, tablet or computer and does not require an account.

## Explore five fields

| Section | Examples |
| --- | --- |
| Medicine | Healthcare, nursing, pharmacology, physiotherapy, biology, genetics and directly related interdisciplinary research |
| Exact sciences | Mathematics, physics, chemistry, computer science and engineering |
| Humanities | History, philosophy, linguistics, education and related fields |
| Agriculture | Crops, soil, livestock and agricultural research |
| Oceanology | Marine science, ocean processes and marine ecosystems |

Choose a section and its subcategories, search the current digest, and open a publication at its original source. Your last section and subcategory choices are remembered in the same browser.

## What the current version provides

- **Research from the last seven days.** The feed uses a rolling 168-hour publication window. The collection job is scheduled for midnight in `Asia/Jerusalem`; publication follows collection and may be delayed by GitHub Actions or source availability.
- **Original publication links.** Open-access availability is checked against source metadata. Abstracts appear when available and compatible reuse rights are identified.
- **Bookmarks.** Save a card and return to it from the Bookmarks page. Bookmarks have no automatic expiration. JSON export and import are available.
- **13 interface languages:** English, Chinese, Spanish, French, Portuguese, German, Hebrew, Russian, Japanese, Korean, Italian, Turkish and Arabic.
- **Source-language article text.** Article titles and abstracts are displayed as received. Automatic article translation and translation-model downloads are disabled.
- **A free browser app.** No registration, paid API or subscription is required to read the published digest.

Bookmarks and preferences are stored locally in your browser, with no cross-device synchronization. Clearing site data or browser storage can remove them; use bookmark export to keep an independent copy.

This is a discovery tool, not a complete literature search or a clinical decision service. Coverage depends on indexing delays, source limits and available metadata. Preprints and known retractions are marked when the source provides that information.

## Sources

| Source | Role |
| --- | --- |
| [PubMed](https://pubmed.ncbi.nlm.nih.gov/) | Medical publication discovery and identifiers |
| [Europe PMC](https://europepmc.org/) | Biomedical metadata, publication dates and open-access information |
| [OpenAlex](https://openalex.org/) | Interdisciplinary discovery and metadata |
| [Crossref](https://www.crossref.org/) | DOI metadata, dates and licenses |
| [DOAJ](https://doaj.org/) | Open-access journals and article records |
| [bioRxiv](https://www.biorxiv.org/) and [medRxiv](https://www.medrxiv.org/) | Research preprints |
| [arXiv](https://arxiv.org/) | Scientific and technical preprints |
| [Unpaywall](https://unpaywall.org/) | Additional open-access checks when configured |
| [ClinicalTrials.gov](https://clinicaltrials.gov/) | Checks of trial identifiers present in publication records |
| [PEDro](https://pedro.org.au/) | A link to the specialist physiotherapy search; optional authorized data import |

Availability and coverage vary by source. The digest reports incomplete coverage rather than inventing missing publications or abstracts.

## По-русски

**DailyScienceDigest — бесплатный научный дайджест в браузере.**

[Открыть приложение](https://daanleig.github.io/DailyScienceDigest/)

Подборка исследований за последние семь дней по пяти направлениям: медицина, точные науки, гуманитарные науки, сельское хозяйство и океанология. В карточках доступны сведения о публикациях, аннотации при наличии, ссылки на оригиналы и сохранение в закладки.

Интерфейс поддерживает 13 языков, включая русский и иврит. Заголовки и аннотации остаются на языке исходных данных. Автоматический перевод отключён. Регистрация не нужна.

Закладки хранятся на твоём устройстве в данных браузера. Автоматического срока удаления нет; для независимой копии используй экспорт на странице закладок.

## Run locally

Node.js 22 is used by the publication workflow.

```bash
npm ci
npm test
npm run dev
```

Open `http://localhost:5173/`. ES modules and the JSON snapshot require HTTP; opening the HTML file directly with `file://` is unsupported.

```bash
npm run collect
npm run build
npm run preview
```

`npm run collect` makes network requests to scientific sources. The published app reads the existing `data.json` snapshot. `dist/` is the static site produced by the build.

## Implementation and maintenance

- `src/sources.mjs`: publication collection and source status.
- `src/digest-core.mjs`: date filtering, categories, normalization and deduplication.
- `src/storage.mjs`: local cache and bookmark storage.
- `src/i18n.mjs`: interface translations.
- `script.js`: the current browser interface.
- `scripts/collect.mjs`: daily snapshot generation.
- `.github/workflows/digest-pages.yml`: collection, checks and GitHub Pages publication.

The experimental `src/translation.mjs` file remains in the repository but is not imported by the current application. Older technical documents may describe experimental translation features that are disabled in this release.

The user-tested application snapshot is preserved at [`backup/stable-no-translation-2026-12-24`](https://github.com/DaAnLeIg/DailyScienceDigest/tree/backup/stable-no-translation-2026-12-24), commit `4c1b882e1a1ec68c508d1489a4c8cf375700d4c7`.

The repository is public. Publication metadata and abstracts retain their original source rights.
