/*!
 * ALI · Asistente de diagnóstico de LALG Producciones — v3.3.0
 * - Capa informativa + consentimiento RGPD (art. 6.1.a y 13) antes de pedir datos
 * - Escapado de todo lo que escribe el usuario (sin inyección HTML)
 * - Analítica sin cookies (Plausible) en lugar de gtag
 * - Configurable desde la etiqueta <script data-*> (un solo archivo para cualquier web)
 */
(() => {
  "use strict";
  if (window.__ALI_LOADED__) return;           // evita duplicados (bug de la v1/v2)
  window.__ALI_LOADED__ = true;

  const tag = document.currentScript || document.querySelector('script[src*="ali"]') || { dataset: {} };
  const d = tag.dataset || {};
  const CONFIG = {
    COLOR: d.color || "#D4AF37",
    COLOR_DARK: d.colorDark || "#1a1a1a",
    EMAIL_DESTINO: d.email || "hola@lalgproducciones2025.com",
    WHATSAPP_NUM: d.whatsapp || "34649056055",
    WEBHOOK: d.webhook || "",
    PRIVACY_URL: d.privacyUrl || "/politica-de-privacidad",
    RESPONSABLE: d.responsable || "LALG Producciones",
    AUTOOPEN_PATH: new RegExp(d.autoopenPath || "\\/diagnostico\\/?$", "i"),
    AUTOOPEN_DELAY: +(d.autoopenDelay || 6000),
    AUTOOPEN_SCROLL_PCT: 25,
    SESSION_FLAG: "ALI_SESSION_OPENED",
    SESSION_CLOSED: "ALI_SESSION_CLOSED",
    PROGRESS_KEY: "ALI_PROGRESS",
    PROGRESS_TTL: 86400000
  };

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const track = (name, props) => {
    try {
      if (typeof window.plausible === "function") window.plausible(name, props ? { props } : undefined);
      else if (typeof window.gtag === "function") window.gtag("event", name, props || {});
    } catch (e) {}
  };

  /* ---------- DOM (shadow DOM: no choca con el CSS de la web) ---------- */
  const root = document.createElement("div");
  root.id = "ali-root";
  document.body.appendChild(root);
  const shadow = root.attachShadow({ mode: "open" });
  const style = document.createElement("style");
  style.textContent = `
  :host{all:initial}
  *{box-sizing:border-box}
  .ali-bubble{position:fixed;right:16px;bottom:16px;z-index:999999;height:56px;padding:0 20px;border-radius:999px;border:0;display:flex;align-items:center;gap:8px;cursor:pointer;
    box-shadow:0 8px 24px rgba(0,0,0,.18);background:${CONFIG.COLOR};color:${CONFIG.COLOR_DARK};font:700 15px/1 system-ui,-apple-system,Segoe UI,Roboto,Arial;transition:transform .2s cubic-bezier(.2,.8,.2,1),box-shadow .2s}
  .ali-bubble:hover{transform:translateY(-2px);box-shadow:0 12px 28px rgba(0,0,0,.25)}
  .ali-bubble:focus-visible,.ali-btn:focus-visible,.ali-close:focus-visible{outline:3px solid ${CONFIG.COLOR_DARK};outline-offset:2px}
  .ali-panel{position:fixed;right:16px;bottom:84px;width:min(400px,92vw);max-height:72vh;background:#fff;border-radius:18px;overflow:hidden;z-index:999999;
    box-shadow:0 20px 60px rgba(0,0,0,.3);display:none;flex-direction:column;font:400 15px/1.5 system-ui,-apple-system,Segoe UI,Roboto,Arial;color:#222}
  .ali-panel.open{display:flex;animation:aliIn .22s cubic-bezier(.2,.8,.2,1)}
  @keyframes aliIn{from{opacity:0;transform:translateY(12px) scale(.98)}to{opacity:1;transform:none}}
  .ali-head{display:flex;align-items:center;gap:10px;padding:14px 16px;background:${CONFIG.COLOR_DARK};color:#fff}
  .ali-dot{width:10px;height:10px;border-radius:50%;background:${CONFIG.COLOR};animation:pulse 2s infinite}
  @keyframes pulse{50%{opacity:.45}}
  .ali-title{font-weight:700}
  .ali-close{margin-left:auto;background:transparent;border:0;cursor:pointer;color:#fff;font-size:20px;line-height:1;padding:4px 8px;border-radius:8px}
  .ali-body{padding:18px;overflow:auto;flex:1}
  .ali-msg{margin:0 0 12px}
  .ali-msg strong{color:${CONFIG.COLOR_DARK}}
  .ali-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
  .ali-btn{display:inline-block;text-align:center;text-decoration:none;background:${CONFIG.COLOR};color:${CONFIG.COLOR_DARK};border:0;border-radius:12px;padding:11px 16px;cursor:pointer;font:600 14px/1.2 inherit;transition:transform .15s}
  .ali-btn:hover{transform:translateY(-1px)}
  .ali-btn[disabled]{opacity:.45;cursor:not-allowed;transform:none}
  .ali-btn.secondary{background:#f1f1f1;color:#333}
  .ali-input{width:100%;border:2px solid #ddd;border-radius:12px;padding:12px 14px;font:inherit}
  .ali-input:focus{outline:0;border-color:${CONFIG.COLOR}}
  .ali-hint{display:block;font-size:13px;color:#666;margin-top:6px}
  .ali-progress{height:6px;background:#f3f3f3;border-radius:999px;overflow:hidden;margin:0 0 16px}
  .ali-progress>i{display:block;height:100%;background:${CONFIG.COLOR};transition:width .3s}
  .ali-summary{background:#fafafa;border:2px solid ${CONFIG.COLOR};border-radius:14px;padding:14px;line-height:1.7}
  .ali-info{font-size:12.5px;line-height:1.5;color:#444;background:#f7f7f7;border-radius:12px;padding:12px;margin:10px 0}
  .ali-info a{color:${CONFIG.COLOR_DARK};font-weight:600}
  .ali-check{display:flex;gap:10px;align-items:flex-start;font-size:13.5px;margin-top:8px;cursor:pointer}
  .ali-check input{margin-top:3px;width:18px;height:18px;accent-color:${CONFIG.COLOR_DARK}}
  .ali-footer{padding:14px 18px 18px;border-top:2px solid #f0f0f0;background:#fafafa}
  .ali-cta{display:flex;flex-direction:column;gap:10px}
  .ali-legal{font-size:12px;color:#666;text-align:center}
  .ali-typing{display:flex;gap:5px;margin:10px 0}
  .ali-typing span{width:8px;height:8px;border-radius:50%;background:${CONFIG.COLOR};animation:dot 1.4s infinite}
  .ali-typing span:nth-child(2){animation-delay:.2s}.ali-typing span:nth-child(3){animation-delay:.4s}
  @keyframes dot{0%,60%,100%{transform:none;opacity:.4}30%{transform:translateY(-6px);opacity:1}}
  .ali-hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}
  /* Móvil: pantalla completa, ajustada al área visible (el teclado nunca tapa la pregunta) */
  @media (max-width:640px){
    .ali-panel{top:var(--ali-top,0px);left:0;right:0;bottom:auto;width:100%;height:var(--ali-h,100dvh);max-height:none;border-radius:0;box-shadow:none}
    .ali-panel.open~.ali-bubble,.ali-bubble[aria-expanded="true"]{display:none}
    .ali-head{padding:14px 16px;padding-top:max(14px,env(safe-area-inset-top))}
    .ali-close{font-size:24px;padding:6px 10px}
    .ali-body{overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
    .ali-footer{padding-bottom:max(18px,env(safe-area-inset-bottom))}
    .ali-input{font-size:16px}
    .ali-bubble{right:12px;bottom:12px}
  }
  @media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}`;
  shadow.appendChild(style);

  const wrap = document.createElement("div");
  wrap.innerHTML = `
    <button class="ali-bubble" aria-label="Abrir asistente de diagnóstico ALI" aria-expanded="false">💬 Habla con ALI</button>
    <section class="ali-panel" role="dialog" aria-modal="false" aria-label="Asistente de diagnóstico ALI">
      <header class="ali-head"><span class="ali-dot"></span><div class="ali-title">ALI · Diagnóstico</div>
        <button class="ali-close" aria-label="Cerrar">✕</button></header>
      <div class="ali-body" aria-live="polite"></div>
      <div class="ali-footer" style="display:none"><div class="ali-cta">
        <a class="ali-btn" id="ali-mail" href="#">📧 Enviar por email y agendar llamada</a>
        <a class="ali-btn secondary" id="ali-wa" href="#" target="_blank" rel="noopener">💬 Seguir por WhatsApp</a>
        <div class="ali-legal" id="ali-note">Respuesta en menos de 24 horas laborables. Sin compromiso.</div>
      </div></div>
    </section>`;
  shadow.appendChild(wrap);

  const qs = (sel, ctx = shadow) => ctx.querySelector(sel);
  const bubble = qs(".ali-bubble"), panel = qs(".ali-panel"), body = qs(".ali-body");
  const closeBtn = qs(".ali-close"), footer = qs(".ali-footer"), mailBtn = qs("#ali-mail"), waBtn = qs("#ali-wa"), note = qs("#ali-note");

  /* ---------- móvil: el panel ocupa justo el área visible y la web de fondo no se mueve ---------- */
  root.setAttribute("data-lenis-prevent", "");          // el scroll suave de la web no secuestra el del chat
  const isMobile = () => window.matchMedia("(max-width:640px)").matches;
  const vv = window.visualViewport;
  const fitViewport = () => {
    if (!panel.classList.contains("open") || !isMobile()) return;
    const h = vv ? vv.height : window.innerHeight, top = vv ? vv.offsetTop : 0;
    panel.style.setProperty("--ali-h", h + "px");
    panel.style.setProperty("--ali-top", top + "px");
    const act = shadow.activeElement;                   // mantiene a la vista la casilla en la que se escribe
    if (act && act.classList && act.classList.contains("ali-input")) {
      requestAnimationFrame(() => act.scrollIntoView({ block: "nearest" }));
    }
  };
  if (vv) { vv.addEventListener("resize", fitViewport); vv.addEventListener("scroll", fitViewport); }
  window.addEventListener("resize", fitViewport);
  let savedOverflow = null;
  const lockPage = (on) => {
    const el = document.documentElement;
    if (on && isMobile()) {
      if (savedOverflow === null) savedOverflow = [el.style.overflow, document.body.style.overflow];
      el.style.overflow = "hidden"; document.body.style.overflow = "hidden";
      const l = window.__lenis || window.lenis; if (l && l.stop) l.stop();
    } else if (!on && savedOverflow !== null) {
      [el.style.overflow, document.body.style.overflow] = savedOverflow; savedOverflow = null;
      const l = window.__lenis || window.lenis; if (l && l.start) l.start();
    }
  };

  const blank = () => ({
    nombre: "", ciudad: "", negocio: "", objetivo: "", bloqueo: "", gestion: "", canal: "", email: "", telefono: "",
    modo: "ALI-Express", presupuesto: "", canales: "", falla: "", prioridad: "", web: "",
    consent: false, consentAt: "", started: false, finished: false, totalSteps: 11
  });
  let state = blank();

  const setProgress = (pct) => {
    const c = document.createElement("div");
    c.className = "ali-progress";
    c.setAttribute("role", "progressbar");
    c.setAttribute("aria-valuenow", pct);
    c.innerHTML = `<i style="width:${pct}%"></i>`;
    body.prepend(c);
  };
  // msg() recibe HTML de confianza: TODO dato del usuario debe pasar por esc()
  const msg = (html) => { const p = document.createElement("div"); p.className = "ali-msg"; p.innerHTML = html; body.appendChild(p); body.scrollTop = body.scrollHeight; return p; };
  const typing = (ms, fn) => {
    const t = document.createElement("div"); t.className = "ali-typing"; t.innerHTML = "<span></span><span></span><span></span>";
    body.appendChild(t); body.scrollTop = body.scrollHeight;
    setTimeout(() => { t.remove(); fn(); }, ms);
  };
  const actions = (arr) => {
    const box = document.createElement("div"); box.className = "ali-actions";
    arr.forEach((a) => {
      const b = document.createElement("button"); b.className = "ali-btn" + (a.secondary ? " secondary" : "");
      b.textContent = a.label; b.addEventListener("click", a.onClick); box.appendChild(b);
    });
    body.appendChild(box); body.scrollTop = body.scrollHeight; return box;
  };
  const inputLine = (placeholder, onSubmit, type = "text", label = placeholder) => {
    const w = document.createElement("div"); w.style.marginTop = "10px";
    const inp = document.createElement("input"); inp.className = "ali-input"; inp.placeholder = placeholder; inp.type = type;
    inp.setAttribute("aria-label", label); inp.maxLength = 500;
    if (type === "email") inp.autocomplete = "email";
    if (type === "tel") inp.autocomplete = "tel";
    const err = document.createElement("span"); err.className = "ali-hint"; err.setAttribute("role", "alert");
    const ok = document.createElement("button"); ok.className = "ali-btn"; ok.textContent = "Continuar"; ok.style.marginTop = "10px";
    const submit = () => {
      const v = inp.value.trim();
      if (!v) return;
      if (type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { err.textContent = "Introduce un email válido."; return; }
      if (type === "tel" && v.replace(/\D/g, "").length < 9) { err.textContent = "Introduce un teléfono válido."; return; }
      err.textContent = ""; inp.disabled = true; ok.remove();   // cada respuesta se envía una sola vez
      onSubmit(v);
    };
    ok.addEventListener("click", submit);
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter") submit(); });
    w.append(inp, err, ok); body.appendChild(w); inp.focus({ preventScroll: true }); body.scrollTop = body.scrollHeight;
  };
  const clear = () => { body.innerHTML = ""; };
  const hint = (items) => `<span class="ali-hint">💡 <strong>Ejemplos:</strong><br>${items.map((i) => "• " + i).join("<br>")}</span>`;

  const saveProgress = () => {
    if (!state.consent) return;              // sin consentimiento no se guarda nada en el navegador
    try { localStorage.setItem(CONFIG.PROGRESS_KEY, JSON.stringify({ step: flow.step, state, ts: Date.now() })); } catch (e) {}
  };
  const forget = () => { try { localStorage.removeItem(CONFIG.PROGRESS_KEY); } catch (e) {} };
  const restoreProgress = () => {
    try {
      const data = JSON.parse(localStorage.getItem(CONFIG.PROGRESS_KEY) || "null");
      if (!data) return false;
      if (Date.now() - data.ts > CONFIG.PROGRESS_TTL) { forget(); return false; }
      state = Object.assign(blank(), data.state); flow.step = data.step; return true;
    } catch (e) { return false; }
  };

  let honeypot = null;
  const N = () => esc(state.nombre);
  // Texto que ve el cliente para el valor interno de "gestion" (el valor guardado no cambia)
  const GESTION = { Propia: "tú", Equipo: "tu equipo", Agencia: "una agencia", Nadie: "nadie ahora" };
  const GESTION_YO = { Propia: "yo", Equipo: "mi equipo", Agencia: "una agencia", Nadie: "nadie ahora" };   // para el mensaje que envía el cliente

  const flow = {
    step: 0,
    go(n) { this.step = n; saveProgress(); this.render(); },
    next() { this.go(this.step + 1); track("ALI Step", { step: String(this.step) }); },
    render() {
      clear();
      if (this.step > 0 && this.step <= state.totalSteps) setProgress(Math.round((this.step / state.totalSteps) * 100));
      if (this.step === 1 && !honeypot) {
        honeypot = document.createElement("input"); honeypot.className = "ali-hp"; honeypot.tabIndex = -1;
        honeypot.setAttribute("autocomplete", "off"); honeypot.setAttribute("aria-hidden", "true");
      }
      if (honeypot) body.appendChild(honeypot);

      switch (this.step) {
        case 0: {
          msg(`Hola 👋 Soy <strong>ALI</strong>, el asistente virtual de LALG Producciones.<br>No soy una persona: soy un programa automático que te hará unas preguntas rápidas (unos 3 minutos) sobre tu negocio. Después, <strong>una persona del equipo</strong> lee tus respuestas y te contacta.`);
          msg(`<div class="ali-info"><strong>Información básica sobre protección de datos</strong><br>
            <b>Responsable:</b> ${esc(CONFIG.RESPONSABLE)}.<br>
            <b>Finalidad:</b> preparar tu diagnóstico y contactarte sobre él.<br>
            <b>Legitimación:</b> tu consentimiento.<br>
            <b>Destinatarios:</b> no se ceden datos; solo los tratan, por encargo nuestro, los proveedores de alojamiento web y de gestión de contactos (detalle en la política de privacidad).<br>
            <b>Derechos:</b> acceso, rectificación, supresión y otros, escribiendo a ${esc(CONFIG.EMAIL_DESTINO)}.<br>
            <a href="${esc(CONFIG.PRIVACY_URL)}" target="_blank" rel="noopener">Política de privacidad completa</a></div>`);
          const lab = document.createElement("label"); lab.className = "ali-check";
          lab.innerHTML = `<input type="checkbox"><span>He leído la información y <strong>consiento</strong> el tratamiento de mis datos para recibir el diagnóstico.</span>`;
          body.appendChild(lab);
          const box = actions([{ label: "Sí, empecemos", onClick: () => {
            state.consent = true; state.consentAt = new Date().toISOString(); state.started = true;
            track("ALI Start"); this.next();
          } }]);
          const btn = box.querySelector("button"); const cb = lab.querySelector("input");
          btn.disabled = true; cb.addEventListener("change", () => { btn.disabled = !cb.checked; });
        } break;

        case 1:
          msg(`Genial 😄 ¿Cómo te llamas?`);
          inputLine("Tu nombre", (v) => {
            state.nombre = v;
            typing(500, () => { msg(`Encantado, <strong>${N()}</strong>. ¿Desde qué ciudad o zona nos escribes?`); inputLine("Tu ciudad o zona", (c) => { state.ciudad = c; this.next(); }); });
          }, "text", "Tu nombre");
          break;

        case 2: typing(700, () => {
          msg(`Siempre es bueno saber qué se mueve por <strong>${esc(state.ciudad)}</strong>. ¿A qué se dedica tu negocio?`);
          inputLine("Ej.: cafetería, clínica, tienda de ropa…", (v) => { state.negocio = v; this.next(); }, "text", "Tipo de negocio");
        }); break;

        case 3: typing(700, () => {
          msg(`Perfecto, ${N()}. ¿Qué te gustaría conseguir en los próximos tres meses?<br>${hint(["“10 clientes nuevos al mes”", "“Que me encuentren en Google”", "“Una imagen profesional”", "“Saber qué publicar y cuándo”"])}`);
          inputLine("Tu objetivo principal…", (v) => { state.objetivo = v; this.next(); }, "text", "Objetivo");
        }); break;

        case 4: typing(700, () => {
          msg(`Entiendo. ¿Qué sientes que te está frenando ahora mismo?<br>${hint(["“No tengo tiempo para crear contenido”", "“No sé por dónde empezar”", "“Invierto y no veo resultados”"])}`);
          inputLine("Qué te frena…", (v) => { state.bloqueo = v; this.next(); }, "text", "Bloqueo");
        }); break;

        case 5: typing(700, () => {
          msg(`¿Quién lleva hoy la comunicación del negocio?`);
          actions([
            { label: "Yo", onClick: () => { state.gestion = "Propia"; this.next(); } },
            { label: "Mi equipo", onClick: () => { state.gestion = "Equipo"; this.next(); } },
            { label: "Una agencia", onClick: () => { state.gestion = "Agencia"; this.next(); } },
            { label: "Nadie ahora", secondary: true, onClick: () => { state.gestion = "Nadie"; this.next(); } }
          ]);
        }); break;

        case 6: typing(700, () => {
          msg(`¿Por dónde prefieres que te enviemos los resultados, ${N()}?`);
          actions([
            { label: "WhatsApp", onClick: () => { state.canal = "WhatsApp"; this.next(); } },
            { label: "Email", onClick: () => { state.canal = "Email"; this.next(); } }
          ]);
        }); break;

        case 7: typing(600, () => {
          if (state.canal === "WhatsApp") { msg(`Déjame tu número de WhatsApp.`); inputLine("+34 6XX XX XX XX", (v) => { state.telefono = v; typing(500, () => { msg(`¿Y tu correo electrónico? Lo usamos para guardar tu diagnóstico; te escribiremos por WhatsApp.`); inputLine("tu@email.com", (e) => { state.email = e; this.go(8); }, "email", "Email"); }); }, "tel", "Teléfono"); }
          else { msg(`¿Cuál es tu correo electrónico?`); inputLine("tu@email.com", (v) => { state.email = v; this.go(8); }, "email", "Email"); }
        }); break;

        case 8: typing(700, () => {
          msg(`Ya tengo una idea general, ${N()}. ¿Afinamos un poco más para prepararte una propuesta más ajustada? (4 preguntas)`);
          actions([
            { label: "Sí, afinar", onClick: () => { state.modo = "ALI-Completo"; this.next(); } },
            { label: "No, con esto vale", secondary: true, onClick: () => { state.modo = "ALI-Express"; this.go(14); } }
          ]);
        }); break;

        case 9: typing(700, () => {
          msg(`¿Qué presupuesto mensual aproximado dedicas a comunicación o marketing?`);
          actions(["< 300 €", "300–800 €", "800–1500 €", "+1500 €"].map((l) => ({ label: l, onClick: () => { state.presupuesto = l; this.next(); } })));
        }); break;

        case 10: typing(700, () => {
          msg(`¿Qué canales usas hoy para atraer clientes?<br>${hint(["“Instagram, pero irregular”", "“Solo boca a boca”", "“Google Business y a veces Instagram”"])}`);
          inputLine("Tus canales actuales…", (v) => { state.canales = v; this.next(); }, "text", "Canales");
        }); break;

        case 11: typing(700, () => {
          msg(`Según tu experiencia, ¿qué no está funcionando ahora mismo?<br>${hint(["“Publico y nadie interactúa”", "“No hay coherencia visual”", "“No me llegan consultas”"])}`);
          inputLine("Qué no funciona…", (v) => { state.falla = v; this.next(); }, "text", "Qué no funciona");
        }); break;

        case 12: typing(700, () => {
          msg(`Si pudieras mejorar UNA sola cosa para que tu negocio destaque, ¿cuál sería?`);
          inputLine("Tu prioridad…", (v) => { state.prioridad = v; this.next(); }, "text", "Prioridad");
        }); break;

        case 13: typing(600, () => {
          msg(`Por último, ¿tienes web o ficha de Google Business activa?`);
          actions(["Sí", "No", "No lo sé"].map((l) => ({ label: l, onClick: () => { state.web = l; this.go(14); } })));
        }); break;

        case 14: typing(900, () => {
          const completo = state.modo === "ALI-Completo";
          msg(`<div class="ali-summary"><strong>Esto es lo que he entendido, ${N()}:</strong><br><br>
            Negocio de <strong>${esc(state.negocio)}</strong> en <strong>${esc(state.ciudad)}</strong>. Objetivo: <strong>${esc(state.objetivo)}</strong>.<br>
            Lo que más te frena: <strong>${esc(state.bloqueo)}</strong>. Quién lleva la comunicación: <strong>${esc(GESTION[state.gestion] || state.gestion)}</strong>.<br>
            ${completo ? `Presupuesto: <strong>${esc(state.presupuesto)}</strong> · Canales: <strong>${esc(state.canales)}</strong><br>No funciona: <strong>${esc(state.falla)}</strong> · Prioridad: <strong>${esc(state.prioridad)}</strong> · Web/GBP: <strong>${esc(state.web)}</strong><br>` : ""}
            <br>¿Lo he entendido bien?</div>`);
          actions([
            { label: "Sí, enviar", onClick: () => this.go(15) },
            { label: "Empezar de nuevo", secondary: true, onClick: () => { forget(); state = blank(); this.go(0); } }
          ]);
        }); break;

        case 15: this.finish(); break;
      }
    },

    finish() {
      if (honeypot && honeypot.value !== "") return;   // bot
      state.finished = true; forget(); track("ALI Complete", { modo: state.modo });
      const contacto = state.canal === "WhatsApp" ? `Teléfono: ${state.telefono}` : `Email: ${state.email}`;
      const texto = `Hola equipo LALG,\n\nSoy ${state.nombre} (${state.ciudad}) y acabo de completar el diagnóstico con ALI.\n\n` +
        `Negocio: ${state.negocio}\nObjetivo: ${state.objetivo}\nBloqueo: ${state.bloqueo}\nQuién lleva la comunicación: ${GESTION_YO[state.gestion] || state.gestion}\nCanal preferido: ${state.canal}\n${contacto}\n` +
        (state.modo === "ALI-Completo" ? `\nPresupuesto: ${state.presupuesto}\nCanales: ${state.canales}\nNo funciona: ${state.falla}\nPrioridad: ${state.prioridad}\nWeb/GBP: ${state.web}\n` : "") +
        `\nMe gustaría agendar una llamada.\n${state.nombre}`;
      // Mensaje corto y natural para abrir la conversación (las respuestas completas ya nos llegan solas)
      const saludo = `Hola, soy ${state.nombre} (${state.negocio} en ${state.ciudad}). Acabo de hacer el diagnóstico con ALI.`;
      mailBtn.href = `mailto:${CONFIG.EMAIL_DESTINO}?subject=${encodeURIComponent("Diagnóstico ALI - " + state.nombre)}&body=${encodeURIComponent(texto)}`;
      const quiereWA = state.canal === "WhatsApp";
      // Envío OK: WhatsApp es el último paso (así el cliente abre la conversación y guarda nuestro número).
      // Envío fallido: botones con TODAS las respuestas ya escritas, para que nos las mande él.
      const showButtons = (ok) => {
        waBtn.href = `https://wa.me/${CONFIG.WHATSAPP_NUM}?text=${encodeURIComponent(ok ? saludo : texto)}`;
        waBtn.textContent = ok ? "💬 Abrir WhatsApp con LALG" : "💬 Enviar mis respuestas por WhatsApp";
        waBtn.classList.toggle("secondary", false);
        mailBtn.textContent = "📧 Enviar mis respuestas por email";
        mailBtn.classList.add("secondary");
        mailBtn.style.display = ok ? "none" : "";
        note.textContent = ok
          ? (quiereWA ? "Se abre WhatsApp con el mensaje ya escrito: solo tienes que enviarlo." : "Si no, te escribimos por email en menos de 24 horas laborables.")
          : "Respuesta en menos de 24 horas laborables. Sin compromiso.";
        footer.style.display = "block";
      };
      const failed = () => {
        msg("⚠️ No hemos podido enviar tus respuestas automáticamente. <strong>Pulsa uno de los botones de abajo</strong> para enviárnoslas: el mensaje ya va escrito.");
        showButtons(false); track("ALI Send Fail");
      };

      if (!CONFIG.WEBHOOK) { failed(); return; }
      msg("Enviando tus respuestas…");
      const p = new URLSearchParams(location.search);
      const payload = {
        nombre: state.nombre, email: state.email || "", telefono: state.telefono || "", ciudad: state.ciudad,
        negocio: state.negocio, objetivo: state.objetivo, bloqueo: state.bloqueo, gestion: state.gestion,
        canal_preferido: state.canal, modo_diagnostico: state.modo,
        presupuesto: state.presupuesto, canales_actuales: state.canales, problema_principal: state.falla,
        prioridad: state.prioridad, tiene_web: state.web,
        consentimiento: state.consent, consentimiento_fecha: state.consentAt, politica_privacidad: CONFIG.PRIVACY_URL,
        timestamp: new Date().toISOString(), utm_source: p.get("utm_source") || "", utm_campaign: p.get("utm_campaign") || "",
        page_url: location.origin + location.pathname
      };
      // Form-urlencoded = "petición simple": sin preflight CORS y Zapier/Make separan cada campo
      const form = new URLSearchParams();
      Object.entries(payload).forEach(([k, v]) => form.append(k, String(v)));
      fetch(CONFIG.WEBHOOK, { method: "POST", body: form, keepalive: true })
        .then((r) => {
          if (!r.ok) return failed();
          msg(quiereWA
            ? `✅ <strong>¡Recibido, ${N()}!</strong> Una persona del equipo revisa tu diagnóstico.<br><br><strong>Último paso:</strong> pulsa <em>Abrir WhatsApp con LALG</em> y envíanos el mensaje. Así guardas nuestro número y te respondemos por ahí en menos de 24 horas laborables.`
            : `✅ <strong>¡Recibido, ${N()}!</strong> Una persona del equipo revisa tu diagnóstico y te escribe por email en menos de 24 horas laborables.<br><br>¿Lo quieres antes? <strong>Escríbenos por WhatsApp</strong> y te atendemos por ahí.`);
          showButtons(true); track("ALI Send OK");
        })
        .catch(failed);
    }
  };

  /* ---------- abrir / cerrar ---------- */
  const open = () => {
    try { sessionStorage.setItem(CONFIG.SESSION_FLAG, "1"); } catch (e) {}
    panel.classList.add("open"); bubble.setAttribute("aria-expanded", "true"); footer.style.display = "none";
    lockPage(true); fitViewport();
    clear();
    if (!state.started && restoreProgress() && state.nombre && flow.step > 1) {
      msg(`Hola de nuevo, <strong>${N()}</strong>. Dejaste el diagnóstico a medias. ¿Continuamos?`);
      actions([
        { label: "Sí, continuar", onClick: () => flow.render() },
        { label: "Empezar de nuevo", secondary: true, onClick: () => { forget(); state = blank(); flow.go(0); } }
      ]);
    } else if (!state.started) { flow.step = 0; flow.render(); }
    else flow.render();
  };
  const close = () => {
    panel.classList.remove("open"); bubble.setAttribute("aria-expanded", "false");
    lockPage(false);
    try { sessionStorage.setItem(CONFIG.SESSION_CLOSED, "1"); } catch (e) {}
    if (state.started && !state.finished) { saveProgress(); track("ALI Abandon", { step: String(flow.step) }); }
    bubble.focus();
  };
  bubble.addEventListener("click", () => (panel.classList.contains("open") ? close() : open()));
  closeBtn.addEventListener("click", close);
  shadow.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });

  /* ---------- auto-apertura solo en /diagnostico ---------- */
  const ss = (k) => { try { return sessionStorage.getItem(k) === "1"; } catch (e) { return true; } };
  if (CONFIG.AUTOOPEN_PATH.test(location.pathname) && !ss(CONFIG.SESSION_FLAG) && !ss(CONFIG.SESSION_CLOSED)) {
    const auto = () => { if (!ss(CONFIG.SESSION_FLAG) && !ss(CONFIG.SESSION_CLOSED)) { open(); track("ALI Auto Open"); } window.removeEventListener("scroll", onScroll); };
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      if (max > 0 && (scrollY / max) * 100 >= CONFIG.AUTOOPEN_SCROLL_PCT) auto();
    };
    setTimeout(auto, CONFIG.AUTOOPEN_DELAY);
    window.addEventListener("scroll", onScroll, { passive: true });
  }
})();
