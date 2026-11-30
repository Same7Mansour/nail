# Nail Health Frontend

React + Vite frontend scaffolded in a separate `frontend` folder so it stays isolated from the backend.

## Run

1. Install dependencies with `npm install`
2. Copy `.env.example` to `.env` if you need to change API URLs
3. Start the app with `npm run dev`

## Current backend-aligned notes

- Patient profile create/get/update is supported.
- Doctor profile update API is missing in the backend.
- Admin profile update API is missing in the backend.
- Admin user-management CRUD APIs are missing in the backend.
- Patient appointment creation requires a `doctor` id because the backend does not expose a doctor list for patients.
- Analysis details are derived from list endpoints because there is no `GET /api/analysis/:id`.
- Landing page styling is intentionally lightweight until the reference design image is provided.
