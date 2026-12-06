# REST API Дошки оголошень

REST API для дошки оголошень з JWT-автентифікацією, авторизацією та контролем доступу. Реалізовано в рамках курсового завдання магістратури.

## Загальний опис

Чистий JSON API без рендерингу HTML. Бекенд обслуговує клієнтів (React-застосунки, мобільні додатки тощо) через HTTP-запити.

Користувачі можуть публікувати, редагувати та видаляти власні оголошення, додаючи до них фото. Анонімні відвідувачі бачать список оголошень і можуть переглядати деталі. Для створення оголошення потрібна реєстрація. Редагувати та видаляти можна лише власні оголошення.

Автентифікація — JWT з refresh токенами. Access token: 15 хвилин, refresh token: 7 днів. Token rotation для refresh токенів.

Застосунок підготовлений до production: безпечні HTTP-заголовки (helmet), CORS, rate limiting на auth-маршрути, структуроване логування (pino), зберігання фото в Cloudinary та тести (Vitest).

## Технологічний стек

| Технологія                     | Опис                                   |
| ------------------------------ | -------------------------------------- |
| Node.js                        | Середовище виконання                   |
| Express 5                      | Веб-фреймворк                          |
| Prisma 7                       | ORM для бази даних (PostgreSQL)        |
| Zod                            | Валідація вхідних даних                |
| bcrypt                         | Хешування паролів                      |
| jsonwebtoken                   | JWT-автентифікація                     |
| @asteasolutions/zod-to-openapi | Генерація OpenAPI документації         |
| swagger-ui-express             | Swagger UI                             |
| helmet                         | Безпечні HTTP-заголовки                |
| cors                           | Обмеження джерел запитів (CORS)        |
| express-rate-limit             | Обмеження кількості запитів            |
| pino, pino-http, pino-pretty   | Логування HTTP-запитів та подій        |
| multer                         | Приймання файлів (multipart/form-data) |
| cloudinary                     | Зберігання фото оголошень              |
| Vitest, supertest              | Тестування                             |
| dotenv                         | Змінні середовища                      |

## Встановлення

1. Встановіть залежності:

```bash
npm install
```

2. Створіть файл конфігурації та заповніть його своїми значеннями:

```bash
cp .env.example .env
```

3. Застосуйте міграції до основної бази:

```bash
npm run prisma:migrate
```

4. Запустіть проєкт:

```bash
npm run dev
```

## Змінні оточення

| Змінна                  | Опис                                                             |
| ----------------------- | ---------------------------------------------------------------- |
| `DATABASE_URL`          | Рядок підключення до PostgreSQL                                  |
| `JWT_SECRET`            | Секрет для підпису JWT                                           |
| `PORT`                  | Порт сервера (за замовчуванням 3000)                             |
| `ALLOWED_ORIGINS`       | Дозволені для CORS origins через кому                            |
| `CLOUDINARY_CLOUD_NAME` | Назва cloud у Cloudinary                                         |
| `CLOUDINARY_API_KEY`    | API key Cloudinary                                               |
| `CLOUDINARY_API_SECRET` | API secret Cloudinary                                            |
| `TEST_DATABASE_URL`     | Окрема база для тестів (тести очищають її перед кожним запуском) |
| `TEST_JWT_SECRET`       | Секрет JWT для тестів                                            |
| `NODE_ENV`              | Необов'язкова: `production` — JSON-логи, інакше — pino-pretty    |

`.env` не комітиться — шаблон без реальних значень лежить у `.env.example`.

## Маршрути

### Auth

| Метод | Шлях             | Опис                          | Auth |
| ----- | ---------------- | ----------------------------- | ---- |
| POST  | `/auth/register` | Реєстрація користувача        | Ні   |
| POST  | `/auth/login`    | Вхід користувача              | Ні   |
| POST  | `/auth/refresh`  | Оновлення токенів             | Ні   |
| POST  | `/auth/logout`   | Вихід                         | Так  |
| GET   | `/auth/me`       | Профіль поточного користувача | Так  |

### Оголошення

| Метод  | Шлях                 | Опис                                      | Auth |
| ------ | -------------------- | ----------------------------------------- | ---- |
| GET    | `/announcements`     | Список з пагінацією, пошуком, сортуванням | Ні   |
| GET    | `/announcements/:id` | Деталі оголошення                         | Ні   |
| POST   | `/announcements`     | Створення оголошення (з фото або без)     | Так  |
| PATCH  | `/announcements/:id` | Часткове оновлення (власне)               | Так  |
| DELETE | `/announcements/:id` | Видалення (власне)                        | Так  |

