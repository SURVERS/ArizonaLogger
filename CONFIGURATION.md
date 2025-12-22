# Arizona Logger - Конфигурация

## Быстрый старт

### Backend

1. Скопируйте файл `.env.example` в `.env`:
```bash
cd backend
cp .env.example .env
```

2. Отредактируйте `.env` файл:

**Для локальной разработки (Test):**
```env
SERVER_TYPE=test
PRODUCTION_IP=91.201.41.66
```

**Для продакшена (Production):**
```env
SERVER_TYPE=production
PRODUCTION_IP=91.201.41.66
```

**Для продакшена с доменом:**
```env
SERVER_TYPE=production
PRODUCTION_DOMAIN=api.example.com
```

3. Запустите сервер:
```bash
go run main.go
```

### Frontend

1. Скопируйте файл `.env.example` в `.env`:
```bash
cd frontend
cp .env.example .env
```

2. Отредактируйте `.env` файл:

**Для локальной разработки (Test):**
```env
VITE_ENV=test
VITE_BACKEND_URL_TEST=http://localhost:8080
VITE_BACKEND_URL_PRODUCTION=http://91.201.41.66:8080
```

**Для продакшена (Production):**
```env
VITE_ENV=production
VITE_BACKEND_URL_TEST=http://localhost:8080
VITE_BACKEND_URL_PRODUCTION=http://91.201.41.66:8080
```

**Для продакшена с доменом:**
```env
VITE_ENV=production
VITE_BACKEND_URL_PRODUCTION=http://api.example.com:8080
```

3. Запустите фронтенд:
```bash
npm run dev
```

## Переменные окружения

### Backend (.env)

| Переменная | Описание | Значение по умолчанию |
|------------|----------|----------------------|
| `SERVER_TYPE` | Тип сервера: `test` или `production` | `test` |
| `SERVER_HOST` | IP адрес для прослушивания | `0.0.0.0` |
| `SERVER_PORT` | Порт сервера | `8080` |
| `PRODUCTION_IP` | IP адрес для продакшена | `91.201.41.66` |
| `PRODUCTION_DOMAIN` | Домен для продакшена (опционально) | `` |
| `DB_HOST` | Хост базы данных | `localhost` |
| `DB_PORT` | Порт базы данных | `5432` |
| `DB_USER` | Пользователь БД | `postgres` |
| `DB_PASSWORD` | Пароль БД | `123123` |
| `DB_NAME` | Имя базы данных | `arizonalogger_db` |
| `JWT_SECRET` | Секретный ключ для JWT | `arizona-logger-super-secret-key-2025` |
| `CORS_ORIGIN` | Разрешенные origins для CORS | `*` |

### Frontend (.env)

| Переменная | Описание | Значение по умолчанию |
|------------|----------|----------------------|
| `VITE_ENV` | Окружение: `test` или `production` | `test` |
| `VITE_BACKEND_URL_TEST` | URL backend для test режима | `http://localhost:8080` |
| `VITE_BACKEND_URL_PRODUCTION` | URL backend для production режима | `http://91.201.41.66:8080` |

## Примеры настройки

### Сценарий 1: Локальная разработка

**Backend (.env):**
```env
SERVER_TYPE=test
```

**Frontend (.env):**
```env
VITE_ENV=test
```

Результат:
- Backend: `http://localhost:8080`
- Frontend обращается к: `http://localhost:8080`

### Сценарий 2: Продакшен на VDS с IP

**Backend (.env):**
```env
SERVER_TYPE=production
PRODUCTION_IP=91.201.41.66
```

**Frontend (.env):**
```env
VITE_ENV=production
VITE_BACKEND_URL_PRODUCTION=http://91.201.41.66:8080
```

Результат:
- Backend: `http://91.201.41.66:8080`
- Frontend обращается к: `http://91.201.41.66:8080`

### Сценарий 3: Продакшен с доменом

**Backend (.env):**
```env
SERVER_TYPE=production
PRODUCTION_DOMAIN=api.arizonalogger.com
```

**Frontend (.env):**
```env
VITE_ENV=production
VITE_BACKEND_URL_PRODUCTION=http://api.arizonalogger.com:8080
```

Результат:
- Backend: `http://api.arizonalogger.com:8080`
- Frontend обращается к: `http://api.arizonalogger.com:8080`

### Сценарий 4: Смешанный режим (тестирование production API локально)

**Backend (.env):**
```env
SERVER_TYPE=production
PRODUCTION_IP=91.201.41.66
```

**Frontend (.env):**
```env
VITE_ENV=test
VITE_BACKEND_URL_TEST=http://91.201.41.66:8080
```

Результат:
- Backend: `http://91.201.41.66:8080`
- Frontend (в test режиме) обращается к production API

## Важные замечания

1. **Никогда не коммитьте .env файлы в Git!** Они уже добавлены в `.gitignore`
2. После изменения `.env` необходимо перезапустить серверы
3. Frontend читает переменные окружения только при сборке (build time)
4. Backend читает переменные окружения при запуске (runtime)
5. Для production сборки frontend используйте: `npm run build`

## Проверка конфигурации

**Backend:**
При запуске сервер выведет красивую табличку с текущей конфигурацией:
```
╔════════════════════════════════════════════════════════╗
║          Arizona Logger - Backend Server              ║
╠════════════════════════════════════════════════════════╣
║ Mode:       test                                       ║
║ Listening:  0.0.0.0:8080                              ║
║ Public URL: http://localhost:8080                     ║
║ Database:   arizonalogger_db                          ║
╚════════════════════════════════════════════════════════╝
```

**Frontend:**
Откройте консоль браузера (F12) и увидите:
```
🔧 Arizona Logger - Frontend Config
📍 Environment: test
🌐 API URL: http://localhost:8080
```
