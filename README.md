# CSFlipp

CS2 skin flip tracker — log buy/sell trades, track profit, ROI, and marketplace stats.

## Stack

| Layer    | Tech                              |
|----------|-----------------------------------|
| Frontend | React 19, Vite, Tailwind CSS v4   |
| Backend  | Node.js, Express 5, Mongoose      |
| Database | MongoDB Atlas                     |
| Auth     | JWT (7-day expiry)                |
| Charts   | Recharts                          |
| State    | Zustand                           |

---

## Local setup

### Prerequisites

- Node.js 18+
- A MongoDB Atlas cluster (free tier works)

### 1. Clone

```bash
git clone https://github.com/your-username/csflipp.git
cd csflipp
```

### 2. Server

```bash
cd server
cp .env.example .env        # fill in MONGO_URI and JWT_SECRET
npm install
npm run dev                 # nodemon, port 5000
```

### 3. Client

```bash
cd client
cp .env.example .env        # set VITE_API_URL=http://localhost:5000/api
npm install
npm run dev                 # Vite, port 5173
```

Open [http://localhost:5173](http://localhost:5173).

---

## Environment variables

### `server/.env`

| Variable    | Description                        |
|-------------|------------------------------------|
| `PORT`      | HTTP port (default 5000)           |
| `MONGO_URI` | MongoDB connection string          |
| `JWT_SECRET`| Secret used to sign JWTs           |

### `client/.env`

| Variable       | Description              |
|----------------|--------------------------|
| `VITE_API_URL` | Full base URL of the API |

---

## Deploy

### Backend → Railway

1. Create a new Railway project, connect this repo, set root to `/server`.
2. Add env vars: `MONGO_URI`, `JWT_SECRET`, `PORT`.
3. Railway detects the `Procfile` and runs `node index.js`.

### Frontend → Vercel

1. Import the repo on Vercel, set root to `/client`.
2. Framework preset: **Vite**.
3. Add env var: `VITE_API_URL` pointing to your Railway URL.
4. `vercel.json` handles SPA client-side routing automatically.

---

## API reference

| Method | Route               | Auth | Description           |
|--------|---------------------|------|-----------------------|
| POST   | /api/auth/register  | —    | Register              |
| POST   | /api/auth/login     | —    | Login, returns JWT    |
| POST   | /api/auth/logout    | —    | Stateless logout      |
| GET    | /api/flips          | ✓    | List user flips       |
| POST   | /api/flips          | ✓    | Create flip           |
| PUT    | /api/flips/:id      | ✓    | Update flip           |
| DELETE | /api/flips/:id      | ✓    | Delete flip           |
| GET    | /api/stats          | ✓    | Aggregated stats      |
| POST   | /api/import/csv     | ✓    | Bulk import from CSV  |

## CSV import format

```csv
skin,wear,stattrak,marketplace,buy_price,sell_price,date,note
AK-47 | Redline,FT,false,skinport,15.00,22.00,2024-01-15,bought low
```

Download the template from the Import section in the app.