Захищені маршрути (Auth: Так) потребують заголовка `Authorization: Bearer <accessToken>`.

## Параметри запитів

### GET /announcements

| Параметр | Тип   | Опис                                            |
| -------- | ----- | ----------------------------------------------- |
| `search` | query | Пошук по назві (нечутливий до регістру)         |
| `sort`   | query | `newest` (за замовчуванням) або `oldest`        |
| `page`   | query | Номер сторінки (число > 0), 10 записів/сторінка |

### POST /auth/register

| Поле       | Вимоги                                  |
| ---------- | --------------------------------------- |
| `username` | рядок, обов'язковий, 3–30 символів      |
| `email`    | email, обов'язковий                     |
| `password` | рядок, обов'язковий, мінімум 6 символів |
| `name`     | рядок, обов'язковий, мінімум 2 символи  |

### POST /auth/login

| Поле       | Вимоги              |
| ---------- | ------------------- |
| `username` | рядок, обов'язковий |
| `password` | рядок, обов'язковий |

### POST /auth/refresh

| Поле           | Вимоги              |
| -------------- | ------------------- |
| `refreshToken` | рядок, обов'язковий |

### POST /announcements

Приймає `multipart/form-data` (для запиту з фото) або `application/json` (без фото).

| Поле          | Вимоги                                                 |
| ------------- | ------------------------------------------------------ |
| `title`       | рядок, обов'язковий, 5–50 символів                     |
| `description` | рядок, обов'язковий, мінімум 10 символів               |
| `price`       | число, обов'язкове, > 0                                |
| `category`    | рядок, обов'язковий: `sale`, `service`, `job`, `other` |
| `photo`       | файл, необов'язковий: jpg, jpeg, png або webp, до 5 МБ |

PATCH використовує ті ж правила, але всі поля опціональні. Хоча б одне поле або фото має бути присутнє.

Приклад запиту з фото:

```bash
curl -X POST http://localhost:3000/announcements \
  -H "Authorization: Bearer <accessToken>" \
  -F title="Продам велосипед" \
  -F description="Trek у відмінному стані, розмір рами L" \
  -F price=8500 \
  -F category=sale \
  -F photo=@bike.jpg
```

## Фото оголошень

1. Multer тимчасово зберігає файл з поля `photo` у директорії `uploads/`.
2. Файл завантажується в Cloudinary (папка `announcements`), у базі зберігається лише повернутий URL у полі `imageUrl`.
3. Тимчасовий файл видаляється з диску в будь-якому разі — після успішного завантаження, при помилці валідації, при відмові в доступі тощо.
4. При заміні фото через PATCH або видаленні оголошення старе фото видаляється з Cloudinary.

Поле `imageUrl` необов'язкове: оголошення без фото має `imageUrl: null`. Файл невідповідного типу, завеликий файл або файл, що не є зображенням, повертає 400.

## Безпека

- **Helmet** — безпечні HTTP-заголовки для всіх маршрутів.
- **CORS** — дозволені лише origins з `ALLOWED_ORIGINS`. Запит з іншого origin отримує `403 Not allowed by CORS`. Запити без заголовка `Origin` (curl, Postman, тести) дозволені.
- **Rate limiting** — на всі маршрути `/auth`: не більше 10 запитів з однієї IP за 15 хвилин, далі `429 Too many requests, please try again later`. У тестах (`NODE_ENV=test`) ліміт вимкнено.

## Логування

Логер ініціалізується один раз у `src/logger.ts` (pino) і імпортується звідти.

- Кожен HTTP-запит логується автоматично через `pino-http`.
- Окремо логуються події: реєстрація, вхід, створення оголошення, завантаження та видалення фото, помилки.
- Заголовки `Authorization` і `Cookie` приховуються в логах.
- У розробці логи форматуються через `pino-pretty`, у production (`NODE_ENV=production`) пишуться як JSON, у тестах вимкнені.

## Тестування

Тести написані на Vitest і працюють з окремою тестовою базою (`TEST_DATABASE_URL`), яка очищається перед кожним тестом.

1. Створіть тестову базу (приклад для Postgres у Docker):

```bash
docker exec <container> createdb -U <user> announcements_test
```

