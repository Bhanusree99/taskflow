// Drop-in replacement for the localStorage "api" object, backed by the server.
// Needs <script src="/socket.io/socket.io.js"></script> loaded first.
const api = (() => {
  let token = localStorage.getItem("tf:token");
  let user = JSON.parse(localStorage.getItem("tf:user") || "null");
  let tasks = [], socket = null;
  const self = { onChange: null };

  const req = async (method, path, body) => {
    const r = await fetch("/api" + path, {
      method,
      headers: { "Content-Type": "application/json", ...(token && { Authorization: "Bearer " + token }) },
      body: body && JSON.stringify(body)
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { if (r.status === 401 && token) self.logout(); throw Error(d.error || "Request failed"); }
    return d;
  };
  const refresh = async () => { tasks = await req("GET", "/tasks"); self.onChange && self.onChange(); };
  const connect = () => {
    if (socket) socket.disconnect();
    socket = io({ auth: { token } });
    socket.on("tasks", () => refresh().catch(() => {}));
  };
  const start = async d => {
    token = d.token; user = d.user;
    localStorage.setItem("tf:token", token); localStorage.setItem("tf:user", JSON.stringify(user));
    connect(); await refresh(); return user;
  };

  Object.assign(self, {
    register: (name, email, password) => req("POST", "/register", { name, email, password }).then(start),
    login: (email, password) => req("POST", "/login", { email, password }).then(start),
    logout() {
      token = user = socket = null; tasks = [];
      localStorage.removeItem("tf:token"); localStorage.removeItem("tf:user");
      self.onChange && self.onChange();
    },
    me: () => user,
    list: () => tasks,
    create: (_uid, d) => req("POST", "/tasks", d).then(refresh),
    update: (_uid, id, patch) => req("PATCH", "/tasks/" + id, patch).then(refresh),
    remove: (_uid, id) => req("DELETE", "/tasks/" + id).then(refresh)
  });

  if (token) { connect(); refresh().catch(() => {}); }
  return self;
})();