# FitManager

![CI](https://github.com/vadym-mykhalchuk/fitmanager/actions/workflows/ci.yml/badge.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![SQLite](https://img.shields.io/badge/SQLite-Local-003B57?logo=sqlite&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)

**EN:** Local full-stack admin system for a fitness club (athletes, coaches, workout schedules, capacity-checked bookings, memberships, payments, CSV export). Built with **React 19 + Vite + React Router**, **Express + TypeScript**, **SQLite**, and **Vitest** (16 automated backend/frontend tests, layered `routes -> services -> repositories` architecture).

## Screenshots

| Dashboard | Athletes |
|---|---|
| ![FitManager dashboard](docs/screenshots/dashboard.png) | ![FitManager athletes](docs/screenshots/athletes.png) |
| **Workout Schedule** | **Coaches** |
| ![FitManager schedule](docs/screenshots/schedule.png) | ![FitManager coaches](docs/screenshots/coaches.png) |

---

FitManager - локальна інформаційна система для адміністрування фітнес-клубу. Застосунок веде атлетів, коучів, тренування, бронювання, абонементи, оплати й відвідування в одному інтерфейсі.

Проєкт побудований як повний full-stack застосунок:

- frontend: `React 19 + Vite + React Router`
- backend: `Express + TypeScript`
- database: `SQLite`

## Призначення

Система закриває типові задачі адміністратора клубу:

- перегляд поточного стану клубу на dashboard
- ведення бази атлетів і їхніх абонементів
- створення та редагування тренувань
- запис атлетів на тренування з перевіркою місткості
- ведення коучів і їхнього тижневого розкладу
- перегляд історії оплат
- експорт даних у `CSV`

## Межі системи

Це свідомо локальна single-admin система. У поточній версії:

- немає авторизації та ролей
- немає хмарної БД
- немає реальної доставки нагадувань
- немає мобільного застосунку

Нагадування зберігаються в БД як параметри запису, але окремий сервіс відправки повідомлень не реалізований.

## Основні можливості

- `Dashboard`: KPI клубу, останні check-in, найближчі тренування, графік активності
- `Athletes`: список атлетів, пошук, статус, абонементи, історія оплат і відвідувань
- `Schedule`: список тренувань, фільтри за типом, direct URL для модальних карток, бронювання
- `Coaches`: список коучів, профілі, розклад, рейтинг, зв'язок із тренуваннями
- `Finances`: історія оплат
- `Settings`: службові налаштування клубу та CSV-експорт

## Архітектура

Коротко:

- `src/app/router.tsx` піднімає data router з route-scoped loaders
- `src/features/*` містить feature-модулі сторінок
- `server/app.ts` збирає Express-застосунок
- `server/routes/*` відповідає за HTTP-шар
- `server/services/*` містить бізнес-логіку
- `server/repositories/*` працює з SQLite

Детальніше:

- [Архітектура](docs/architecture.md)
- [Модель даних](docs/data-model.md)
- [Сценарій демонстрації](docs/demo-script.md)
- [FAQ для захисту](docs/defense-faq.md)

## Вимоги

- `Node.js 20+`
- `npm 10+`

## Змінні середовища

Приклад є у [.env.example](.env.example).

Підтримуються:

- `PORT=3001`
- `VITE_API_BASE_URL=`

Для локального dev-сценарію `VITE_API_BASE_URL` можна не задавати: frontend автоматично піде на `localhost:3001`.

## Встановлення

```bash
npm install
```

## Запуск у development

```bash
npm run dev
```

Після цього:

- frontend: `http://localhost:3000`
- API: `http://localhost:3001`

## Запуск демо / production-сценарію

```bash
npm run start
```

Команда збирає frontend і запускає Express, який:

- обслуговує `dist/`
- віддає `/api/*`
- підтримує SPA history fallback для route URL після refresh

## База даних

SQLite створюється автоматично при першому старті. Якщо файла БД немає, сервер:

1. застосовує `server/schema.sql`
2. заповнює стартові довідники з `server/seed.sql`

### Корисні команди для БД

```bash
npm run db:reset
npm run db:seed:demo
npm run db:rebuild:demo
```

## Quality Gates

```bash
npm run lint
npm run test
npm run build
npm run verify
npm audit --omit=dev
```

Що перевіряється:

- TypeScript типи для frontend і server
- ESLint для коду
- backend API smoke/integration тести
- frontend router smoke тести
- production build через Vite
- відсутність відомої `vite`-уразливості в локальному dev server

## Перед здачею

Швидкий чекліст перед архівацією або демонстрацією:

1. видалити з архіву локальні артефакти: `node_modules/`, `dist/`, `server/data/*.sqlite*`
2. на чистій копії виконати `npm install`
3. перескласти демо-дані командою `npm run db:rebuild:demo`
4. прогнати повну перевірку `npm run verify`
5. окремо перевірити залежності `npm audit --omit=dev`
6. запустити демо-сценарій через `npm run start`

## Основні scripts

```bash
npm run dev
npm run start
npm run clean
npm run lint
npm run test
npm run build
npm run verify
```

## Що важливо показати на захисті

- це не статичний макет, а повний full-stack застосунок
- дані реально зберігаються в `SQLite`
- маршрути мають реальні URL і переживають refresh
- дані завантажуються route-scoped, а не всі одразу
- є мінімальний автоматизований тестовий набір
- проєкт має чітко оформлені межі й технічну документацію
