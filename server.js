const express = require("express"), http = require("http"), crypto = require("crypto"), fs = require("fs");
const bcrypt = require("bcryptjs"), jwt = require("jsonwebtoken");
const { Server } = require("socket.io");

const SECRET = process.env.JWT_SECRET || "dev-secret-change-me";

// Simple JSON-file database (no native modules, works on any Node version)
const FILE = process.env.DATA_FILE || "data.json";
let data = { users: [], tasks: [] };
try { data = JSON.parse(fs.readFileSync(FILE, "utf8")); } catch {}
const save = () => fs.writeFileSync(FILE, JSON.stringify(data, null, 2));

const app = express(), server = http.createServer(app), io = new Server(server);
app.use(express.json());
app.use(express.static("public"));

const PRIORITIES = ["low", "medium", "high"];
const sign = u => jwt.sign({ id: u.id }, SECRET, { expiresIn: "7d" });
const pub = u => ({ id: u.id, name: u.name, email: u.email });
const bad = (res, msg, code = 400) => res.status(code).json({ error: msg });

// Authentication middleware: verifies the JWT and sets req.uid
function auth(req, res, next) {
  try { req.uid = jwt.verify((req.headers.authorization || "").slice(7), SECRET).id; next(); }
  catch { bad(res, "Unauthorized", 401); }
}

app.post("/api/register", async (req, res) => {
  const { name = "", email = "", password = "" } = req.body;
  const e = email.trim().toLowerCase();
  if (!name.trim() || !e.includes("@")) return bad(res, "Enter a name and a valid email.");
  if (password.length < 6) return bad(res, "Password must be at least 6 characters.");
  if (data.users.some(u => u.email === e)) return bad(res, "That email is already registered.");
  const u = { id: crypto.randomUUID(), name: name.trim(), email: e, hash: await bcrypt.hash(password, 10) };
  data.users.push(u); save();
  res.json({ token: sign(u), user: pub(u) });
});

app.post("/api/login", async (req, res) => {
  const { email = "", password = "" } = req.body;
  const u = data.users.find(x => x.email === email.trim().toLowerCase());
  if (!u || !(await bcrypt.compare(password, u.hash))) return bad(res, "Wrong email or password.", 401);
  res.json({ token: sign(u), user: pub(u) });
});

// Authorization: every query is scoped to req.uid
app.get("/api/tasks", auth, (req, res) => {
  res.json(data.tasks.filter(t => t.userId === req.uid));
});

app.post("/api/tasks", auth, (req, res) => {
  const { title = "", priority = "medium", due = "" } = req.body;
  if (!title.trim() || title.length > 200) return bad(res, "Title is required (max 200 characters).");
  if (!PRIORITIES.includes(priority)) return bad(res, "Invalid priority.");
  const t = { id: crypto.randomUUID(), userId: req.uid, title: title.trim(), priority, due, done: false, created: Date.now() };
  data.tasks.push(t); save();
  io.to(req.uid).emit("tasks");
  res.status(201).json(t);
});

app.patch("/api/tasks/:id", auth, (req, res) => {
  const t = data.tasks.find(x => x.id === req.params.id && x.userId === req.uid);
  if (!t) return bad(res, "Task not found.", 404);
  if (req.body.priority && !PRIORITIES.includes(req.body.priority)) return bad(res, "Invalid priority.");
  if ("title" in req.body && !String(req.body.title).trim()) return bad(res, "Title is required.");
  for (const f of ["title", "priority", "due"]) if (f in req.body) t[f] = req.body[f];
  if ("done" in req.body) t.done = !!req.body.done;
  save();
  io.to(req.uid).emit("tasks");
  res.json({ ok: true });
});

app.delete("/api/tasks/:id", auth, (req, res) => {
  const before = data.tasks.length;
  data.tasks = data.tasks.filter(x => !(x.id === req.params.id && x.userId === req.uid));
  if (data.tasks.length === before) return bad(res, "Task not found.", 404);
  save();
  io.to(req.uid).emit("tasks");
  res.json({ ok: true });
});

// Real-time: each socket joins a private room named after its user
io.use((socket, next) => {
  try { socket.uid = jwt.verify(socket.handshake.auth.token, SECRET).id; next(); }
  catch { next(new Error("Unauthorized")); }
});
io.on("connection", s => s.join(s.uid));

server.listen(process.env.PORT || 3000, () => console.log("TaskFlow on http://localhost:3000"));