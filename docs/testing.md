# DentalCore Testing

Automated tests use three runners:

- API unit tests: Jest over `api/src/**/*.spec.ts`
- API integration tests: Jest over `api/test/**/*.(e2e|integration).spec.ts`
- Web tests: Vitest over `web/src/**/*.test.ts(x)`
- Browser E2E: Playwright over `e2e/**/*.spec.ts`

## Test Database

The isolated test database is PostgreSQL on Docker Compose:

```bash
docker compose -f docker-compose.test.yml up -d postgres_test
```

Default connection values live in `.env.test.example`:

```text
POSTGRES_HOST=localhost
POSTGRES_PORT=5433
POSTGRES_USERNAME=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DATABASE=dental-core-test
NODE_ENV=test
DENTALCORE_TEST_ENV=true
```

The setup and cleanup scripts refuse to run unless the runtime is marked as test and `POSTGRES_DATABASE` contains `test`.

## Commands

Prepare the test DB, apply migrations, truncate data, and seed deterministic fixtures:

```bash
npm run test:setup
```

Run API unit tests:

```bash
npm --prefix api test -- --runInBand
```

Run API integration tests:

```bash
npm --prefix api run test:e2e
```

Run API coverage:

```bash
npm --prefix api run test:cov
```

Run web checks:

```bash
npm --prefix web run lint
npm --prefix web test
```

Run Playwright:

```bash
npx playwright test
```

Clean the test database and remove the test container:

```bash
npm run test:cleanup
```

Run the full local sequence:

```bash
npm run test:all
```

## Seeded Test Users

All deterministic E2E/integration users use `@dentalcore.test`:

```text
admin@dentalcore.test / Admin123!
dentist@dentalcore.test / Dentist123!
assistant@dentalcore.test / Assistant123!
reception@dentalcore.test / Reception123!
inventory.lab@dentalcore.test / Inventory123!
auditor@dentalcore.test / Auditor123!
noaccess@dentalcore.test / NoAccess123!
```

The `noaccess@dentalcore.test` account is active but has no roles or direct permissions. Use it for forbidden-path tests.
