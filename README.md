# Medix Cloud Pro

Medix Cloud Pro is a multi-tenant SaaS clinic and pharmacy management system built with Node.js, Express, PostgreSQL, Sequelize, JWT auth, bcrypt, Stripe, and simulated M-Pesa.

## Project Structure

- `package.json` - project dependencies and scripts
- `.env.example` - environment variable template
- `vercel.json` - Vercel deployment config
- `render.yaml` - Render deployment config
- `server/` - backend application
  - `app.js` - Express app and API routes
  - `index.js` - local startup entrypoint
  - `db.js` - Sequelize initialization
  - `config/` - Stripe, M-Pesa, database config
  - `models/` - Sequelize models
  - `middleware/` - auth and tenant middleware
- `api/[...all].js` - Vercel serverless entry
- `public/` - frontend pages and assets

## Local Setup

1. Copy `.env.example` to `.env`
2. Fill the environment values:
   - `DB_HOST`
   - `DB_PORT`
   - `DB_NAME`
   - `DB_USER`
   - `DB_PASSWORD`
   - `JWT_SECRET`
   - `STRIPE_SECRET_KEY`
   - `MPESA_SHORTCODE`
   - `MPESA_API_KEY`

3. Install dependencies:

```powershell
cd c:\medix-cloud-pro
npm install
```

4. Start the app:

```powershell
npm start
```

5. Run system health check:

```powershell
npm run health
```

5. Open the frontend at:

- `http://localhost:4000/login.html`

## Vercel Deployment

1. Push the repository to GitHub.
2. Add the Vercel project and connect the repository.
3. Set Vercel environment variables matching `.env.example`.
4. Vercel build settings are handled by `vercel.json`.

API routes are served under `/api/*`.

## Render Deployment

1. Create a new Web Service on Render.
2. Set the repo and branch.
3. Use `npm install` for build and `npm start` for start command.
4. Add environment variables in the Render dashboard.
5. The provided `render.yaml` contains starter service configuration.

## Notes

- Use `login.html` and `register.html` for authentication.
- The app supports multi-tenant clinics through `clinicId`.
- Stripe is used for payment intent creation.
- M-Pesa STK Push is simulated if no API key is available.
- All API endpoints are prefixed with `/api` for deployments.
