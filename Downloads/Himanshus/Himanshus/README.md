# Bitespeed Identity Reconciliation

A web service that identifies and consolidates customer contacts across multiple purchases using different email addresses and phone numbers.

## Live Endpoint

**Base URL:** `<YOUR_VERCEL_URL>`

### POST /identify

**Request:**
```json
{
  "email": "mcfly@hillvalley.edu",
  "phoneNumber": "123456"
}
```

**Response:**
```json
{
  "contact": {
    "primaryContatctId": 1,
    "emails": ["lorraine@hillvalley.edu", "mcfly@hillvalley.edu"],
    "phoneNumbers": ["123456"],
    "secondaryContactIds": [23]
  }
}
```

## Tech Stack

- **Runtime:** Node.js with TypeScript
- **Framework:** Express.js
- **Database:** PostgreSQL
- **Hosting:** Vercel

## Local Development

1. Clone the repo
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up a PostgreSQL database and create a `.env` file:
   ```
   DATABASE_URL=postgresql://user:password@localhost:5432/bitespeed
   ```
4. Run the dev server:
   ```bash
   npm run dev
   ```

## Deployment (Vercel)

1. Push to GitHub
2. Import the repo on [vercel.com](https://vercel.com)
3. Add `DATABASE_URL` as an environment variable (use Vercel Postgres, Neon, Supabase, or any PostgreSQL provider)
4. Deploy
