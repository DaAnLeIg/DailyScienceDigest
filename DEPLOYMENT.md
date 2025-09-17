# Развертывание Daily Science Digest

## Архитектура

1. **Cloudflare Worker** - собирает статьи раз в день, сохраняет в KV на 48 часов
2. **IndexedDB** - локальный кэш для мгновенного отображения
3. **Fallback** - data.json для офлайн режима

## Настройка Cloudflare Worker

### 1. Установка Wrangler

```bash
npm install -g wrangler
```

### 2. Авторизация

```bash
wrangler login
```

### 3. Создание KV namespace

```bash
wrangler kv:namespace create "KV"
```

Скопируйте полученный ID и вставьте в `wrangler.toml`:

```toml
[[kv_namespaces]]
binding = "KV"
id = "your-kv-namespace-id-here"
```

### 4. Развертывание Worker

```bash
wrangler deploy
```

### 5. (Опционально) Настройка Cron

Раскомментируйте в `wrangler.toml`:

```toml
[[triggers]]
crons = ["0 3 * * *"]
```

## Настройка клиента

### 1. Обновите URL API

В `script.js` измените URL на ваш Worker:

```javascript
const r = await fetch('https://your-worker.your-subdomain.workers.dev/api/digest.json', { cache: 'no-store' });
```

### 2. Настройка CORS

Worker уже настроен на CORS для всех доменов. Если нужны ограничения, измените в `src/worker.js`:

```javascript
"access-control-allow-origin": "https://yourdomain.com",
```

## Логика работы

### Серверная часть (Worker)
- Раз в день собирает статьи из OpenAlex/Crossref/EuropePMC
- Сохраняет в KV с TTL 48 часов
- Отдает по `/api/digest.json` ближайший актуальный дайджест

### Клиентская часть
1. **Мгновенное отображение**: показывает кэш из IndexedDB (если не старше 48ч)
2. **Фоновое обновление**: запрашивает свежий дайджест с сервера
3. **Обновление кэша**: если пришел новый `generatedAt`, обновляет IndexedDB
4. **Fallback**: если ничего нет, загружает `data.json`

## Мониторинг

### Проверка Worker
```bash
wrangler tail
```

### Проверка KV
```bash
wrangler kv:key list --binding KV
```

### Проверка API
```bash
curl https://your-worker.your-subdomain.workers.dev/api/digest.json
```

## Производительность

- **Первая загрузка**: ~2-3 секунды (сборка дайджеста)
- **Повторные загрузки**: ~100-200мс (из KV)
- **Локальный кэш**: мгновенно (из IndexedDB)
- **TTL**: 48 часов для свежести данных

## Безопасность

- Worker не требует API ключей для базовых источников
- CORS настроен для безопасного доступа
- KV автоматически очищается через 48 часов
- Локальный кэш контролируется браузером
