# Task Management Project

This project consists of a **Flask backend** and a **React frontend** for managing tasks with authentication, JWT-based authorization, and a simple UI.

---

## 📂 Backend

### 1. Running the Backend
```bash
cd backend
# Create virtual environment
python -m venv .venv
# Activate venv
source .venv/bin/activate   # On Windows: .venv\Scripts\activate
# Install dependencies
pip install -r requirements.txt
# Run server
python app.py
```

### 2. Directory Structure
```
backend/
  ├─ app.py
  └─ requirements.txt
```

Backend runs on: [http://localhost:5001](http://localhost:5000)

---

## Frontend

### 1. Running the Frontend

Create `.env.local` and install the packages:
```bash
cd frontend
echo "VITE_API_URL=http://localhost:5001" > .env.local
npm install
```

Start the dev server:
```bash
npm run dev
```

Frontend runs on: [http://localhost:5173](http://localhost:5173)

---

### 2. Directory Structure
```
src/
  ├─ main.jsx
  ├─ App.jsx
  ├─ api.js
  ├─ auth/AuthContext.jsx
  ├─ components/
  │   ├─ Navbar.jsx
  │   ├─ LoginForm.jsx
  │   └─ TaskDialog.jsx
  └─ pages/
      └─ TasksPage.jsx
```



## 🔌 API Summary

### Authentication
**POST /login**  
Request:
```json
{ "userName": "admin", "password": "admin123" }
```
Responses:
- `200` → `{ token, user }`
- `401` → `{ "error": "Invalid credentials" }`

### Public Endpoint
**GET /public/ping** → `{ "message": "pong" }`

### Task Management
- **GET /tasks?page=0&page_size=10&search=foo&sort_by=taskDate&sort_dir=desc**  
  Returns `{ items, total, page, page_size }`

- **POST /tasks** *(Auth: Bearer)*  
  ```json
  {
    "taskName": "X",
    "taskDescription": "Uzun açıklama...",
    "taskDate": "2025-08-21T12:00:00Z",
    "durationInHour": 3
  }
  ```

- **PUT /tasks/{taskId}** *(Auth: Bearer)*  
  Same body rules. Includes permission checks.

- **DELETE /tasks/{taskId}** *(Auth: Bearer)*  
  Only the task owner can delete.

- **GET /tasks/{taskId}** *(Auth: Bearer)*  
  Only the task owner can view.

---

## 🛠 Notes & Customization

- **JWT Expiry**: Configurable via `TOKEN_EXPIRES_MIN`.  
  In production, set `JWT_SECRET` securely.
- **Date Format**: Use ISO 8601 (`YYYY-MM-DDTHH:mm:ssZ`).  
- **DataGrid**: Currently supports basic search.  
  You can extend with MUI’s `filterModel` for server-side filtering.
- **Persistence**: Data is in-memory.  
  For production, replace with a DB (via ORM/repository).
- **Authorization Rules**: Modify in `update_task` and `delete_task`.

---

## 🚀 Quick Start
- Backend → [http://localhost:5001](http://localhost:5000)  
- Frontend → [http://localhost:5173](http://localhost:5173)  
- Login with:  
  - **admin / admin123**  
  - **reader / reader123**
