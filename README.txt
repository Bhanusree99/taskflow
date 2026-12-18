# TaskFlow

A full-stack task management app with login, task CRUD, and real-time sync.

## Features
- Sign up / sign in (bcrypt + JWT)
- Create, edit, complete, and delete tasks
- Priority, due dates, filters, and search
- Live updates across tabs and devices (Socket.IO)
- Responsive layout with dark mode

## Tech Stack
- Backend: Node.js, Express, SQLite (better-sqlite3)
- Auth: bcryptjs, jsonwebtoken
- Real-time: Socket.IO
- Frontend: HTML, CSS, vanilla JavaScript

## Requirements
- Node.js 18 or newer

## Setup
1. `npm install`
2. `npm start`
3. Open http://localhost:3000

## Environment Variables
- `JWT_SECRET`: secret for signing tokens (set a strong value in production)
- `PORT`: server port (default 3000)

## Project Structure
- `server.js`: API, auth, database, WebSocket
- `public/index.html`: user interface
- `public/api.js`: client that calls the API

## API Endpoints
- `POST /api/register`: create an account
- `POST /api/login`: sign in, returns a token
- `GET /api/tasks`: list your tasks
- `POST /api/tasks`: create a task
- `PATCH /api/tasks/:id`: update a task
- `DELETE /api/tasks/:id`: delete a task

Task routes need the header `Authorization: Bearer <token>`.

## Troubleshooting
- `better-sqlite3` install fails on Windows: it first downloads a prebuilt binary. If that times out, npm tries to compile it locally, which requires Visual Studio C++ build tools. In Visual Studio Installer, install the **Desktop development with C++** workload, including an MSVC toolset and Windows SDK, then rerun `npm install`. Alternatively, restore access to the prebuilt binary download (for example, check your network or proxy settings) and rerun `npm install`.
- Port already in use: run with `PORT=4000 npm start`.