2. Застосуйте до неї міграції:

```bash
npm run db:migrate:test
```

3. Запустіть тести:

```bash
npm test
```

Що покрито тестами:

- `tests/auth.test.ts` — integration-тести через supertest:
  - `POST /auth/register` — 201 при валідних даних (пароль захешований, у відповіді немає `password`), 409 при зайнятому username, 422 при невалідних даних;
  - `POST /auth/login` — токени при правильних даних, 401 при невірному паролі та для неіснуючого користувача.
- `tests/createTokens.test.ts` — функція `createTokens`: вміст і строк дії токенів, збереження refresh токена в базі, заміна старого токена, помилка для неіснуючого користувача.

## Структура проєкту

```
hw-announcements/
├── prisma/
│   ├── migrations/
│   │   ├── 20261129233408_add_schemas/
│   │   ├── 20261206021711_add_announcement_image_url/
│   │   └── migration_lock.toml
│   ├── client.ts
│   └── schema.prisma
├── scripts/
│   └── migrate-test.ts                   # міграції для тестової бази
├── src/
│   ├── constants/
│   │   └── time.ts                       # час життя access / refresh токенів
│   ├── controllers/
│   │   ├── announcements.controller.ts
│   │   └── auth.controller.ts
│   ├── middleware/
│   │   ├── authenticate.ts               # перевірка Bearer токена → req.user
│   │   ├── upload.ts                     # multer + видалення тимчасових файлів
│   │   └── validate.ts                   # validateBody / validateParams / validateQuery
│   ├── routes/
│   │   ├── announcements.routes.ts
│   │   └── auth.routes.ts
│   ├── services/
│   │   └── auth.ts                       # створення та перевірка JWT, token rotation
│   ├── utils/
│   │   ├── cloudinary.ts                 # налаштування Cloudinary
│   │   ├── deletePhoto.ts                # видалення фото з Cloudinary
│   │   ├── ratelimits.ts                 # rate limiter для auth-маршрутів
│   │   └── uploadPhoto.ts                # завантаження фото в Cloudinary
│   ├── validators/
│   │   ├── announcements.validator.ts    # Zod-схеми + OpenAPI-документація маршрутів
│   │   └── auth.validator.ts
│   ├── logger.ts                         # pino-логер
│   └── openapi.ts
├── tests/
│   ├── helpers/
│   │   └── db.ts                         # очищення тестової бази
│   ├── auth.test.ts
│   ├── createTokens.test.ts
│   └── setup.ts
├── uploads/                              # тимчасові файли multer (вміст не комітиться)
├── .env.example
├── .gitignore
├── .prettierrc.json
├── app.ts                                # Express-застосунок (middleware, маршрути)
├── index.ts                              # точка входу: запуск сервера
├── package.json
├── prisma.config.ts
├── README.md
├── tsconfig.json
└── vitest.config.ts
```

## Доступні скрипти

| Команда                   | Опис                                   |
| ------------------------- | -------------------------------------- |
| `npm run dev`             | Запуск з hot reload (`tsx --watch`)    |
| `npm start`               | Запуск сервера                         |
| `npm test`                | Запуск тестів (Vitest)                 |
| `npm run test:watch`      | Тести в режимі спостереження           |
| `npm run prisma:migrate`  | Створення та застосування міграцій     |
| `npm run prisma:generate` | Генерація Prisma Client                |
| `npm run prisma:studio`   | Prisma Studio                          |
| `npm run db:migrate:test` | Застосування міграцій до тестової бази |

## Документація API

Swagger UI доступний за адресою: http://localhost:3000/api-docs

Маршрути з фото (`POST /announcements`, `PATCH /announcements/:id`) задокументовані з `multipart/form-data` — у Swagger UI можна вибрати файл і надіслати запит. Для цього `http://localhost:3000` має бути в `ALLOWED_ORIGINS`.

## Prisma schema

Три моделі: `User`, `RefreshToken`, `Announcement`.

- `User` — `username` (унікальний), хешований `password`, `email` (унікальний), `name`, `createdAt`
- `RefreshToken` — `token` (унікальний), `expiresAt`, зв'язок з `User`
- `Announcement` — `title`, `description`, `price`, `category` (`sale` / `service` / `job` / `other`), `imageUrl` (необов'язкове), зв'язок з `User`, `createdAt`, `updatedAt`

## Ліцензія

ISC
