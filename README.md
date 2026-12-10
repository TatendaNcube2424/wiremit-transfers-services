# Wiremit Transfers Service

A REST API prototype for creating, retrieving and cancelling USD money transfers to saved recipients. Developed for the Wiremit Graduate Trainee (Engineering) take-home practical.

## Overview

The service validates transfer requests, checks recipient ownership, calculates transaction fees and stores transfers in PostgreSQL. It also provides SQL reports for operational analysis.

## Technology stack

- Node.js 22 and Express.js
- PostgreSQL 17 (Docker)
- Jest and Supertest
- Docker and Docker Compose
- GitHub Actions

## Quick start (Docker)

Requirements: Docker Desktop (or Docker Engine with Docker Compose) and an available local port 3000.

From the project root, copy the example configuration if a private `.env` file does not already exist:

```powershell
Copy-Item .env.example .env
```

Use a private development password in `DB_PASSWORD`. Do not commit `.env`. Keep the default database name, username and API port for the examples below, or adjust the commands to match your configuration.

Start the service:

```sh
docker compose up --build -d
docker compose ps
```

Both the `api` and `db` services should become healthy. PostgreSQL automatically loads the schema and fictional sample data when initializing a new volume.

Check the API at http://localhost:3000/health. Expected response:

```json
{"status":"ok"}
```

Stop the services with `docker compose down`. The named database volume is retained. Do not use `docker compose down -v` unless you intentionally want to delete the Docker database data.

## API endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/health` | Check database connectivity. |
| POST | `/transfers` | Create a pending transfer. |
| GET | `/transfers/:id` | Retrieve a transfer by ID. |
| PATCH | `/transfers/:id/cancel` | Cancel a pending transfer. |
| GET | `/customers/:id/transfers` | List customer transfers, newest first; optionally filter by `?status=PENDING`. |

### Example requests (PowerShell)

Use fictional customer and recipient IDs. Verify a matching pair with:

```powershell
docker compose exec db psql -U wiremit -d wiremit_transfers -c "SELECT id, customer_id, name FROM recipients;"
```

Assuming recipient 2 belongs to customer 1, create a transfer:

```powershell
$transfer = Invoke-RestMethod -Method Post -Uri 'http://localhost:3000/transfers' -ContentType 'application/json' -Body '{"customerId":1,"recipientId":2,"amount":100.50}'
$transfer
```

Expected HTTP status: `201 Created`. The response includes the generated ID, customer and recipient IDs, amount, fee (`3.02`), total (`103.52`), status (`PENDING`) and creation time. PostgreSQL numeric values may be returned as strings.

Retrieve and cancel the new transfer:

```powershell
Invoke-RestMethod "http://localhost:3000/transfers/$($transfer.id)"
Invoke-RestMethod -Method Patch -Uri "http://localhost:3000/transfers/$($transfer.id)/cancel"
Invoke-RestMethod 'http://localhost:3000/customers/1/transfers?status=CANCELLED'
```

An invalid transfer amount, such as USD 5, returns HTTP 400:

```powershell
Invoke-RestMethod -Method Post -Uri 'http://localhost:3000/transfers' -ContentType 'application/json' -Body '{"customerId":1,"recipientId":2,"amount":5}'
```

A missing transfer returns 404, and attempting to cancel a non-pending transfer returns 409.

## Business rules

- Transfer amounts must be between USD 10 and USD 1,000 inclusive, with at most two decimal places.
- The fee is 3% of the transfer amount, subject to a minimum of USD 2.00, rounded to the nearest cent.
- Total payable = amount + fee.
- A recipient must belong to the specified customer.
- Allowed statuses: `PENDING`, `PAID`, `FAILED`, `CANCELLED`.
- New transfers are pending; only pending transfers can be cancelled.

## Database and SQL reports

The database contains three related tables: `customers`, `recipients` and `transfers`. Each recipient belongs to a customer, and each transfer references a customer and recipient. Primary and foreign keys support data integrity; monetary values use decimal database types.

The seed script provides fictional sample data (3 customers, 5 recipients and 10 transfers on a fresh initialization).

Run all three reports from PowerShell:

```powershell
Get-Content database/queries.sql | docker compose exec -T db psql -U wiremit -d wiremit_transfers -v ON_ERROR_STOP=1
```

The reports identify pending transfers older than one hour, monthly transfer amounts and fees per customer, and customers without any transfers. Monthly totals are recorded transfer figures, not necessarily settled revenue. Report results depend on the database contents and current date.

## Local development (without Docker)

Requirements: Node.js 22, npm and a running PostgreSQL instance.

Create the development database and login matching your private `.env` settings. For a fresh, empty database, run:

```sh
npm ci
psql -h localhost -U wiremit -d wiremit_transfers -v ON_ERROR_STOP=1 -f database/schema.sql
psql -h localhost -U wiremit -d wiremit_transfers -v ON_ERROR_STOP=1 -f database/seed.sql
npm start
```

Set `DB_HOST=localhost` for local development. Do not rerun the schema on a database containing data you wish to preserve. Stop the Docker API first if it is using port 3000.

## Testing and continuous integration

```sh
npm ci
npm test
```

The local test suite includes 36 fee calculation and validation tests and 8 API tests. The API tests use a mock database through dependency injection. The GitHub Actions workflow runs on pushes and pull requests, installs dependencies, runs Jest, validates Compose, starts the Docker stack and performs live HTTP smoke checks on `/health` and `/transfers/1`. It displays container logs on failure and cleans up the stack.

## Project structure

```text
.github/workflows/ci.yml
 database/
   schema.sql
   seed.sql
   queries.sql
 src/
   services/
     feeCalculator.js
     feeCalculator.test.js
   app.js
   app.test.js
   db.js
   server.js
 .dockerignore
 .env.example
 .gitignore
 Dockerfile
 docker-compose.yml
 package.json
 package-lock.json
 README.md
```

## Design decisions and areas of focus

The main focus is backend correctness, monetary validation, automated testing and reproducible deployment. The fee calculator separates business logic from HTTP handling. Dependency injection allows API tests to run without a live database. Parameterized SQL queries separate user input from SQL statements. The cancellation update checks the pending status within the same SQL statement. Docker Compose provides an isolated database and a repeatable development environment.

## Limitations and future improvements

This is a take-home prototype using fictional data, not a production payment system. It does not authenticate users, authorize access to transfers or execute real payments. Future improvements would include authentication and authorization, idempotency for transfer creation, audit logging, database migrations, pagination and more automated tests against a real database.
