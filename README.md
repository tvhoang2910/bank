# Car Booking Management System

This repository contains a Spring Boot + React implementation of a car booking management system.

## Quick Links

- Full printable report: [report/report.pdf](report/report.pdf)
- HTML source report: [report/report.html](report/report.html)
- UI screenshots: [report/assets](report/assets)

## Tech Stack

- Backend: Spring Boot 4.1, Spring Security, Java 21+
- Frontend: React 19, TypeScript, Vite, Tailwind CSS
- Tests: JUnit, Vitest, Playwright
- Data storage: in-memory `ArrayList` via `InMemoryDataStore`

## Main Roles

- `Customer`: register, login, view free cars, create booking, view own bookings, cancel own booking
- `Admin`: login, manage cars, drivers, customers, and bookings

## Demo Accounts

- Admin: `admin@carbooking.local / 27092005`
- Customer: `demo@carbooking.local / 27092005`

## Run Locally

Backend:

```bash
cd bank_management
mvn spring-boot:run
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

Default ports:

- Backend: `http://localhost:8080`
- Frontend: `http://localhost:5173`

## Test Commands

Backend tests:

```bash
cd bank_management
mvn test
```

Frontend unit tests:

```bash
cd frontend
npm test -- --run
```

Frontend e2e:

```bash
cd frontend
npm run test:e2e
```

## Run With Docker

Build and start both services:

```bash
docker compose up --build -d
```

Open the application:

- Frontend: `http://localhost:8088`
- Backend API: `http://localhost:18080/api`

Stop containers:

```bash
docker compose down
```

## Notes

- The current implementation uses Spring Boot instead of plain Java console code because the lecturer allows Spring.
- The project still demonstrates OOP structure and list-based storage through `Car`, `Driver`, `Customer`, `Booking`, and `InMemoryDataStore`.
- A detailed requirement audit, screenshots, test evidence, and improvement plan are included in the report.
