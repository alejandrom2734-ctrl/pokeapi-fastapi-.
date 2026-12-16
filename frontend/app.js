// ================== Configuración ==================
const API_BASE = "";              // mismo origen (FastAPI sirve el frontend)
const TOKEN_KEY = "token";

// ================== Utilidades ==================
function getToken()    { return localStorage.getItem(TOKEN_KEY); }
function setToken(t)   { localStorage.setItem(TOKEN_KEY, t); }
function clearToken()  { localStorage.removeItem(TOKEN_KEY); }

async function apiFetch(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(API_BASE + path, { ...options, headers });

  let data = null;
  try { data = await res.json(); } catch (_) {}

  if (!res.ok) {
    const msg = (data && (data.detail || data.message)) || `Error ${res.status}`;
    throw new Error(typeof msg === "string" ? msg : JSON.stringify(msg));
  }
  return data;
}

// ================== Página Login / Registro ==================
function initAuthPage() {
  const tabLogin    = document.getElementById("tab-login");
  const tabRegister = document.getElementById("tab-register");
  const loginForm   = document.getElementById("login-form");
  const registerForm= document.getElementById("register-form");
  const loginError  = document.getElementById("login-error");
  const registerError = document.getElementById("register-error");
  const registerOk  = document.getElementById("register-ok");

  function showTab(which) {
    tabLogin.classList.toggle("active", which === "login");
    tabRegister.classList.toggle("active", which === "register");
    loginForm.classList.toggle("active", which === "login");
    registerForm.classList.toggle("active", which === "register");
    loginError.textContent = "";
    registerError.textContent = "";
    registerOk.textContent = "";
  }

  tabLogin.addEventListener("click", () => showTab("login"));
  tabRegister.addEventListener("click", () => showTab("register"));

  // Login
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    loginError.textContent = "";
    const email    = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;

    try {
      const data = await apiFetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      const token = data.access_token || data.token;
      if (!token) throw new Error("El servidor no devolvió token");
      setToken(token);
      window.location.href = "dashboard.html";
    } catch (err) {
      loginError.textContent = err.message;
    }
  });

  // Registro
  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    registerError.textContent = "";
    registerOk.textContent = "";

    const email    = document.getElementById("register-email").value.trim();
    const password = document.getElementById("register-password").value;
    const confirmar= document.getElementById("register-confirm").value;

    if (password !== confirmar) {
      registerError.textContent = "Las contraseñas no coinciden";
      return;
    }

    try {
      await apiFetch("/api/auth/registro", {
        method: "POST",
        body: JSON.stringify({
          email,
          password,
          confirmar_password: confirmar,
        }),
      });
      registerOk.textContent = "Cuenta creada. Ya puedes iniciar sesión.";
      registerForm.reset();
      setTimeout(() => showTab("login"), 1200);
    } catch (err) {
      registerError.textContent = err.message;
    }
  });

  // Si ya hay token, ir directo al dashboard
  if (getToken()) window.location.href = "dashboard.html";
}

// ================== Página Dashboard ==================
function initDashboardPage() {
  if (!getToken()) {
    window.location.href = "index.html";
    return;
  }

  const logoutBtn  = document.getElementById("logout-btn");
  const searchInput= document.getElementById("search-input");
  const statusEl   = document.getElementById("search-status");
  const grid       = document.getElementById("pokemon-grid");

  logoutBtn.addEventListener("click", () => {
    clearToken();
    window.location.href = "index.html";
  });

  // Extrae la lista de Pokémon de cualquier forma de respuesta
  function extraerLista(data) {
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.resultados)) return data.resultados;
    if (data && Array.isArray(data.results))    return data.results;
    if (data && Array.isArray(data.pokemon))    return data.pokemon;
    if (data && Array.isArray(data.data))       return data.data;
    return [];
  }

  // Mapa de tipos en español → clase CSS
  const TIPO_CLASE = {
    "Normal":    "normal",
    "Fuego":     "fire",
    "Agua":      "water",
    "Eléctrico": "electric",
    "Planta":    "grass",
    "Hielo":     "ice",
    "Lucha":     "fighting",
    "Veneno":    "poison",
    "Tierra":    "ground",
    "Volador":   "flying",
    "Psíquico":  "psychic",
    "Bicho":     "bug",
    "Roca":      "rock",
    "Fantasma":  "ghost",
    "Dragón":    "dragon",
    "Siniestro": "dark",
    "Acero":     "steel",
    "Hada":      "fairy",
  };

  function renderRespuesta(data) {
    const list  = extraerLista(data);
    const total = (data && typeof data.total === "number") ? data.total : list.length;

    grid.innerHTML = "";

    if (!list.length) {
      statusEl.textContent = "";
      grid.innerHTML = `<div class="empty">Sin resultados</div>`;
      return;
    }

    statusEl.textContent = `${total} Pokémon`;

    list.forEach((p, i) => {
      const name   = p.nombre || p.name || `#${p.id}`;
      const id     = p.id || "";
      const sprite = p.imagen || p.sprite || p.image || "";
      const tipos  = Array.isArray(p.tipos) ? p.tipos : [];

      const pills = tipos.map((t) => {
        const clase = TIPO_CLASE[t] || "normal";
        return `<span class="type-pill type-${clase}">${t}</span>`;
      }).join("");

      const card = document.createElement("article");
      card.className = "card";
      card.style.animationDelay = `${i * 25}ms`;
      card.innerHTML = `
        <div class="sprite-wrap">
          ${sprite
            ? `<img src="${sprite}" alt="${name}" loading="lazy">`
            : `<span class="no-sprite">?</span>`}
        </div>
        <div class="card-info">
          ${id ? `<span class="num">#${String(id).padStart(3, "0")}</span>` : ""}
          <h3>${name}</h3>
          ${pills ? `<div class="types">${pills}</div>` : ""}
        </div>
      `;
      grid.appendChild(card);
    });
  }

  async function loadList() {
    statusEl.textContent = "Cargando Pokémon...";
    grid.innerHTML = "";
    try {
      const data = await apiFetch("/api/pokemon");
      renderRespuesta(data);
    } catch (err) {
      statusEl.textContent = "";
      grid.innerHTML = `<div class="empty">${err.message}</div>`;
    }
  }

  async function search(term) {
    if (!term) return loadList();
    statusEl.textContent = `Buscando "${term}"...`;
    grid.innerHTML = "";
    try {
      const data = await apiFetch(
        `/api/pokemon/buscar?q=${encodeURIComponent(term)}`
      );
      renderRespuesta(data);
    } catch (err) {
      statusEl.textContent = "";
      grid.innerHTML = `<div class="empty">${err.message}</div>`;
    }
  }

  // Debounce de 320 ms (requisito de la guía)
  let debounceTimer = null;
  searchInput.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    const term = searchInput.value.trim();
    debounceTimer = setTimeout(() => search(term), 320);
  });

  loadList();
}

// ================== Arranque ==================
document.addEventListener("DOMContentLoaded", () => {
  if (document.getElementById("login-form")) {
    initAuthPage();
  } else if (document.getElementById("pokemon-grid")) {
    initDashboardPage();
  }
});