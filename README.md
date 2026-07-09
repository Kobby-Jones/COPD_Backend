# COPD Risk Prediction — Backend

Production-ready NestJS backend for the COPD Risk Prediction System frontend. Implements every
endpoint the frontend's `services/api.ts` mock layer expects, backed by a real database, JWT auth,
validation, Swagger docs, and file/report generation.

It also ships **two detection modes** end-to-end at the API/data layer:

1. **Clinical questionnaire model** (active today) — a deterministic, fully-explainable rule-based
   risk engine that mirrors the trained gradient-boosting ensemble the frontend refers to
   (`GradientBoost Ensemble v2.4.1`). It returns SHAP-style feature contributions and clinical
   recommendations in the exact shape the frontend's Predict / Explainability pages expect.
2. **Respiratory-sound model** (scaffolded, not yet trained) — upload, storage, status tracking, and
   an inference bridge are fully built. Until a model trained on the ICBHI Respiratory Sound
   Database is deployed behind `AUDIO_MODEL_SERVICE_URL`, the analyze endpoint responds with a
   clear `503 MODEL_NOT_READY` instead of a fake result. See [Audio model integration](#audio-model-integration-later) below.

## Quick start

```bash
npm install
cp .env.example .env      # already done for you; edit if needed
npm run seed               # creates a demo clinician account + demo patients
npm run start:dev          # http://localhost:3001/api/v1
```

No external database is required — it uses SQLite by default (file at `data/copd.sqlite`), so the
whole thing runs immediately after `npm install`. Swagger docs: `http://localhost:3001/api/v1/docs`.

Demo login (created by `npm run seed`):
- email: `sarah.mitchell@copdcare.example`
- password: `ChangeMe123!`

## Scripts

| Command | Description |
|---|---|
| `npm run start:dev` | Start with hot-reload |
| `npm run build` | Compile to `dist/` |
| `npm run start:prod` | Run the compiled build |
| `npm run seed` | Populate demo user + patients |
| `npm test` | Unit tests |
| `npm run test:e2e` | End-to-end tests (isolated SQLite DB) |
| `npm run lint` | ESLint |

## Architecture

```
src/
  main.ts                 Bootstrap (Helmet, compression, CORS, Swagger, validation)
  app.module.ts            Root module — wires config, DB, throttling, all feature modules
  config/                  Env loading + validation
  database/                TypeORM setup (sqlite by default, postgres-ready) + seed script
  common/                  Guards, decorators, filters, shared enums/exceptions/utils
  modules/
    auth/                  Register/login/refresh/logout/forgot-reset password (JWT)
    users/                 User profile
    patients/               Patient CRUD, search/filter/pagination, analytics aggregation queries
    predictions/            POST /predictions (clinical + audio modes), history, clinical engine
    respiratory-audio/       Upload/list/analyze/delete breathing-sound recordings (2nd mode)
    dashboard/               Aggregate stats, 30-day trends, recent predictions
    analytics/               Model metrics, feature importance, demographic breakdowns
    reports/                 Report generation + PDF download (pdfkit)
    health/                   Liveness endpoint
```

Every response shape matches what `services/api.ts` in the frontend already returns from its mock
data, so swapping the frontend's mock service calls for real `fetch`/`axios` calls to this API is a
drop-in change. The one intentional addition is that `POST /auth/login` and `/register` now also
return `accessToken` / `refreshToken` — store those and send `Authorization: Bearer <token>` on
subsequent requests.

## Auth

JWT access tokens (default 15 min) + refresh tokens (default 7 days, hashed at rest). All routes
require a Bearer token except `/health`, `/auth/register`, `/auth/login`, `/auth/refresh`,
`/auth/forgot-password`, and `/auth/reset-password` (marked with `@Public()`).

```
POST /api/v1/auth/register        { name, email, password, role?, department?, licenseNumber? }
POST /api/v1/auth/login           { email, password } -> { user, accessToken, refreshToken }
POST /api/v1/auth/refresh         { refreshToken } -> { accessToken, refreshToken }
POST /api/v1/auth/logout          (Bearer) -> invalidates the stored refresh token
POST /api/v1/auth/forgot-password { email } -> always a generic message; logs a reset token
                                     (dev/test env responses also include `devToken` for testing —
                                     no email provider is wired up in this environment)
POST /api/v1/auth/reset-password  { email, token, newPassword }
```

## Clinical prediction model

`src/modules/predictions/engines/clinical-risk.engine.ts` is a deterministic, documented,
easily-replaceable stand-in for a trained model: additive log-odds weights per risk factor →
sigmoid → risk score, with SHAP-style feature contributions and dynamically generated clinical
recommendations. It's intentionally isolated behind one method (`run()`) so a real trained model
(e.g. served from a Python microservice, an ONNX file, or a hosted endpoint) can be swapped in
later without touching controllers, DTOs, or the response contract.

`POST /api/v1/predictions` — same fields as the frontend's `PredictionInput`, plus optional
`patientId` (links + updates the patient's `latestRiskScore`/`latestRiskLevel`) and `mode`
(`"clinical"` default, or `"audio"`).

## Audio model integration (later)

The second detection mode — analyzing an on-device breathing recording with a model trained on the
**ICBHI Respiratory Sound Database** — is fully scaffolded:

- `POST /api/v1/respiratory-audio/upload` — multipart upload (wav/mp3/m4a/ogg/webm/flac, 25MB
  default limit), stores the file under `uploads/audio/` and creates a DB record.
- `POST /api/v1/respiratory-audio/:id/analyze` — runs inference. **Returns `503 MODEL_NOT_READY`
  with a clear message until you configure a trained model.**
- `GET /api/v1/respiratory-audio`, `GET /api/v1/respiratory-audio/:id`, `DELETE .../:id`

Audio ML models (spectrogram/MFCC features + CNN/CRNN classifiers, typically trained with
librosa/torchaudio in Python) aren't trained or hosted inside this Node backend. The intended flow:

1. Train the model (Python) on the ICBHI dataset.
2. Wrap it in a small inference microservice (FastAPI/Flask) that accepts an audio file and returns
   JSON: `{ probability, confidence, baselineProbability, modelVersion, predictedClass, ... }`.
3. Set `AUDIO_MODEL_SERVICE_URL` in `.env` to that service's URL.
4. That's it — `AudioInferenceService` (`src/modules/respiratory-audio/inference/audio-inference.service.ts`)
   picks it up automatically; no other code changes needed.

`POST /api/v1/predictions` with `{ mode: "audio", audioRecordingId }` runs this same flow and
persists the result alongside clinical-mode predictions using the same `Prediction` entity/response
shape (with `detectionMode: "audio"`), so the frontend can render both mode's results with one
component once the missing frontend feature is built.

## Database

SQLite by default (zero setup). To use Postgres instead, set in `.env`:

```
DB_TYPE=postgres
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_DATABASE=copd_prediction
```

A `docker-compose.yml` is included to spin up Postgres if you'd rather not use SQLite.

`synchronize: true` is used in non-production for convenience (matches the pace of a fast-moving
prototype/course project); switch to real migrations before a production Postgres deployment.

## Reports

`POST /api/v1/reports { patientId, type }` generates a PDF (via `pdfkit`) under
`uploads/reports/<id>.pdf` and persists metadata. `type` is one of `individual`, `population`
(pass `patientId: "POPULATION"`), `followup`, `alert`. Download with
`GET /api/v1/reports/:id/download`.

## Environment variables

See `.env.example` for the full list with comments (JWT secrets, DB config, upload limits, audio
model service URL, etc). **Change `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` and
`SEED_ADMIN_PASSWORD` before deploying anywhere real.**

## Docker

```bash
docker compose up --build
```

Builds the API (and, if you switch `DB_TYPE=postgres`, a Postgres container) — see
`docker-compose.yml` / `Dockerfile`.
