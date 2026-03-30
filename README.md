# Nest Standard Structure

Production-ready NestJS starter structure with authentication, users module, health checks, PostgreSQL with TypeORM, Swagger, request validation, throttling, Sentry bootstrap, logging, and Git hooks via Husky.

## What This Repository Includes

- NestJS 11 application structure
- PostgreSQL integration with TypeORM migrations and seeders
- JWT authentication flow
- Role-based authorization support
- Global validation, exception filter, and response interceptor
- Socket.IO realtime gateway integration
- Swagger documentation
- Environment-based configuration
- Pre-commit quality checks using Husky and lint-staged
- BullMQ mail queue backed by Redis
- Standalone mail-worker process for async email processing
- Multi-provider email support (Nodemailer and SendGrid)
- MJML + Handlebars email templates
- Internationalization (i18n) with `nestjs-i18n` supporting `en`, `fr`, and `hin`

## Runtime And Tooling Requirements

- Node.js `>=24.14.0`
- npm `>=10` recommended
- PostgreSQL running locally or remotely
- Redis running locally or remotely (required by the mail queue and mail worker)

The required Node.js version comes from `package.json` engines. Using the exact same major version across the team avoids inconsistent installs and hook behavior.

## First-Time Setup After Clone

Follow these steps in order whenever the project is cloned on a new machine.

### 1. Clone The Repository

```bash
git clone <your-repository-url>
cd nest-structure
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Husky Preparation Is Mandatory

This project uses Husky to enforce local quality checks before commits.

The repository already defines:

- `prepare`: installs Husky hooks
- `.husky/pre-commit`: runs TypeScript type-checking and `lint-staged`

After clone, always run the Husky setup command even if `npm install` already triggered it:

```bash
npm run prepare
```

What the pre-commit hook currently runs:

```bash
npm run type-check
npx lint-staged
```

If hooks do not run on commit, re-run:

```bash
npm run prepare
```

### 4. Create Environment File

This project loads environment files by `NODE_ENV`:

- development -> `.env.development`
- staging -> `.env.staging`
- production -> `.env.production`

Start from the example file:

```bash
copy .env.example .env.development
```

PowerShell alternative:

```powershell
Copy-Item .env.example .env.development
```

### 5. Fill Required Environment Variables

Use the following variables in `.env.development`.

| Variable               | Required                  | Description                                                                      |
| ---------------------- | ------------------------- | -------------------------------------------------------------------------------- |
| `APP_PORT`             | Yes                       | Port used by the Nest app. Defaults to `3000` if not set.                        |
| `APP_ENV`              | Recommended               | Application environment label such as `development`, `staging`, or `production`. |
| `CORS_ORIGIN`          | Yes                       | Frontend origin allowed by CORS.                                                 |
| `SOCKET_CORS_ORIGIN`   | Optional                  | Origin list allowed for Socket.IO. Falls back to `CORS_ORIGIN` when empty.       |
| `SOCKET_PATH`          | Optional                  | Socket.IO path. Defaults to `/socket.io`.                                        |
| `DB_HOST`              | Yes                       | PostgreSQL host.                                                                 |
| `DB_PORT`              | Yes                       | PostgreSQL port. Default is `5432`.                                              |
| `DB_USER`              | Yes                       | PostgreSQL username.                                                             |
| `DB_PASSWORD`          | Yes                       | PostgreSQL password.                                                             |
| `DB_NAME`              | Yes                       | PostgreSQL database name.                                                        |
| `JWT_SECRET`           | Yes                       | Secret used to sign JWT tokens.                                                  |
| `JWT_EXPIRES_IN`       | Yes                       | JWT expiration string, for example `1d` or `7d`.                                 |
| `SENTRY_DSN`           | Optional                  | Sentry DSN. Leave empty if Sentry is not used in local development.              |
| `REDIS_HOST`           | Optional                  | Redis host. Defaults to `localhost`.                                             |
| `REDIS_PORT`           | Optional                  | Redis port. Defaults to `6379`.                                                  |
| `REDIS_PASSWORD`       | Optional                  | Redis password. Leave empty if Redis has no authentication configured.           |
| `NODEMAILER_SMTP_HOST` | Yes (if using Nodemailer) | SMTP server host for Nodemailer.                                                 |
| `NODEMAILER_SMTP_PORT` | Optional                  | SMTP server port. Defaults to `587`.                                             |
| `NODEMAILER_SMTP_USER` | Yes (if using Nodemailer) | SMTP authentication username.                                                    |
| `NODEMAILER_SMTP_PASS` | Yes (if using Nodemailer) | SMTP authentication password.                                                    |
| `NODEMAILER_MAIL_FROM` | Yes (if using Nodemailer) | Sender address shown in outgoing emails via Nodemailer.                          |
| `SENDGRID_API_KEY`     | Yes (if using SendGrid)   | SendGrid API key.                                                                |
| `SENDGRID_MAIL_FROM`   | Yes (if using SendGrid)   | Verified sender address registered in SendGrid.                                  |
| `STRIPE_SECRET_KEY`    | Yes (if using Stripe)     | Stripe secret API key used for server-side Stripe API calls.                     |
| `STRIPE_WEBHOOK_SECRET`| Yes (if using Stripe)     | Stripe webhook signing secret used to verify incoming webhook events.             |
| `STRIPE_SUCCESS_URL`   | Yes (if using Stripe)     | URL where users are redirected after a successful Stripe checkout.                |
| `STRIPE_CANCEL_URL`    | Yes (if using Stripe)     | URL where users are redirected when Stripe checkout is canceled.                  |

Example:

```env
APP_PORT=3000
APP_ENV=development

