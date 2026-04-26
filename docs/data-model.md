# Data Model

## ER Diagram

```mermaid
erDiagram
  ATHLETES ||--o{ SUBSCRIPTIONS : has
  ATHLETES ||--o{ BOOKINGS : makes
  ATHLETES ||--o{ VISITS : logs
  COACHES ||--o{ COACH_SCHEDULE : owns
  COACHES ||--o{ WORKOUTS : leads
  WORKOUTS ||--o{ BOOKINGS : contains
  WORKOUTS ||--o{ VISITS : relates
  SUBSCRIPTIONS ||--o{ PAYMENTS : paid_by

  ATHLETES {
    int id PK
    text name
    text status_code
    text join_date
  }

  COACHES {
    int id PK
    text name
    text specialty
    real rating
  }

  COACH_SCHEDULE {
    int id PK
    int coach_id FK
    int day_of_week
    text start_time
    text end_time
  }

  WORKOUTS {
    int id PK
    text class_name
    int coach_id FK
    text starts_at
    text ends_at
    int capacity
    text type_code
    text intensity_code
  }

  BOOKINGS {
    int id PK
    int athlete_id FK
    int workout_id FK
    text status_code
    text reminder_method_code
    text reminder_offset_code
    text created_at
  }

  SUBSCRIPTIONS {
    int id PK
    int athlete_id FK
    text plan_code
    text start_date
    text end_date
    text status_code
    text created_at
  }

  PAYMENTS {
    int id PK
    int subscription_id FK
    int amount_cents
    text paid_at
    text payment_type_code
  }

  VISITS {
    int id PK
    int athlete_id FK
    int workout_id FK
    text visited_at
    text kind
  }
```

## Reference Tables

Окремо є довідники:

- `membership_plans`
- `payment_types`
- `athlete_statuses`
- `workout_types`
- `workout_intensities`
- `booking_statuses`
- `subscription_statuses`
- `reminder_methods`
- `reminder_offsets`

Це дозволяє:

- централізувати допустимі значення
- не тримати “магічні рядки” по всій системі
- контролювати цілісність даних через зовнішні ключі й перевірки

## Business Rules

- атлета не можна записати на тренування двічі
- не можна перевищити `capacity` тренування
- коуча не можна видалити, якщо на нього вже прив'язані тренування
- тренування не можна видалити, якщо вже є залежні бронювання або візити
- продовження абонемента створює і новий subscription, і payment
