# File Upload Microservice

A production-grade Node.js microservice for secure file uploads with async processing, JWT authentication, and PostgreSQL metadata storage.

## Features

- **JWT Authentication** — all endpoints protected with token-based auth
- **Async Processing** — upload jobs queued and processed via BullMQ (Redis-backed)
- **Metadata Storage** — file records persisted in PostgreSQL with full query support
- **Secure Uploads** — file type validation, size limits, and sanitized storage paths

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js |
| Queue | BullMQ + Redis |
| Database | PostgreSQL |
| Auth | JWT |
| Language | JavaScript |

## Getting Started

```bash
# Clone the repo
git clone https://github.com/tanmay0922/file-upload-microservice.git
cd file-upload-microservice

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Add your DB and Redis credentials

# Run
npm start
```

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Create an account (`email`, `password`), returns a JWT |
| POST | `/auth/login` | Get a JWT |
| POST | `/files/upload` | Upload a file (`multipart/form-data`, field `file`; authenticated) |
| GET | `/files` | List your uploaded files (`?limit=&offset=`; authenticated) |
| GET | `/files/:id` | Get file metadata, status and extracted data (authenticated) |

## Architecture

```
Client → Auth Middleware (JWT) → Upload Handler → BullMQ Queue → Worker → PostgreSQL
```

## Author

**Tanmay Upadhyay** — [GitHub](https://github.com/tanmay0922) · [LinkedIn](https://www.linkedin.com/in/tanmay-upadhyay-0b884b203/) · [Portfolio](https://tanmay0922.github.io)
