# RE:WEAR

RE:WEAR is a sustainable fashion marketplace for clothing sellers, buyers, and redesign designers. It helps give unsold and pre-loved clothing a second life through a searchable catalog, seller listings, and personalized product matching.

## Stack

- **Frontend:** React, TypeScript, and Vite
- **Backend:** Java 21, Spring Boot, and Spring Data JPA
- **Database:** PostgreSQL 16 for deployment; MySQL 8.4 is available for local development

The first version of AI Matching is a transparent, content-based recommendation algorithm in the frontend. It learns from products a visitor opens or saves, then scores category, garment type, audience, brand, color, descriptive words, size, condition, and price. It does not call an external AI service; a separate scoring function makes replacing or combining it with an embeddings service possible later.

## Run locally

### Prerequisites

- Node.js 22.12+
- Java 21+
- Docker with Docker Compose, or a local PostgreSQL 16 instance

1. Copy `.env.example` to `.env` and fill in local database values. Start PostgreSQL:

   ```sh
   cp .env.example .env
   docker compose up -d db
   ```

   Set `POSTGRES_DB`, `DB_USERNAME`, and `DB_PASSWORD` for Compose, and set `DB_URL` to the JDBC URL for that local database. The same `DB_*` values are read by Spring Boot. `.env` is ignored by Git and must not be committed.

2. Start the API (from the repository root):

   ```sh
   set -a
   . ./.env
   set +a
   ./mvnw -f backend/pom.xml spring-boot:run
   ```

   The API listens on `PORT` when set, or port `8080` locally. For local MySQL instead, set `MYSQL_DATABASE` and `MYSQL_ROOT_PASSWORD` in `.env`, set `DB_URL` to the local MySQL JDBC URL, then run `docker compose -f docker-compose.mysql.yml up -d db` and start the API with `SPRING_PROFILES_ACTIVE=mysql`. The first run downloads Maven and dependencies.

3. In a second terminal, start the frontend:

   ```sh
   cd frontend
   npm ci
   npm run dev
   ```

   Open the URL printed by Vite (normally `http://localhost:5173`). Vite proxies `/api` and `/uploads` requests to the local backend.

On startup, the backend idempotently adds 55 sample sale listings across men's, women's, and unisex audiences, and ensures their sample seller accounts exist. Existing user listings are preserved. Listings created in the app are saved in PostgreSQL.

To try the app without installing PostgreSQL or Docker, start the API with the in-memory demo database instead:

```sh
SPRING_PROFILES_ACTIVE=demo ./mvnw -f backend/pom.xml spring-boot:run
```

The demo profile resets its data when the API stops; use the default PostgreSQL configuration for persistent listings.

## Production deployment

The backend is a Java 21 Spring Boot Docker service and the frontend is a React/Vite static site. Configure provider values in the hosting dashboards; do not commit credentials or production URLs.

### Backend service

Build the repository-root `Dockerfile` with the repository root as its build context. Spring Boot listens on the platform-provided `PORT` and defaults to `8080` for local runs. Configure the health check to use `/api/health`.

Set these backend environment variables:

| Variable | Value |
| --- | --- |
| `DB_URL` | JDBC URL for the production PostgreSQL database |
| `DB_USERNAME` | Database username |
| `DB_PASSWORD` | Database password |
| `CORS_ALLOWED_ORIGINS` | Comma-separated production frontend origins |
| `UPLOADS_DIRECTORY` | Persistent directory for uploaded images, if available |

Database settings are required at runtime; there are no committed production database credentials or URL defaults. Uploaded images are stored on the backend filesystem, so use persistent storage or external object storage if uploads must survive service restarts.

### Vercel frontend

Set the project root directory to `frontend` and use the Vite build defaults (`npm run build`, output directory `dist`). Set `BACKEND_URL` in the Vercel project environment to the deployed backend's HTTPS origin (hostname only, no path or credentials). `frontend/vercel.mjs` uses it to proxy `/api/*` and `/uploads/*` through the Vercel origin. This keeps session and CSRF cookies same-origin and forwards the backend's existing `/uploads/...` image paths.

Leave `VITE_API_BASE_URL` unset on Vercel when using this proxy. The frontend already supports `VITE_API_BASE_URL` at build time for other static hosts that call the backend directly; in that setup, set it to the backend origin and configure `CORS_ALLOWED_ORIGINS` to include the exact frontend origin. Redeploy the frontend after changing environment variables.

