import os
import uuid
from datetime import datetime, timedelta, timezone
from functools import wraps

from flask import Flask, request, jsonify, g, abort
from flask_cors import CORS
import jwt


# ---------------------
# Config
# ---------------------
SECRET_KEY = os.environ.get("JWT_SECRET", "secret")
TOKEN_EXPIRES_MIN = int(os.environ.get("TOKEN_EXPIRES_MIN", "120"))  # 2 saat

app = Flask(__name__)
CORS(app, supports_credentials=True)


# ---------------------
# In-memory kullanıcılar
# ---------------------
USERS = {
    "admin": {
        "userName": "admin",
        "password": "admin123",
        "name": "Admin Kullanıcı",
        "role": "admin",
    },
    "reader": {
        "userName": "reader",
        "password": "reader123",
        "name": "Reader Kullanıcı",
        "role": "reader",
    },
}

# taskId -> task
# Task şeması: {
#   "taskId": str,
#   "taskName": str,
#   "taskDescription": str,
#   "userName": str,
#   "taskDate": ISO8601 string,
#   "durationInHour": int,
#   "createdAt": ISO8601,
#   "updatedAt": ISO8601,
# }

TASKS = {}


# ---------------------
# Yardımcılar
# ---------------------
def _now_iso():
    return datetime.utcnow().isoformat() + "Z"


def create_token(user):
    now = datetime.now(timezone.utc)
    payload = {
        "sub": user["userName"],
        "name": user["name"],
        "role": user["role"],
        "iat": now,
        "exp": now + timedelta(minutes=TOKEN_EXPIRES_MIN),
    }
    return jwt.encode(payload, SECRET_KEY, algorithm="HS256")


def decode_token(token: str):
    return jwt.decode(token, SECRET_KEY, algorithms=["HS256"])  # raises on error


