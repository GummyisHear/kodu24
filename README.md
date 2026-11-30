<p align="center">
  <img src="docs/logo.svg" alt="Kodu24 logo" width="300">
</p>

<p align="center">
  A long-term rental apartment listings portal for Tallinn: search and filter listings, see them on a map,
  compare average rent per m² by district, save favorites and searches, and contact landlords in real time.
</p>

<p align="center">
  <img alt=".NET 10" src="https://img.shields.io/badge/.NET-10-512BD4">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB">
  <img alt="SQLite" src="https://img.shields.io/badge/SQLite-EF%20Core-003B57">
  <img alt="Tests" src="https://img.shields.io/badge/tests-xUnit%20%2B%20Moq-2E9E5B">
</p>

Kodu24 is a school final project (subjects *Programmeerimine* and *Hajusrakendused*). It is a classic listings
portal in the style of City24, not a booking site: there are no reservations, calendars or payments.
The user interface and project documentation are in **Estonian**; the code and this README are in English.

![Listings on the map](docs/screenshots/map.png)

## Features

**Everyone**
- Search listings with free text, price range, number of rooms and district; sort and paginate
- Listings on an interactive map (Leaflet + OpenStreetMap) with price markers
- Statistics page: average rent and average €/m² per district
- Listing details with an image gallery and location map

**Seekers (üürija)**
- Favorites
- Saved searches with notifications about new matching listings (created hourly by the background service)
- Send an inquiry to a landlord

**Landlords (üürileandja)**
- Create, edit and delete listings; upload up to 10 images; pick the location on a map
- "My listings" overview with inquiry counts
- Incoming inquiries arrive **in real time** over a WebSocket (live list, header badge and notification)

**Admins**
- Overview of the whole portal (users per role, listings, inquiries, …)
- Search users and change their role
- See all listings including deleted ones; delete or restore listings

| Statistics | Real-time inquiries | Mobile |
|---|---|---|
| ![Statistics page](docs/screenshots/stats.png) | ![Landlord inquiries page](docs/screenshots/inquiries.png) | ![Mobile layout](docs/screenshots/mobile.png) |

## Architecture

Three separate programs that only talk to each other over the network. The API is the only one that touches the
database; the web client and the background service both go through the REST API.

```mermaid
flowchart LR
    Web["Kodu24.Web<br/>React 19 + Vite"] -- "REST (JSON, JWT)" --> Api
    Web <-- "WebSocket /ws/inquiries" --> Api
    Worker["Kodu24.Worker<br/>.NET Worker Service"] -- "REST (Service account)" --> Api
    Api["Kodu24.Api<br/>ASP.NET Core Web API"] --> Db[("SQLite<br/>EF Core")]
```

- **Kodu24.Api**: controllers → services (business logic) → repositories → EF Core `DbContext`, wired with
  dependency injection. Controllers return DTOs only. Errors are returned as RFC 9457 **ProblemDetails**.
- **Kodu24.Worker**: runs every hour (`BackgroundService` + `PeriodicTimer`). It soft-deletes expired listings
  and turns saved searches into notifications, using only HTTP calls to the API.
- **Kodu24.Web**: single-page app; filters live in the URL, so searches can be shared and the back button works.

The data model has 8 tables (users, districts, listings, listing images, favorites, inquiries, saved searches,
notifications); see the ER diagram in [docs/andmemudel.md](docs/andmemudel.md).

## Tech stack

| Part | Technologies |
|---|---|
| Backend | C#, .NET 10, ASP.NET Core Web API, EF Core 10 + SQLite, JWT bearer auth, BCrypt, Swashbuckle (Swagger), Serilog, WebSockets |
| Background service | .NET Worker Service, `HttpClient` |
| Frontend | React 19, Vite, React Router, Leaflet + react-leaflet, OpenStreetMap, plain CSS, Oxlint |
| Tests | xUnit, Moq, EF Core in-memory SQLite, ASP.NET Core `TestServer` |

## Getting started

### Prerequisites

