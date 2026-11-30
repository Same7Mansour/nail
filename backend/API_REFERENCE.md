# Smart Nail Backend API Reference

Base URL:
`http://localhost:5000`

Authentication:
- Protected endpoints require header: `Authorization: Bearer <token>`
- Roles used in this project: `admin`, `doctor`, `patient`

## Auth

| Method | Path | Access | Notes |
| --- | --- | --- | --- |
| POST | `/api/auth/admin/register` | Public | Register admin |
| POST | `/api/auth/admin/login` | Public | Login admin |
| POST | `/api/auth/:role/forgot-password` | Public | `role` = `admin` or `doctor` or `patient` |

## Admin

| Method | Path | Access | Notes |
| --- | --- | --- | --- |
| GET | `/api/admin/dashboard` | Admin | Admin dashboard stats |

## Doctor

| Method | Path | Access | Notes |
| --- | --- | --- | --- |
| POST | `/api/doctor/register` | Public | Register doctor |
| POST | `/api/doctor/login` | Public | Login doctor |
| POST | `/api/doctor/forgot-password` | Public | Reset doctor password |
| GET | `/api/doctor/dashboard` | Doctor, Admin | Doctor dashboard |
| GET | `/api/doctor/patients` | Doctor, Admin | Get all patients |
| GET | `/api/doctor/patients/:patientUserId` | Doctor, Admin | Get one patient with analyses |

## Patient

| Method | Path | Access | Notes |
| --- | --- | --- | --- |
| POST | `/api/patient/register` | Public | Register patient |
| POST | `/api/patient/login` | Public | Login patient |
| POST | `/api/patient/profile` | Patient | Create patient profile |
| GET | `/api/patient/profile` | Patient | Get own profile |
| PUT | `/api/patient/profile` | Patient | Update own profile |

## Analysis

| Method | Path | Access | Notes |
| --- | --- | --- | --- |
| POST | `/api/analysis/` | Patient | Upload analysis image using multipart form field `image` |
| GET | `/api/analysis/my` | Patient | Get own analyses |
| GET | `/api/analysis/my-history` | Patient | Get own analysis history |
| GET | `/api/analysis/pending` | Doctor, Admin | Get pending analyses |
| GET | `/api/analysis/` | Doctor, Admin | Get all analyses |
| PUT | `/api/analysis/:id/review` | Doctor, Admin | Review analysis |

## AI

| Method | Path | Access | Notes |
| --- | --- | --- | --- |
| POST | `/api/ai/predict` | Public | Multipart form field `image`; proxies the request to the AI API |
| POST | `/api/ai/analyze` | Public | Accepts either multipart field `image` or JSON body `{ "text": "..." }` |

## Appointments

| Method | Path | Access | Notes |
| --- | --- | --- | --- |
| POST | `/api/appointments/` | Patient | Create appointment |
| GET | `/api/appointments/my` | Patient | Get my appointments |
| GET | `/api/appointments/doctor` | Doctor | Get doctor appointments |
| GET | `/api/appointments/` | Admin | Get all appointments |
| PUT | `/api/appointments/:id/status` | Doctor, Admin | Update appointment status |

## Posts

| Method | Path | Access | Notes |
| --- | --- | --- | --- |
| GET | `/api/posts/` | Public | Get all posts |
| GET | `/api/posts/:id` | Public | Get one post |
| POST | `/api/posts/` | Admin | Create post |
| PUT | `/api/posts/:id` | Admin | Update post |
| DELETE | `/api/posts/:id` | Admin | Delete post |

## Videos

| Method | Path | Access | Notes |
| --- | --- | --- | --- |
| GET | `/api/videos/` | Public | Get all videos |
| GET | `/api/videos/:id` | Public | Get one video |
| POST | `/api/videos/` | Admin | Create video |
| PUT | `/api/videos/:id` | Admin | Update video |
| DELETE | `/api/videos/:id` | Admin | Delete video |

## Reports

| Method | Path | Access | Notes |
| --- | --- | --- | --- |
| GET | `/api/reports/` | Admin | Get all reports |
| GET | `/api/reports/doctor/my` | Doctor | Get doctor's reports |
| GET | `/api/reports/patient/my` | Patient | Get patient's reports |
| GET | `/api/reports/patient/:patientId` | Doctor, Admin | Get reports by patient |
| GET | `/api/reports/:id` | Doctor, Admin, Patient | Get one report |
| POST | `/api/reports/` | Doctor, Admin | Create report |
| PUT | `/api/reports/:id` | Doctor, Admin | Update report |
| DELETE | `/api/reports/:id` | Doctor, Admin | Delete report |

## Upload

| Method | Path | Access | Notes |
| --- | --- | --- | --- |
| POST | `/api/upload/` | Patient | Upload image using multipart form field `image` |

## Static Files

| Method | Path | Access | Notes |
| --- | --- | --- | --- |
| GET | `/uploads/:filename` | Public | Access uploaded file |

## Notes

- The app currently runs on port `5000` by default unless `PORT` is set in `.env`.
- The AI API URL is configured via `AI_API_URL` and defaults to `http://localhost:5001`.
- Route `/` still exists in the app file, but it behaves like a debug/test route and is not recommended for normal API use.
