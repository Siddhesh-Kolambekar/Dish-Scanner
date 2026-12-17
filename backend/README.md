# Dish Scanner API

Node.js + Express 5 API. Users are stored in MongoDB (Mongoose); dishes in
Firebase Realtime Database. Private dishes and QR tokens are encrypted with
AES-256-GCM.

## Setup

```bash
cd backend
npm install
cp .env.example .env   # fill in every value; the server refuses to start otherwise
npm run dev
```

All settings are validated at startup in `src/config/env.js`. Both encryption
keys must be 32 random bytes, Base64-encoded (the command is in `.env.example`).
`CLIENT_URL` is required when `NODE_ENV=production`.

## Scripts

| Script                          | Purpose                                     |
| ------------------------------- | ------------------------------------------- |
| `npm start` / `npm run dev`     | Run the API (`dev` restarts on change)      |
| `npm run lint`                  | ESLint                                      |
| `npm run format:check`          | Prettier check (`npm run format` to fix)    |
| `npm run check:firebase`        | Verify the Firebase connection              |
| `npm run migrate:shared-dishes` | One-off migration for the shared-dish index |

## Structure

```
src/
├── server.js        Connects to MongoDB, starts the HTTP server
├── app.js           Express app: security headers, CORS, routes, error handling
├── config/          env validation, MongoDB and Firebase connections
├── routes/          URL -> controller wiring (*.routes.js)
├── controllers/     Thin HTTP layer: read the request, call a service, respond
├── services/        Business rules (auth, dishes, sharing, QR, user search)
├── repositories/    The only code that talks to Firebase / the User model
├── validators/      Input checks (zod schemas and small predicates)
├── middleware/      Auth, async wrapper, central error handler
├── models/          Mongoose models
├── utils/           HttpError, logger, AES-GCM codecs, formatters, access checks
├── scripts/         CLI tools
└── types.js         Shared JSDoc typedefs
```

Layering: routes -> controllers -> services -> repositories. Services throw
`HttpError`; the central error handler turns it into `{ "message": ... }`.
Unexpected errors are logged and return a 500 with the endpoint's failure message.

## Endpoints

Auth: `POST /api/register`, `POST /api/login` (rate limited).
Users: `GET /api/users/search`.
Dishes (`/api/dishes`): `GET /public`, `GET /private`, `GET /shared`,
`GET /shared-by-me`, `GET /`, `POST /`, `POST /scan`,
`GET|PUT|DELETE /:id`, `POST|GET|DELETE /:id/qr`,
`POST|DELETE /:id/share`, `DELETE /:id/share/:userId`.