- [.NET 10 SDK](https://dotnet.microsoft.com/download)
- [Node.js](https://nodejs.org/) 20.19+ or 22.12+

### 1. API

```bash
dotnet run --project src/Kodu24.Api
```

- Runs on **http://localhost:5134**, Swagger UI at **http://localhost:5134/swagger**.
- On first start it creates `src/Kodu24.Api/kodu24.db`, applies the EF Core migrations and fills in seed data
  (6 users, 10 Tallinn districts, 15 listings). No database setup is needed; delete the file to start over.

### 2. Web client

```bash
cd src/Kodu24.Web
npm install
npm run dev
```

Open **http://localhost:5173**. The API address comes from `src/Kodu24.Web/.env.development`.

### 3. Background service (optional)

```bash
dotnet run --project src/Kodu24.Worker
```

Runs once at start and then every 60 minutes (`Api:IntervalMinutes`). The API must be running.

### Test accounts

All seeded accounts use the password **`Parool123!`** (development only).

| Role | Email |
|---|---|
| Admin | `admin@kodu24.ee` |
| Landlord | `mari@kodu24.ee`, `jaan@kodu24.ee` |
| Seeker | `liis@kodu24.ee`, `toomas@kodu24.ee` |
| Service (used by the Worker) | `service@kodu24.ee` |

New users can register themselves as a seeker or a landlord.

### Configuration and secrets

No secrets are committed. In **Development** everything works out of the box:

| Setting | Development | Elsewhere |
|---|---|---|
| `Jwt:Key` (API) | a random key is generated on every start (tokens expire on restart) | **required**, at least 32 characters |
| `Seed:ServicePassword` (API) | falls back to the dev password | **required** |
| `Api:ServicePassword` (Worker) | taken from `appsettings.Development.json` | **required**, must match the API's value |

Set them with [user secrets](https://learn.microsoft.com/aspnet/core/security/app-secrets) or environment variables, for example:

```bash
dotnet user-secrets set "Jwt:Key" "<at least 32 random characters>" --project src/Kodu24.Api
# or as environment variables: Jwt__Key, Seed__ServicePassword, Api__ServicePassword
```

## API

The full, documented API with request examples is in **Swagger** (`/swagger`, use the **Authorize** button with a
token from `POST /api/auth/login`). Ready-made requests are in [`src/Kodu24.Api/Kodu24.Api.http`](src/Kodu24.Api/Kodu24.Api.http)
(Visual Studio 2022 17.12+ or the VS Code REST Client extension). Start the API and send the requests from top to
bottom: later requests use tokens and IDs from earlier responses. Each title shows the expected status code.

| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| Listings | `GET /api/listings?q=&minPrice=&maxPrice=&rooms=&district=&createdAfter=&sort=&page=`, `GET/PUT/DELETE /api/listings/{id}`, `POST /api/listings`, `GET /api/listings/mine` |
| Images | `POST /api/listings/{id}/images` (multipart), `DELETE …/images/{imageId}`, `PUT …/images/{imageId}/primary` |
| Favorites | `GET /api/favorites`, `POST/DELETE /api/favorites/{listingId}` |
| Inquiries | `POST /api/listings/{id}/inquiries`, `GET /api/inquiries`, `PATCH /api/inquiries/{id}/read` |
| Saved searches | `GET/POST /api/saved-searches`, `GET/PUT/DELETE /api/saved-searches/{id}` |
| Districts | `GET /api/districts`, `GET /api/districts/stats` |
| Admin | `/api/admin/users`, `/api/admin/listings`, `/api/admin/stats` |
| Worker only | `POST /api/listings/expire`, `POST /api/notifications`, `PATCH /api/saved-searches/{id}/notified` |
| Real-time | `GET /ws/inquiries?access_token={jwt}` (WebSocket, message `InquiryReceived`) |

Access rules per role are listed in [docs/rollid.md](docs/rollid.md).

## Tests

```bash
dotnet test
```

130+ unit tests: services with Moq, repositories against in-memory SQLite, the Worker job and its HTTP client,
and the WebSocket hub over real connections using `TestServer`.

Frontend checks:

```bash
cd src/Kodu24.Web
npm run lint
npm run build
```

## Project structure

```
kodu24/
├── docs/                    Design, data model and roles (Estonian), screenshots
├── src/
│   ├── Kodu24.Api/          REST API, WebSocket, EF Core, migrations, seed data
│   ├── Kodu24.Worker/       Hourly background service (talks to the API over HTTP)
│   └── Kodu24.Web/          React client
├── tests/Kodu24.Tests/      xUnit + Moq tests
└── Kodu24.sln
```

## Documentation

- [docs/andmemudel.md](docs/andmemudel.md): data model and ER diagram
- [docs/rollid.md](docs/rollid.md): roles and access rules
- [docs/disain.md](docs/disain.md): colors, typography, page map and wireframes

All three are in Estonian. The full project documentation (PDF, Estonian) is submitted separately.

## Author

Artjom ([@GummyisHear](https://github.com/GummyisHear)). School project, 2026.
