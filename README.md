# RE:WEAR

RE:WEAR is a sustainable fashion marketplace for clothing sellers, buyers, and redesign designers. It helps give unsold and pre-loved clothing a second life through a searchable catalog, seller listings, and personalized product matching.

## Stack

- **Frontend:** React, TypeScript, and Vite
- **Backend:** Java 21, Spring Boot, and Spring Data JPA
- **Database:** PostgreSQL 16

The first version of AI Matching is a transparent, content-based recommendation algorithm in the frontend. It learns from products a visitor opens or saves, then scores category, garment type, audience, brand, color, descriptive words, size, condition, and price. It does not call an external AI service; a separate scoring function makes replacing or combining it with an embeddings service possible later.

## Run locally

### Prerequisites

- Node.js 22.12+
- Java 21+
- Docker with Docker Compose, or a local PostgreSQL 16 instance

1. Start PostgreSQL:

   ```sh
   docker compose up -d db
   ```

   Compose creates the `rewear` database and a local `rewear` user on port `5432`. To use another PostgreSQL instance, set `DB_URL` to its JDBC URL and set `DB_USERNAME` and `DB_PASSWORD` before starting the backend. For example, `jdbc:postgresql://HOST:5432/rewear?sslmode=require` is suitable for a database requiring SSL. Set `CORS_ALLOWED_ORIGINS` to a comma-separated list when serving the frontend from a different origin. Uploaded images are stored in `backend/uploads/` by default; set `UPLOADS_DIRECTORY` to choose another persistent directory.

2. Start the API (from the repository root):

   ```sh
   ./mvnw -f backend/pom.xml spring-boot:run
   ```

   The API is available at `http://localhost:8080/api`. The first run downloads Maven and dependencies. For a local Maven installation, `mvn -f backend/pom.xml spring-boot:run` also works.

3. In a second terminal, start the frontend:

   ```sh
   cd frontend
   npm ci
   npm run dev
   ```

   Open the URL printed by Vite (normally `http://localhost:5173`). Vite proxies `/api` requests to the backend. For a separately hosted API, set `VITE_API_BASE_URL` to its origin when building the frontend.

On startup, the backend idempotently adds 55 sample sale listings across men's, women's, and unisex audiences, and ensures their sample seller accounts exist. Existing user listings are preserved. Listings created in the app are saved in PostgreSQL.

To try the app without installing PostgreSQL or Docker, start the API with the in-memory demo database instead:

```sh
SPRING_PROFILES_ACTIVE=demo ./mvnw -f backend/pom.xml spring-boot:run
```

The demo profile resets its data when the API stops; use the default PostgreSQL configuration for persistent listings.

## Production deployment

The app can be deployed with a Vercel frontend, a Render backend, and Render PostgreSQL. Keep provider credentials in their dashboards; never commit them to this repository.

### Render PostgreSQL

Create a PostgreSQL database in Render. Use its internal hostname for a Render web service in the same region, or its external hostname when connecting from outside Render. Set `DB_URL` to a PostgreSQL JDBC URL in this form:

```text
jdbc:postgresql://HOST:PORT/DATABASE?sslmode=require
```

Use the database's host, port, database name, username, and password from the Render dashboard. If Render's connection string is provided in `postgres://` or `postgresql://` form, convert it to JDBC form by changing the scheme to `jdbc:postgresql://` and retaining the host, port, and database path. Set `DB_USERNAME` and `DB_PASSWORD` to the database credentials. Internal Render connections may omit `sslmode=require` if SSL is not enabled for that connection. The backend reads these variables and Render's `PORT`.

### Render backend

Create a web service from this repository and select **Docker** as the runtime. Use the repository root as the build context and the root `Dockerfile`; set the health-check path to `/api/health`.

Set these Render environment variables:

| Variable | Value |
| --- | --- |
| `DB_URL` | Render PostgreSQL JDBC URL described above |
| `DB_USERNAME` | Render PostgreSQL username |
| `DB_PASSWORD` | Render PostgreSQL password |
| `CORS_ALLOWED_ORIGINS` | The production Vercel origin, for example `https://your-app.vercel.app` |
| `UPLOADS_DIRECTORY` | `/app/uploads` when a persistent disk is mounted there |

Uploaded images are stored on the backend filesystem. Render's filesystem is ephemeral by default, so attach a persistent disk mounted at `/app/uploads` before accepting real photo uploads. Render persistent disks require a paid web-service plan; without a disk or external object storage, uploaded photos can disappear after a restart or deploy.

### Vercel frontend

Import the same GitHub repository, set the project root directory to `frontend`, and use the Vite defaults (`npm run build`, output directory `dist`).

For session-based sign-in to work reliably across browsers, route API and image requests through the Vercel origin instead of calling the Render hostname directly. After Render provides the backend URL, add `frontend/vercel.json` with rewrites for `/api/:path*` to `https://YOUR-RENDER-SERVICE.onrender.com/api/:path*` and `/uploads/:path*` to `https://YOUR-RENDER-SERVICE.onrender.com/uploads/:path*`; replace the example hostname with the actual Render service URL. Leave `VITE_API_BASE_URL` unset in Vercel so the frontend uses these same-origin paths. Redeploy Vercel after adding the rewrites.

Do not use the development server (`npm run dev`) as the production frontend. After deployment, verify sign-up/sign-in, listing creation, and photo upload using the Vercel URL.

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
