const API_BASE =
  window.location.port === "8000" ? "/api" : "http://127.0.0.1:8000/api";

function extraerMensajeError(data) {
  if (!data || !data.detail) return "Ocurrió un error inesperado.";
  if (typeof data.detail === "string") return data.detail;
  if (Array.isArray(data.detail) && data.detail.length > 0) {
    return data.detail[0].msg.replace("Value error, ", "");
  }
  return "Verifica los datos ingresados.";
}

const loginForm = document.getElementById("login-form");
const registroForm = document.getElementById("registro-form");

if (loginForm && registroForm) {
  const tokenExistente = localStorage.getItem("access_token");
  if (tokenExistente) {
    window.location.href = "dashboard.html";
  }

  const tabLogin = document.getElementById("tab-login");
  const tabRegistro = document.getElementById("tab-registro");
  const alerta = document.getElementById("alerta");

  function mostrarAlerta(mensaje, tipo = "error") {
    alerta.textContent = mensaje;
    alerta.className = `alerta ${tipo}`;
  }

  function limpiarAlerta() {
    alerta.className = "alerta oculto";
    alerta.textContent = "";
  }

  function activarTab(modo) {
    limpiarAlerta();
    if (modo === "login") {
      tabLogin.classList.add("active");
      tabRegistro.classList.remove("active");
      loginForm.classList.remove("oculto");
      registroForm.classList.add("oculto");
    } else {
      tabRegistro.classList.add("active");
      tabLogin.classList.remove("active");
      registroForm.classList.remove("oculto");
      loginForm.classList.add("oculto");
    }
  }

  tabLogin.addEventListener("click", () => activarTab("login"));
  tabRegistro.addEventListener("click", () => activarTab("registro"));

  registroForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    limpiarAlerta();

    const nombre = document.getElementById("reg-nombre").value.trim();
    const apellido = document.getElementById("reg-apellido").value.trim();
    const correo = document.getElementById("reg-correo").value.trim();
    const password = document.getElementById("reg-password").value;
    const confirmar_password = document.getElementById("reg-confirmar").value;

    if (password !== confirmar_password) {
      mostrarAlerta("Las contraseñas no coinciden.", "error");
      return;
    }

    const btn = document.getElementById("btn-registro");
    btn.disabled = true;

    try {
      const resp = await fetch(`${API_BASE}/auth/registro`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre,
          apellido,
          correo,
          password,
          confirmar_password,
        }),
      });

      const data = await resp.json();
      if (!resp.ok) {
        mostrarAlerta(extraerMensajeError(data), "error");
        return;
      }

      registroForm.reset();
      activarTab("login");
      document.getElementById("login-correo").value = correo;
      mostrarAlerta(
        "Cuenta creada correctamente. Ahora puedes iniciar sesión.",
        "exito"
      );
    } catch {
      mostrarAlerta("No se pudo conectar con el servidor FastAPI.", "error");
    } finally {
      btn.disabled = false;
    }
  });

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    limpiarAlerta();

    const correo = document.getElementById("login-correo").value.trim();
    const password = document.getElementById("login-password").value;
    const btn = document.getElementById("btn-login");
    btn.disabled = true;

    try {
      const resp = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ correo, password }),
      });

      const data = await resp.json();
      if (!resp.ok) {
        mostrarAlerta(extraerMensajeError(data), "error");
        return;
      }

      localStorage.setItem("access_token", data.access_token);
      localStorage.setItem("usuario", JSON.stringify(data.usuario));
      window.location.href = "dashboard.html";
    } catch {
      mostrarAlerta("No se pudo conectar con el servidor FastAPI.", "error");
    } finally {
      btn.disabled = false;
    }
  });
}

const gridPokemon = document.getElementById("pokemon-grid");

if (gridPokemon) {
  const token = localStorage.getItem("access_token");
  if (!token) {
    window.location.href = "index.html";
  }

  const usuarioGuardado = JSON.parse(localStorage.getItem("usuario") || "{}");
  const etiquetaUsuario = document.getElementById("nombre-usuario");
  const btnLogout = document.getElementById("btn-logout");
  const inputBusqueda = document.getElementById("input-busqueda");
  const estadoResultados = document.getElementById("estado-resultados");

  if (usuarioGuardado.nombre) {
    etiquetaUsuario.textContent = `${usuarioGuardado.nombre} ${usuarioGuardado.apellido}`;
  }

  function cerrarSesion() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("usuario");
    window.location.href = "index.html";
  }

  btnLogout.addEventListener("click", cerrarSesion);

  function renderizarTarjetas(lista) {
    gridPokemon.innerHTML = "";

    lista.forEach((p) => {
      const card = document.createElement("article");
      card.className = "poke-card";

      const numero = `#${String(p.id).padStart(3, "0")}`;
      const chipsTipos = p.tipos
        .map((tipo) => `<span class="tipo-chip">${tipo}</span>`)
        .join("");

      card.innerHTML = `
        <div class="poke-top">
          <span>${numero}</span>
          <span>${p.altura_m} m · ${p.peso_kg} kg</span>
        </div>
        <div class="poke-img-box">
          <img src="${p.imagen}" alt="${p.nombre}" loading="lazy" />
        </div>
        <h3 class="poke-nombre">${p.nombre}</h3>
        <div class="tipos-lista">${chipsTipos}</div>
        <div class="poke-stats">
          <span><strong>HP:</strong> ${p.stats.hp}</span>
          <span><strong>Ataque:</strong> ${p.stats.ataque}</span>
          <span><strong>Defensa:</strong> ${p.stats.defensa}</span>
          <span><strong>Velocidad:</strong> ${p.stats.velocidad}</span>
        </div>
      `;
      gridPokemon.appendChild(card);
    });
  }

  let controladorActual = null;

  async function consultarPokemon(termino = "") {
    if (controladorActual) {
      controladorActual.abort();
    }
    controladorActual = new AbortController();

    const limpio = termino.trim();
    const url = limpio
      ? `${API_BASE}/pokemon/buscar?q=${encodeURIComponent(limpio)}`
      : `${API_BASE}/pokemon?limite=12`;

    estadoResultados.textContent = limpio
      ? `Consultando "${limpio}" en PokéAPI...`
      : "Cargando Pokémon iniciales...";

    try {
      const resp = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
        signal: controladorActual.signal,
      });

      if (resp.status === 401) {
        cerrarSesion();
        return;
      }

      const data = await resp.json();
      if (!resp.ok) {
        estadoResultados.textContent = extraerMensajeError(data);
        gridPokemon.innerHTML = "";
        return;
      }

      const resultados = data.resultados || [];
      renderizarTarjetas(resultados);

      if (resultados.length === 0) {
        estadoResultados.textContent = `No se encontraron resultados en PokéAPI para "${limpio}".`;
      } else if (limpio) {
        estadoResultados.textContent = `Se encontraron ${resultados.length} resultado(s) para "${limpio}".`;
      } else {
        estadoResultados.textContent = `Mostrando ${resultados.length} Pokémon iniciales desde PokéAPI.`;
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        estadoResultados.textContent =
          "Error de comunicación con el backend en FastAPI.";
      }
    }
  }

  let temporizadorDebounce = null;
  inputBusqueda.addEventListener("input", (e) => {
    clearTimeout(temporizadorDebounce);
    temporizadorDebounce = setTimeout(() => {
      consultarPokemon(e.target.value);
    }, 320);
  });

  consultarPokemon();
}
