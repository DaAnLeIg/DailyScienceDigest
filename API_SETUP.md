# API и перевод

По умолчанию сборщик использует публичные интерфейсы Europe PMC, PubMed, OpenAlex (доступ зависит от действующей квоты), Crossref, DOAJ, bioRxiv, medRxiv и arXiv. Запросы выполняет Node.js, не браузер посетителя. Каждый источник имеет независимый статус, пагинацию и ограничение запросов.

## Переменные окружения

В PowerShell пример: `$env:CONTACT_EMAIL = "your-real-email@example.com"`. Не добавляй настоящий email, API-ключи или токены в `config.js`, `data.json` и экспортируемый код.

| Переменная | Назначение |
|---|---|
| `CONTACT_EMAIL` / `UNPAYWALL_EMAIL` | Контакт для Unpaywall; без него проверка пропускается с явным статусом. |
| `OPENALEX_API_KEY` | Собственный ключ OpenAlex при необходимости. |
| `NCBI_API_KEY` | Опциональный ключ NCBI. |
| `SOURCE_MAX_PAGES` | Бюджет страниц по источнику, по умолчанию 12, максимум 100; конкретные адаптеры распределяют его между запросами. |
| `UNPAYWALL_LIMIT` | До 100 проверок по умолчанию, максимум 1000 за запуск. |
| `TRIAL_LIMIT` | До 25 NCT по умолчанию, максимум 100. |
| `PEDRO_RECORDS_FILE` | Путь к разрешённому JSON-экспорту с записями нормализуемой схемы. Автоматического извлечения защищённых или ограниченных страниц нет. |
| `LIBRETRANSLATE_URL` | Полный адрес сервиса `/translate`; для публичного сервера HTTPS. |
| `LIBRETRANSLATE_API_KEY` | Ключ при необходимости; только серверный секрет. |
| `TRANSLATE_LANGUAGES` | Целевые языки через запятую (по умолчанию все 13). |
| `TRANSLATION_BUDGET` | Максимум вызовов за сбор, по умолчанию 1000, верхняя граница 50000; дополнительно лимит времени 12 минут. |

Пример короткого тестового сбора в PowerShell: `$env:SOURCE_MAX_PAGES = "1"; npm run collect`.

## Перевод: три уровня

1. Готовые переводы в JSON, если сервис настроен на этапе сборки.
2. Встроенные Chromium `Translator` и `LanguageDetector`, если конкретный браузер и языковая пара поддерживаются. Для скачивания модели может потребоваться подтверждение/нажатие «Enable translation»; перевод не мгновенный и не гарантирован на всех устройствах.
3. Если встроенный перевод недоступен, опциональный совместимый LibreTranslate endpoint из `config.js` с CORS, без секретного API-ключа в клиенте. На странице статус отличается от оригинала, переведённые заголовки и аннотации кешируются.

Оптимальный бесплатный с точки зрения лицензии вариант для полного контроля — собственный экземпляр [LibreTranslate](https://docs.libretranslate.com/), например локальный Docker:

```bash
docker run --rm -p 5000:5000 libretranslate/libretranslate
```

Для предварительной трансляции при локальном тесте: `$env:LIBRETRANSLATE_URL = "http://localhost:5000/translate"`; затем `npm run collect`. Программное обеспечение бесплатное, но хостинг, ресурсы машины, языковые модели, время и трафик могут иметь стоимость. Для GitHub Actions нужен сетевой HTTPS endpoint, доступный runner. Проверь `/languages` на наличие всех нужных пар; модельный перевод на иврит и другие языки может требовать отдельной настройки. Не следует отправлять ключи в публичный JS. Для большой ленты автообновление и перевод ограничиваются квотами; настрой переводчик и язык/приоритеты перед публичной эксплуатацией.

## Документация баз

- [NCBI E-utilities](https://www.ncbi.nlm.nih.gov/books/NBK25501/)
- [Europe PMC REST](https://europepmc.org/RestfulWebService)
- [OpenAlex API](https://docs.openalex.org/)
- [Crossref REST API](https://www.crossref.org/documentation/retrieve-metadata/rest-api/)
- [DOAJ API](https://doaj.org/api/docs)
- [bioRxiv / medRxiv API](https://api.biorxiv.org/)
- [arXiv API](https://info.arxiv.org/help/api/index.html)
- [Unpaywall API](https://unpaywall.org/products/api)
- [PEDro search](https://search.pedro.org.au/advanced-search)
- [ClinicalTrials API](https://clinicaltrials.gov/data-api/api)
- [Chrome Translator API](https://developer.chrome.com/docs/ai/translator-api)

Ключи и email не предоставлялись при проверке архива. Прямой Unpaywall и авторизованный импорт PEDro не проверялись с живыми учётными данными.