CORS_ORIGIN=http://localhost:3001
SOCKET_CORS_ORIGIN=http://localhost:3001
SOCKET_PATH=/socket.io

DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=nest_structure

JWT_SECRET=change-this-secret
JWT_EXPIRES_IN=1d

SENTRY_DSN=

# Redis (required by mail queue and mail worker)
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# Nodemailer (use this or SendGrid, not both)
NODEMAILER_SMTP_HOST=smtp.example.com
NODEMAILER_SMTP_PORT=587
NODEMAILER_SMTP_USER=your-smtp-user
NODEMAILER_SMTP_PASS=your-smtp-password
NODEMAILER_MAIL_FROM=no-reply@example.com

# SendGrid (use this or Nodemailer, not both)
SENDGRID_API_KEY=
SENDGRID_MAIL_FROM=

# Stripe
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_SUCCESS_URL=http://localhost:3000/payment-success
STRIPE_CANCEL_URL=http://localhost:3000/payment-cancel
```

### 6. Run Database Migrations

```bash
npm run migration:run
```

### 7. Seed Initial Data

```bash
npm run seed:run
```

The seeders create:

- Roles: `admin`, `user`
- Default admin user:
  - email: `admin@example.com`
  - password: `Admin@123`

Change seeded credentials for shared or non-local environments.

### 8. Start The Application

```bash
npm run start:dev
```

Default local URLs:

- API base URL: `http://localhost:3000/api`
- Swagger docs: `http://localhost:3000/api/docs`
- Health check: `http://localhost:3000/api/v1/health`
- Socket.IO namespace: `http://localhost:3000/socket`

### 9. Start The Mail Worker

The mail worker is a separate process that must be running alongside the main app for email delivery to work. It connects to Redis, listens on the `mail_queue` BullMQ queue, and dispatches emails through the configured provider.

```bash
npm run start:worker
npm run start:worker:staging
npm run start:worker:prod
```

The worker reads the same `.env.<NODE_ENV>` file as the main application. Make sure Redis and the mail provider credentials are set before starting it.

> The main app and the mail worker must both be running at the same time for end-to-end email delivery to work.

---

## IMPORTANT

> ## Commit Changes Before Pushing
>
> Always stage, commit, and push your changes using the following commands. This ensures Husky pre-commit hooks run, validating lint rules and test cases before the code reaches the remote repository.
>
> ```bash
> git add .
> git commit -m "your descriptive message"
> git push
> ```
>
> Skipping this flow bypasses local quality gates and may introduce broken code into shared branches.

## Available Scripts

### Application

```bash
npm run start
npm run start:dev
npm run start:debug
npm run start:staging
npm run start:prod
npm run build
```

### Mail Worker

```bash
npm run start:worker
```

### Code Quality

```bash
npm run format
npm run lint
npm run type-check
```

### Testing

```bash
npm run test
npm run test:watch
npm run test:cov
npm run test:e2e
```

### Database

```bash
npm run migration:generate
npm run migration:generate:staging
npm run migration:generate:prod

npm run migration:run
npm run migration:run:staging
npm run migration:run:prod

npm run migration:revert
npm run migration:revert:staging
npm run migration:revert:prod

npm run seed:run
npm run seed:run:staging
npm run seed:run:prod
```

## API Overview

### Public Endpoints

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `GET /api/v1/health`

### Protected Endpoints

- `GET /api/v1/users/profile` -> requires authenticated user
- `GET /api/v1/users` -> requires authenticated admin user

Use Swagger at `/api/docs` to inspect request and response models.

## Mail Worker

The mail worker is a standalone NestJS application context (`NestFactory.createApplicationContext`) that runs as a separate process from the main API. It does not expose an HTTP server.

### How It Works

```
Main API  ──►  MailService.send()  ──►  BullMQ queue (Redis)  ──►  Mail Worker  ──►  Email Provider
```

