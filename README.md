# Dish Scanner

Scan a dish's QR code to see its ingredients and calories. Users can create
public or private dishes, share them with other users, and generate or revoke QR codes.

- [`frontend/`](frontend/README.md): React 18, Vite, Tailwind
- [`backend/`](backend/README.md): Express 5, MongoDB, Firebase Realtime Database

## Quick start

```bash
cd backend  && npm install && cp .env.example .env && npm run dev
cd frontend && npm install && cp .env.example .env && npm run dev
```

## Code style

Prettier settings live in `.prettierrc.json` at the repo root. Each package has
`npm run lint` and `npm run format:check`.

- Files and folders: `kebab-case`; React component files: `PascalCase.jsx`
- Types: JSDoc, plus runtime validation (zod) on the backend
- API errors: `{ "message": string }` with a matching HTTP status
