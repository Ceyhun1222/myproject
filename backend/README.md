# SIMA Pay — бэкенд профиля (C# / ASP.NET Core / MongoDB)

REST API для профилей пользователей: имя, фамилия, email, телефон. Проект собран
на последней стабильной версии .NET (11.0), C#, с хранением в MongoDB.

## Требования

- .NET SDK 11 (`dotnet --version` → 11.0.x)
- MongoDB 8.x, запущенная локально (служба `MongoDB` на `localhost:27017`)

## Запуск

```bash
cd backend/SimaPay.Api
dotnet run
```

По умолчанию сервис слушает порт из `Properties/launchSettings.json`
(`http://localhost:5282`). Порт можно переопределить:

```bash
ASPNETCORE_URLS=http://localhost:5080 dotnet run
```

## Конфигурация

Строка подключения и имя базы берутся из конфигурации или переменных окружения —
в коде их нет:

| Переменная | Назначение | По умолчанию |
|---|---|---|
| `Mongo__ConnectionString` / `MONGO_CONNECTION_STRING` | строка подключения MongoDB | `mongodb://localhost:27017` |
| `Mongo__Database` / `MONGO_DATABASE` | имя базы | `simapay` |

В `appsettings.json` заданы те же значения для локальной разработки.

## API

| Метод | Путь | Что делает | Коды |
|---|---|---|---|
| POST | `/api/profiles` | создать профиль | 201, 400, 409 |
| GET | `/api/profiles/{id}` | профиль по id | 200, 400, 404 |
| GET | `/api/profiles` | список профилей | 200 |
| PUT | `/api/profiles/{id}` | обновить профиль | 200, 400, 404, 409 |
| DELETE | `/api/profiles/{id}` | удалить профиль | 204, 400, 404 |
| GET | `/health` | проверка MongoDB | 200, 503 |

### Поля профиля

`firstName`, `lastName`, `email`, `phone` — обязательны при создании.
Сервер нормализует данные: email в нижний регистр, телефон в E.164
(`+994501234567`), имена — с заглавной буквы. Email и телефон уникальны
(индексы `ux_email`, `ux_phone` в MongoDB).

### Пример

```bash
curl -X POST http://localhost:5282/api/profiles \
  -H "Content-Type: application/json; charset=utf-8" \
  -d '{"firstName":"Əli","lastName":"Məmmədov","email":"ali@example.com","phone":"+994501234567"}'
```

Ответ `201`:

```json
{
  "id": "6b211c29bb130d414205454a",
  "firstName": "Əli",
  "lastName": "Məmmədov",
  "email": "ali@example.com",
  "phone": "+994501234567",
  "createdAt": "2026-12-15T10:53:29.307Z",
  "updatedAt": "2026-12-15T10:53:29.307Z"
}
```

Ошибки валидации возвращают `400` с разбивкой по полям:

```json
{
  "message": "Validation failed",
  "errors": {
    "email": "Email format is invalid.",
    "phone": "Phone must be in E.164 format, e.g. +994501234567."
  }
}
```

Дубликат email или телефона — `409` с указанием поля.

## Структура

```
backend/SimaPay.Api/
├── Program.cs                 # хостинг, DI, /health, индексы при старте
├── Models/Profile.cs          # модель MongoDB
├── Contracts/                 # DTO запроса/ответа
├── Services/ProfileService.cs # CRUD через MongoDB.Driver
├── Validation/                # проверка и нормализация полей
└── Controllers/ProfilesController.cs
```

## Ограничения текущей версии

- Нет аутентификации: любой клиент может читать и менять профили.
- Нет привязки карт к профилю и пагинации списка.
- Строка подключения без TLS — для локальной разработки; в проде задайте
  `mongodb+srv://...` через переменную окружения.