Do not use the development server (`npm run dev`) as the production frontend. After deployment, verify sign-up/sign-in, listing creation, messaging, and photo upload using the public frontend URL.

## Features

- Browse and search sale pieces and redesign services.
- Switch the interface between English, Korean, Vietnamese, Simplified Chinese, Uzbek, and Russian. Listing descriptions stay in the language entered by their seller.
- Filter by category, audience (women's, men's, and unisex), size, listing type, and maximum price.
- Create listings for a sale item or a designer redesign offer.
- Add optional brand and color details to listings to improve search and recommendations.
- Register and sign in with an email and password; passwords are stored as PBKDF2 hashes and sessions use CSRF protection.
- Require a signed-in account to upload listing photos or publish listings; seller names come from the account profile.
- Upload listing photos from a phone or computer (JPG, PNG, GIF, or WEBP; up to 5 MB).
- Browse category-specific pages for hoodies, T-shirts, shirts, sweaters, pants, jeans, skirts, dresses, jackets, coats, shoes, bags, and accessories.
- Contact a listing's seller through private, product-linked conversations; participants can read history and exchange messages.
- Save favorite listings in the current browser.
- Get AI-style product recommendations personalized from viewed and saved products, plus similar products on product details.
- REST API validation and focused backend/frontend tests.

Listings created before seller accounts were linked remain browseable, but cannot start seller conversations. Create a new listing while signed in to enable messaging on it. Checkout is not part of this MVP.

## API

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Check API availability |
| `GET` | `/api/listings` | List listings; supports `q`, `category`, `subcategory`, `audience`, `type`, and `maxPrice` filters |
| `POST` | `/api/auth/signup` | Create an account and start a session |
| `POST` | `/api/auth/signin` | Sign in and start a session |
| `GET` | `/api/auth/me` | Read the current session |
| `POST` | `/api/auth/signout` | End the current session |
| `GET` | `/api/auth/csrf` | Get a CSRF token for form submissions |
| `POST` | `/api/listings` | Create a listing (requires a signed-in session and CSRF token) |
| `POST` | `/api/uploads` | Upload an image (requires a signed-in session and CSRF token) |
| `GET` | `/api/conversations` | List conversations for the signed-in user |
| `POST` | `/api/conversations` | Start or reopen a conversation for a listing (`{"listingId": 123}`) |
| `GET` | `/api/conversations/{id}/messages` | Read messages in a conversation (participants only) |
| `POST` | `/api/conversations/{id}/messages` | Send a message (`{"content": "..."}`; participants only) |
| `POST` | `/api/conversations/{id}/read` | Mark incoming messages as read (participants only) |

Category pages use `/category/{slug}` (for example `/category/hoodie`, `/category/t-shirt`, and `/category/shoes`) and filter the existing listings rather than duplicating product data. Listing categories are `TOPS`, `BOTTOMS`, `DRESSES`, `OUTERWEAR`, and `ACCESSORIES`; optional garment subcategories are `HOODIE`, `T_SHIRT`, `SHIRT`, `SWEATER`, `PANTS`, `JEANS`, `SKIRT`, `DRESS`, `JACKET`, `COAT`, `SHOES`, `BAG`, and `ACCESSORY`. Audiences are `WOMENS`, `MENS`, and `UNISEX` (women's/men's filters also include unisex listings). Brand and color are optional listing attributes. Conditions are `NEW`, `LIKE_NEW`, `GOOD`, and `REWORKABLE`. Types are `SALE` and `REDESIGN`.

The backend persists conversation participants and their listing in the `conversations` table and message sender, content, timestamp, and read time in `messages`. The conversation list includes an unread count; opening a conversation marks incoming messages as read. Conversation and message APIs require a signed-in session and CSRF protection for POST requests; users outside a conversation receive `404` when attempting to read or send messages.

## Checks

```sh
./mvnw -f backend/pom.xml test
cd frontend && npm ci && npm test -- --run
cd frontend && npm run build
```

GitHub Actions runs the backend tests and frontend tests/build on pushes and pull requests. The `develop` branch is the shared integration branch. GitHub rejected branch-protection/ruleset access for this private repository because the current plan does not include that feature.