1. The main API enqueues a `send_mail` job on the `mail_queue` BullMQ queue stored in Redis.
2. The mail worker's `MailProcessor` picks up the job and:
   - Translates the email subject using `nestjs-i18n` and the language stored in the job data.
   - Renders the MJML + Handlebars template into an HTML string.
   - Sends the email through the selected provider (Nodemailer or SendGrid).

### Worker Module Structure

```
src/apps/mail-worker/
	main.ts              <- standalone entry point
	mail-worker.module.ts <- module with ConfigModule and I18nModule
```

The worker imports directly from `src/modules/mail/` so it shares the same processors, providers, and templates as the main app.

### Providers

| Provider   | Env Variables Required                                                                         |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Nodemailer | `NODEMAILER_SMTP_HOST`, `NODEMAILER_SMTP_USER`, `NODEMAILER_SMTP_PASS`, `NODEMAILER_MAIL_FROM` |
| SendGrid   | `SENDGRID_API_KEY`, `SENDGRID_MAIL_FROM`                                                       |

The provider is selected per job. If not specified in the job data, Nodemailer is used by default.

### Templates

Email templates live in `src/templates/email/` as `.mjml.hbs` files (MJML markup with Handlebars expressions). The `TemplateService` compiles and caches them.

Available templates:

| Constant                      | File                      |
| ----------------------------- | ------------------------- |
| `MailTemplate.WELCOME`        | `welcome.mjml.hbs`        |
| `MailTemplate.RESET_PASSWORD` | `reset-password.mjml.hbs` |
| `MailTemplate.VERIFY_EMAIL`   | `verify-email.mjml.hbs`   |

Templates support the `{{t "mail.key"}}` Handlebars helper to inline translated strings at render time.

### Running The Worker

```bash
# development
npm run start:worker
```

Always ensure Redis is running and the mail provider credentials are configured before starting the worker.

---

## Internationalization (i18n)