def auth_required(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        auth = request.headers.get("Authorization", "")
        if not auth.startswith("Bearer "):
            abort(401, description="Authorization header missing or invalid")

        token = auth.split(" ", 1)[1]
        try:
            claims = decode_token(token)
        except jwt.ExpiredSignatureError:
            abort(401, description="Token expired")
        except jwt.InvalidTokenError:
            abort(401, description="Invalid token")

        g.user = {
            "userName": claims.get("sub"),
            "name": claims.get("name"),
            "role": claims.get("role"),
        }
        return f(*args, **kwargs)

    return wrapper


def is_owner(task, userName):
    return task and task.get("userName") == userName


def validate_task_input(data):
    errors = []

    # Zorunlu alanlar
    for field in ["taskName", "taskDescription", "taskDate", "durationInHour"]:
        if field not in data:
            errors.append(f"Missing field: {field}")

    if errors:
        return False, ", ".join(errors)

    try:
        duration = int(data.get("durationInHour", 0))
    except (TypeError, ValueError):
        return False, "durationInHour must be integer"

    if duration < 2:
        return False, "durationInHour must be >= 2"

    if len((data.get("taskDescription") or "")) < 10:
        return False, "taskDescription length must be >= 10"

    # taskDate doğruluğunu en azından parse etmeye çalışalım
    try:
        # ISO veya 'YYYY-MM-DD' benzeri formatlar kabul
        datetime.fromisoformat(str(data["taskDate"]).replace("Z", "+00:00"))
    except Exception:
        return False, "taskDate must be ISO 8601 (e.g. 2025-08-21T10:00:00Z)"

    return True, None


# ---------------------
# Error Codes JSON
# ---------------------
@app.errorhandler(400)
def _400(e):
    return jsonify({"error": str(e.description or "Bad Request")}), 400


@app.errorhandler(401)
def _401(e):
    return jsonify({"error": str(e.description or "Unauthorized")}), 401


@app.errorhandler(403)
def _403(e):
    return jsonify({"error": str(e.description or "Forbidden")}), 403


@app.errorhandler(404)
def _404(e):
    return jsonify({"error": str(e.description or "Not Found")}), 404


# ---------------------
# Public endpoint (anon)
# ---------------------
@app.get("/public/ping")
def public_ping():
    return jsonify({"message": "pong"})


@app.get("/")
def home():
    return """
    <html>
        <head><title>Flask Server</title></head>
        <body style="font-family: Arial, sans-serif; text-align: center; margin-top: 50px;">
            <h1>✅ Backend is running!</h1>
            <p>You have reached the Flask server home page.</p>
         
            <p>Try <a href="/public/ping">/public/ping</a> for a quick test.</p>
        </body>
    </html>
    """

# ---------------------
# Auth
# ---------------------
@app.post("/login")
def login():
    data = request.get_json(force=True, silent=True) or {}
    userName = data.get("userName")
    password = data.get("password")

    user = USERS.get(str(userName or ""))
    if not user or user.get("password") != password:
        abort(401, description="Kullanıcı adı veya şifre hatalı")

    token = create_token(user)
    return jsonify({
        "token": token,
        "user": {
            "userName": user["userName"],
            "name": user["name"],
            "role": user["role"],
        }
    })


# ---------------------
# Tasks
# ---------------------
@app.post("/tasks")
@auth_required
def create_task():
    data = request.get_json(force=True, silent=True) or {}
    ok, err = validate_task_input(data)
    if not ok:
        abort(400, description=err)

    tid = str(uuid.uuid4())
    task = {
        "taskId": tid,
        "taskName": data["taskName"],
        "taskDescription": data["taskDescription"],
        "userName": g.user["userName"],  # Frontend’den gelene bakma
        "taskDate": str(data["taskDate"]),  # FE ISO string göndermeli
        "durationInHour": int(data["durationInHour"]),
        "createdAt": _now_iso(),
        "updatedAt": _now_iso(),
    }
    TASKS[tid] = task
    return jsonify(task), 201


@app.put("/tasks/<taskId>")
@auth_required
def update_task(taskId):
    task = TASKS.get(taskId)
    if not task:
        abort(404, description="Task not found")

    # Yetki: admin her şeyi güncelleyebilir; reader sadece sahibi ise
    role = g.user.get("role")
    owner_ok = is_owner(task, g.user["userName"])
    if not (role == "admin" or owner_ok):
        abort(403, description="Bu görevi güncelleme yetkiniz yok")

    data = request.get_json(force=True, silent=True) or {}
    ok, err = validate_task_input(data)
    if not ok:
        abort(400, description=err)

    task.update(
        {
            "taskName": data["taskName"],
            "taskDescription": data["taskDescription"],
            "taskDate": str(data["taskDate"]),
            "durationInHour": int(data["durationInHour"]),
            "updatedAt": _now_iso(),
        }
    )
    return jsonify(task)


@app.delete("/tasks/<taskId>")
@auth_required
def delete_task(taskId):
    task = TASKS.get(taskId)
    if not task:
        abort(404, description="Task not found")

    # Yalnızca sahibi silebilir (admin dahil herkes için aynı kural)
    if not is_owner(task, g.user["userName"]):
        abort(403, description="Bu görevi silme yetkiniz yok")

    del TASKS[taskId]
    return jsonify({"deleted": True, "taskId": taskId})


@app.get("/tasks/<taskId>")
@auth_required
def get_task(taskId):
    task = TASKS.get(taskId)
    if not task:
        abort(404, description="Task not found")

    if not is_owner(task, g.user["userName"]):
        abort(403, description="Bu görevi görüntüleme yetkiniz yok")

    return jsonify(task)


@app.get("/tasks")
@auth_required
def list_tasks():
    # server-side pagination + basit arama + sıralama
    try:
        page = int(request.args.get("page", 0))
        page_size = int(request.args.get("page_size", 10))
    except ValueError:
        abort(400, description="page ve page_size integer olmalı")

    search = (request.args.get("search") or "").strip().lower()
    sort_by = request.args.get("sort_by", "taskDate")  # taskDate | taskName
    sort_dir = request.args.get("sort_dir", "desc")    # asc | desc

    # Yalnızca kendi task’ları
    user_tasks = [
        t for t in TASKS.values()
        if t.get("userName") == g.user["userName"]
    ]

    # Arama
    if search:
        def _match(t):
            return (
                search in (t.get("taskName", "").lower())
                or search in (t.get("taskDescription", "").lower())
            )

        user_tasks = list(filter(_match, user_tasks))

    # Sıralama
    reverse = sort_dir.lower() == "desc"
    if sort_by == "taskName":
        user_tasks.sort(key=lambda x: x.get("taskName", "").lower(), reverse=reverse)
    else:  # taskDate default
        # ISO tarihleri string olarak karşılaştırmak çoğu durumda yeterli
        user_tasks.sort(key=lambda x: x.get("taskDate", ""), reverse=reverse)

    total = len(user_tasks)
    start = page * page_size
    end = start + page_size
    items = user_tasks[start:end]

    return jsonify({
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
    })


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5001, debug=True)
