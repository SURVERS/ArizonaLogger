# Конфигурация API

## Изменение адреса backend сервера

Чтобы изменить адрес backend сервера, отредактируйте файл `src/config.js`:

```javascript
// API Configuration
export const API_BASE_URL = 'http://91.201.41.66:8080';
```

### Примеры:

**Локальная разработка:**
```javascript
export const API_BASE_URL = 'http://localhost:8080';
```

**Production сервер:**
```javascript
export const API_BASE_URL = 'http://91.201.41.66:8080';
```

**Другой IP:**
```javascript
export const API_BASE_URL = 'http://your-server-ip:8080';
```

После изменения конфига, перезапустите dev server:
```bash
npm run dev
```
