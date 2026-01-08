# Arizona Logger

Современная система мониторинга логов со статистикой продаж/покупок. Создан данный проект специально для "Arizona RP"

![Arizona Logger](https://img.shields.io/badge/Status-Ready-green)
![Go](https://img.shields.io/badge/Go-1.21-blue)
![React](https://img.shields.io/badge/React-18-blue)

## Особенности

- Красивый темный интерфейс (не синий, а настоящий темный!)
- Отображение логов в реальном времени с автообновлением каждые 5 секунд
- Фильтрация логов по дате
- Поиск по никнейму и тексту лога
- Адаптивный дизайн для всех устройств
- REST API для работы с логами

## Структура проекта

```
ArizonaLogger/
├── backend/                  # Go backend с API
│   ├── database/            # Подключение к БД
│   ├── handlers/            # HTTP обработчики
│   ├── migrations/          # SQL миграции
│   └── main.go              # Точка входа
├── frontend/                # React frontend
│   └── src/
│       ├── components/      # React компоненты
│       │   ├── LogViewer.jsx
│       │   └── LogViewer.css
│       ├── App.jsx
│       └── index.css
└── README.md
```

## Быстрый старт

### Предварительные требования

- Go 1.21+
- Node.js 18+
- PostgreSQL 14+

### 1. Настройка базы данных

Создайте базу данных PostgreSQL:

```sql
CREATE DATABASE arizonalogger_db;
```

База данных автоматически создаст таблицу logs при первом запуске backend благодаря миграциям.

### 2. Запуск Backend

Вариант 1 - Через bat файл (Windows):
```bash
start-backend.bat
```

Вариант 2 - Вручную:
```bash
cd backend
go run main.go
```

Backend будет доступен на `http://localhost:8080`

### 3. Запуск Frontend

Вариант 1 - Через bat файл (Windows):
```bash
start-frontend.bat
```

Вариант 2 - Вручную:
```bash
cd frontend
npm install  # только при первом запуске
npm run dev  # запустится с флагом --host
```

Frontend будет доступен на:
- `http://localhost:5173` (локально)
- `http://ваш-ip:5173` (из сети)

## API Endpoints

### GET /api/logs
Получить все логи

**Параметры запроса:**
- `date` (опционально) - Фильтр по дате в формате YYYY-MM-DD

**Пример:**
```bash
# Все логи
curl http://localhost:8080/api/logs

# Логи за конкретную дату
curl http://localhost:8080/api/logs?date=2025-12-19
```

**Ответ:**
```json
[
  {
    "id": 1,
    "nickname": "Survers_NeFam",
    "textlog": "[19:45:10] Kevin_Klemm купил товар",
    "created_at": "2025-12-19T19:45:10Z"
  }
]
```

### POST /createlog
Создать новый лог

**Параметры формы:**
- `message` - Сообщение лога

**Пример:**
```bash
curl -X POST http://localhost:8080/createlog \
  -d "message=[Market]Survers_NeFam(12345): [19:45:10] Kevin_Klemm купил товар"
```

## Функционал интерфейса

### Главный экран
- Отображение всех логов в красивых карточках
- Каждая карточка содержит:
  - Никнейм пользователя с иконкой
  - Время создания лога
  - Текст лога
  - ID лога

### Панель управления
- **Фильтр по дате** - выберите конкретную дату для просмотра логов
- **Поиск** - поиск по никнейму или тексту лога в реальном времени
- **Кнопка обновить** - принудительное обновление логов

### Статистика
- Счетчик общего количества логов

### Автообновление
- Логи автоматически обновляются каждые 5 секунд
- Без перезагрузки страницы

## Дизайн

Интерфейс выполнен в современном темном стиле:
- Основной фон: `#0f0f0f` (темный черный)
- Карточки: `#1a1a1a` (темно-серый)
- Акцентный цвет: `#10b981` (зеленый)
- Плавные анимации и переходы
- Приятная типографика

## Технологии

### Backend
- **Go** - язык программирования
- **Gorilla Mux** - роутинг
- **pgx** - PostgreSQL драйвер
- **golang-migrate** - миграции БД

### Frontend
- **React 18** - UI библиотека
- **Vite** - сборщик и dev сервер
- **Axios** - HTTP клиент
- **date-fns** - работа с датами
- **CSS Variables** - темизация

## Структура базы данных

### Таблица logs

| Колонка | Тип | Описание |
|---------|-----|----------|
| id | SERIAL | Первичный ключ |
| nickname | VARCHAR(100) | Никнейм пользователя |
| textlog | TEXT | Текст лога |
| created_at | TIMESTAMP | Время создания (автоматически) |

## Настройка

### Backend конфигурация

Строка подключения к БД находится в [backend/main.go](backend/main.go:15):

```go
connString := "postgres://postgres:123123@localhost:5432/arizonalogger_db?sslmode=disable"
```

Измените параметры подключения под вашу БД:
- `postgres:123123` - логин:пароль
- `localhost:5432` - хост:порт
- `arizonalogger_db` - имя базы данных

### Frontend конфигурация

URL API находится в [frontend/src/components/LogViewer.jsx](frontend/src/components/LogViewer.jsx):

```javascript
const url = `http://localhost:8080/api/logs`
```

## Разработка

### Backend
```bash
cd backend
go run main.go
```

### Frontend
```bash
cd frontend
npm run dev
```

### Сборка для продакшена

Frontend:
```bash
cd frontend
npm run build
```

Готовые файлы будут в `frontend/dist/`

## Возможности для расширения

- Пагинация логов
- Экспорт логов в CSV/JSON
- Фильтрация по никнейму
- Группировка логов по времени
- Детальная страница лога
- Удаление логов
- Редактирование логов
- Авторизация пользователей
- WebSocket для real-time обновлений

## Лицензия

MIT

## Автор

Arizona Logger - система мониторинга логов для серверов Arizona RP
