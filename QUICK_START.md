# Быстрый старт Daily Science Digest

## 🚀 Локальное тестирование

1. **Откройте test-local.html** в браузере для проверки IndexedDB
2. **Запустите локальный сервер**:
   ```bash
   npm run dev
   ```
3. **Откройте http://localhost:5173** для тестирования приложения

## ☁️ Развертывание в Cloudflare

### Шаг 1: Установка
```bash
npm install -g wrangler
wrangler login
```

### Шаг 2: Создание KV
```bash
wrangler kv:namespace create "KV"
```
Скопируйте ID и вставьте в `wrangler.toml`

### Шаг 3: Развертывание
```bash
wrangler deploy
```

### Шаг 4: Обновление URL
В `script.js` замените:
```javascript
const r = await fetch('/api/digest.json', { cache: 'no-store' });
```
на:
```javascript
const r = await fetch('https://your-worker.your-subdomain.workers.dev/api/digest.json', { cache: 'no-store' });
```

## 📊 Как это работает

1. **Первая загрузка**: Worker собирает статьи из 3 источников (~2-3 сек)
2. **Повторные загрузки**: Данные берутся из KV (~100-200мс)
3. **Локальный кэш**: IndexedDB показывает мгновенно
4. **Автообновление**: Каждые 48 часов данные обновляются

## 🔧 Настройки

- **TTL**: 48 часов (настраивается в Worker)
- **Источники**: OpenAlex, Crossref, EuropePMC
- **Fallback**: data.json для офлайн режима
- **Кэш**: IndexedDB + Cloudflare KV

## 🐛 Отладка

- **Worker логи**: `wrangler tail`
- **KV данные**: `wrangler kv:key list --binding KV`
- **Локальный тест**: test-local.html
- **API тест**: `curl https://your-worker.workers.dev/api/digest.json`