The project uses [`nestjs-i18n`](https://nestjs-i18n.com/) for translations. Both the main app and the mail worker load translation files from `src/i18n/` in development and `dist/src/i18n/` in production builds.

### Translation Files

```
src/i18n/
	en/
		mail.json   <- email subjects, titles, body strings
		errors.json <- application error messages
	fr/
		mail.json
		errors.json
	hin/
		mail.json
		errors.json
```

Supported languages: `en` (English), `fr` (French), `hin` (Hindi).

Fallback language: `en`.

### Language Resolution

The active language for each request is resolved in this order:

1. `?lang=<code>` query parameter, e.g. `?lang=fr`
2. `x-lang` request header, e.g. `x-lang: fr`
3. Fallback to `en` if neither is provided

For mail jobs the language is embedded in the job payload (`language` field on `SendMailDto`) and used when translating the subject and rendering the template.

### Using Translations In Code

Inject `I18nService` and call `translate`:

```ts
const subject = await this.i18n.translate('mail.welcome_subject', {
  lang: 'fr',
  args: { name: 'Alice' },
});
```

### Using Translations In Templates

The `{{t}}` Handlebars helper is registered in `TemplateService`. It reads the `language` variable from the template context:

```hbs
<mj-text>{{t 'mail.welcome_message' name=name}}</mj-text>
```

### Adding A New Language

1. Create a new folder under `src/i18n/` named after the locale code, e.g. `de`.
2. Copy the JSON files from `src/i18n/en/` into the new folder.
3. Translate all values. Do not change the keys.
4. Restart both the main app and the mail worker — the new locale is picked up automatically.

### Adding A New Translation Namespace

1. Create a new JSON file in each language folder, e.g. `src/i18n/en/notifications.json`.
2. Add at least a matching file in the fallback language (`en`) before referencing the keys.
3. Reference keys as `<namespace>.<key>`, e.g. `notifications.order_shipped`.

---

## Socket.IO Events

### When auth base socket needed | Production Architecture (Best Practice)

- /socket/public
- /socket/private
- /socket/admin

verify `JWT/session` during socket connection.

Namespace: `/socket`

Client -> Server events:

- `ping` payload: `{ "message": "optional string" }`
- `room.join` payload: `{ "room": "team-room" }`
- `room.leave` payload: `{ "room": "team-room" }`
- `room.message` payload: `{ "room": "team-room", "message": "hello" }`

Server -> Client events:

- `pong`
- `room.joined`
- `room.left`
- `room.message`

## Project Structure

```text
src/
	app.module.ts
	main.ts
	apps/
		mail-worker/
			main.ts
			mail-worker.module.ts
	common/
		constants/
		decorators/
		dto/
		exceptions/
		filters/
		guards/
		interceptors/
		logger/
		middleware/
		utils/
	config/
		configuration.ts
		database.config.ts
		jwt.config.ts
		sentry.config.ts
		swagger.config.ts
	database/
		data-source.ts
		seed.ts
		entities/
		migrations/
		seeders/
	i18n/
		en/
			mail.json
			errors.json
		fr/
			mail.json
			errors.json
		hin/
			mail.json
			errors.json
	modules/
		auth/
		health/
		mail/
			dto/
			providers/
			queue/
			templates/
			types/
		socket/
		users/
	templates/
		email/
	types/
	uploads/
test/
```

### Folder Intent

- `apps/`: standalone worker entry points; each sub-folder is an independent NestJS application context
- `common/`: shared decorators, guards, DTOs, filters, interceptors, utilities, and logger components
- `config/`: centralized configuration factories and integration setup
- `database/`: entities, migrations, data source, and seeders
- `i18n/`: translation JSON files organized by locale and namespace
- `modules/`: feature modules grouped by domain
- `modules/mail/`: mail enqueue service, BullMQ processor, providers, templates, and DTOs
- `templates/email/`: MJML + Handlebars email template files (`.mjml.hbs`)
- `types/`: shared application-level TypeScript types
- `uploads/`: runtime upload storage directory
- `test/`: end-to-end testing setup

## Development Workflow Standard

Use this sequence for regular local development:

1. Pull latest changes.
2. Install dependencies if lockfile changed.
3. Run `npm run prepare` to ensure Husky hooks are installed.
4. Update the correct `.env.<environment>` file.
5. Run migrations if schema changed.
6. Run seeders if baseline data is required.
7. Start the app with `npm run start:dev`.
8. Start the mail worker in a separate terminal with `npm run start:worker` if email functionality is needed.
9. Before pushing, ensure lint, type-check, and relevant tests pass.

## Development Standards Reference

Use the shared standards document as the primary reference for:

- naming conventions
- module boundaries and folder ownership
- DTO, entity, and service rules
- commit and branching rules
- testing expectations
- code review checklist

Development standards: [Team Development Standards](https://docs.google.com/document/d/1IpnHulx3autGgk26er5EvbtVPSx83IJYxhITIj_tVw8/edit?usp=sharing)

If a repository-specific rule differs from the shared standard, document that exception in this README or in the relevant module documentation.

## Notes For Contributors

- The application uses global prefix `api`.
- API versioning is URI-based, so versioned endpoints use `/api/v1/...`.
- Swagger uses bearer authentication configuration.
- TypeORM `synchronize` is disabled, so schema changes must go through migrations.
- Throttling is enabled globally.
- The mail worker (`npm run start:worker`) must run in a separate terminal alongside the main app for emails to be delivered.
- The mail worker and the main app share the same `.env.<NODE_ENV>` file and the same `src/i18n/` translation files.
- Always add translation keys to all language folders (`en`, `fr`, `hin`) when introducing new i18n keys.
- Use the `mail.*` namespace for email-specific strings and `errors.*` for application error messages.

## Recommended Verification After Setup

Run these commands after local setup:

```bash
npm run type-check
npm run migration:run
npm run seed:run
npm run start:dev
```

In a second terminal:

```bash
npm run start:worker
```

Then verify:

- Swagger opens successfully
- `GET /api/v1/health` returns `status: ok`
- login works with the seeded admin account
- mail worker terminal prints `Mail worker started...` without errors

## Troubleshooting

### Husky Hooks Not Running

```bash
npm run prepare
```

Also confirm dependencies were installed without skipping scripts.

### Database Connection Issues

Check:

- PostgreSQL is running
- database credentials in the selected env file are correct
- target database already exists

### Migration Problems

Make sure the selected `NODE_ENV` matches the env file you configured before running migration commands.

### Redis Connection Issues

The mail queue and mail worker both require Redis. If the worker fails to start or jobs are not processed:

- Confirm Redis is running (`redis-cli ping` should return `PONG`).
- Verify `REDIS_HOST` and `REDIS_PORT` in the env file match the running Redis instance.
- If Redis requires a password, set `REDIS_PASSWORD` in the env file.

### Mail Worker Does Not Process Jobs

- Confirm both the main app and the mail worker are running at the same time.
- Confirm both processes use the same `NODE_ENV` and therefore the same Redis coordinates.
- Confirm the mail provider credentials (`NODEMAILER_*` or `SENDGRID_*`) are filled in the env file.
- Check the worker terminal for `Mail job failed` log messages, which include the underlying error.

### i18n Translation Keys Missing

- Confirm a JSON file exists for the target locale under `src/i18n/<lang>/`.
- Confirm the key is present in the fallback language (`en`) file.
- Restart the app and the worker after adding new translation files; `watch: false` is set in the worker to avoid file watchers in a process-based queue consumer.

### Local Docker start
- Start:: docker compose --env-file .env.production up --build
- Down:: docker compose down -v

## Author

Dhruv A Chaudhari
