(() => {
const PFX = "rapidinho-oculto-", KEY = "pr-oculto-", PUBLICO = "https://qualmarcos.github.io/rapidinho-games/";
const ICE = { config: { iceServers: [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "turn:openrelay.metered.ca:80", username: "openrelayproject", credential: "openrelayproject" },
  { urls: "turn:openrelay.metered.ca:443", username: "openrelayproject", credential: "openrelayproject" },
  { urls: "turn:openrelay.metered.ca:443?transport=tcp", username: "openrelayproject", credential: "openrelayproject" }] } };
const $ = id => document.getElementById(id), tela = $("tela");
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const S = { get(k, d) { try { return JSON.parse(localStorage.getItem(KEY + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) {} } };
const acaso = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;

/* ---------- estado (fica só no navegador do professor) ----------
   fase: entrada → lista → roleta → rev → fim
   ordem é uma roda: cada pessoa tira a seguinte. Quem é revelado é o próximo. */
const novo = () => ({ fase: "entrada", nomes: {}, pedidos: {}, fotos: {}, ordem: [], foi: false, i: 0, passo: 0 });
let E = Object.assign(novo(), S.get("estado", {})), codigo = S.get("codigo", null), girando = false, relogio = null;
const salvar = () => S.set("estado", E);
const recebe = i => E.ordem[(i + 1) % E.ordem.length];
/* nomes iguais viram "Ana" e "Ana (2)" */
function rotulo(sid) {
  const n = E.nomes[sid] || "", iguais = E.ordem.filter(x => E.nomes[x] === n).sort(), k = iguais.indexOf(sid);
  return k > 0 ? `${n} (${k + 1})` : n;
}
/* sempre em ordem alfabética, para a tela não entregar quem tirou quem */
const alfabeto = l => [...l].sort((a, b) => rotulo(a).localeCompare(rotulo(b)) || a.localeCompare(b));
const pedidos = sid => E.pedidos[sid] || [];
const temLista = sid => pedidos(sid).length > 0 || !!E.fotos[sid];

/* ---------- fotos dos presentes: só neste navegador (IndexedDB) ---------- */
const fotos = new Map(), FOTO = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/;
const banco = new Promise(ok => { try { const r = indexedDB.open("rapidinho-oculto", 1); r.onupgradeneeded = () => r.result.createObjectStore("fotos"); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch (e) { ok(null); } });
const gravar = f => banco.then(b => { if (b) try { f(b.transaction("fotos", "readwrite").objectStore("fotos")); } catch (e) {} });
function carregarFotos() {
  banco.then(b => { if (!b) return; b.transaction("fotos").objectStore("fotos").openCursor().onsuccess = e => { const c = e.target.result; if (c) { if (E.fotos[c.key] && !fotos.has(c.key)) fotos.set(c.key, c.value); c.continue(); } else if (fotos.size) { if (E.fase === "rev") desenhar(); else enviar(); } }; });
}
function guardarFoto(sid, d) {
  if (d === null) { delete E.fotos[sid]; fotos.delete(sid); gravar(s => s.delete(sid)); }
  else if (typeof d === "string" && d.length < 900000 && FOTO.test(d)) { E.fotos[sid] = Date.now(); fotos.set(sid, d); gravar(s => s.put(d, sid)); }
}

/* ---------- sala ---------- */
let peer = null, status = "off";
const cx = new Map();
const novoCodigo = () => { const a = "abcdefghjkmnpqrstuvwxyz23456789"; let r = ""; for (let i = 0; i < 5; i++) r += a[acaso(a.length)]; return r; };
const base = () => location.protocol === "file:" ? PUBLICO : new URL(".", location.href).href;
const online = () => new Set([...cx.values()].map(x => x.sid));
function abrir(tent = 0) {
  if (typeof Peer === "undefined") { status = "erro"; return pintarSala(); }
  if (!codigo) { codigo = novoCodigo(); S.set("codigo", codigo); }
  status = "abrindo"; pintarSala();
  const p = peer = new Peer(PFX + codigo, ICE);
  const religar = ms => setTimeout(() => { if (p === peer && !p.destroyed && p.disconnected) try { p.reconnect(); } catch (e) {} }, ms);
  p.on("open", () => { status = "on"; pintarSala(); });
  p.on("connection", c => { c.on("data", d => receber(c, d)); c.on("close", () => sair(c)); c.on("error", () => sair(c)); });
  p.on("disconnected", () => { if (p !== peer) return; status = "abrindo"; pintarSala(); religar(2000); });
  p.on("error", e => {
    if (p !== peer) return;
    if (e.type === "unavailable-id") {
      p.destroy(); peer = null;
      setTimeout(() => { if (peer) return; if (tent >= 4) { codigo = novoCodigo(); S.set("codigo", codigo); } abrir(tent >= 4 ? 0 : tent + 1); }, 4000);
    } else if (["network", "server-error", "socket-error", "socket-closed"].includes(e.type)) { status = "erro"; pintarSala(); religar(5000); }
  });
}
function sair(c) { if (cx.delete(c.connectionId)) pintarSala(); }
function receber(c, d) {
  if (!d || typeof d !== "object") return;
  if (d.t === "entrar") {
    const id = String(d.sid || "").replace(/[^a-z0-9]/gi, "").slice(0, 40); if (!id) return;
    const sid = "s_" + id, ja = online().has(sid); // o prefixo evita nomes internos do JavaScript, como "constructor"
    /* cada conexão é um aluno só, e a sala tem limite */
    const antes = cx.get(c.connectionId); if ((antes && antes.sid !== sid) || (!ja && online().size >= 60)) return;
    /* nomes de quem já saiu sem jogar não se acumulam */
    if (Object.keys(E.nomes).length >= 60) { const on = online(); Object.keys(E.nomes).forEach(s => { if (!on.has(s) && !E.ordem.includes(s) && !temLista(s)) delete E.nomes[s]; }); }
    E.nomes[sid] = String(d.nome || "").trim().slice(0, 30) || "Aluno"; salvar(); cx.set(c.connectionId, { c, sid, ult: "", foto: 0 });
    if (!ja) avisar(`${E.nomes[sid]} entrou`);
    pintarSala(); return enviar();
  }
  const x = cx.get(c.connectionId);
  if (!x || d.t !== "lista" || !Array.isArray(d.l) || !["lista", "roleta"].includes(E.fase)) return;
  const l = d.l.slice(0, 3).map(s => String(s || "").trim().slice(0, 60)).filter(Boolean);
  if (d.foto !== undefined) guardarFoto(x.sid, d.foto);
  if (!l.length && !E.fotos[x.sid] && d.foto !== null) return;
  E.pedidos[x.sid] = l; salvar(); pintarSala(); enviar();
}
/* o que cada celular mostra agora */
function visao(sid) {
  const eu = E.ordem.indexOf(sid), dentro = eu >= 0;
  if (E.fase === "entrada") return { k: "espera" };
  const meu = dentro ? { para: rotulo(recebe(eu)), quer: pedidos(recebe(eu)), foto: E.fotos[recebe(eu)] || 0 } : {};
  if (E.fase === "lista" || E.fase === "roleta") return { k: "lista", ...meu, r: pedidos(sid), minha: !!E.fotos[sid] };
  if (E.fase === "fim") return { k: "fim", ...meu };
  const de = E.ordem[E.i], para = recebe(E.i);
  if (E.passo === 2 && para === sid) return { k: "voce", de: rotulo(de), ult: E.i === E.ordem.length - 1 };
  if (de === sid) return { k: "vez", ...meu };
  return { k: "olhe", de: rotulo(de), ...meu };
}
function enviar() { cx.forEach(x => { try { const v = visao(x.sid), s = JSON.stringify(v); if (!x.c.open || (s === x.ult && (!v.foto || x.foto === v.foto))) return; x.c.send({ t: "tela", v }); x.ult = s;
    const amigo = v.foto && recebe(E.ordem.indexOf(x.sid)); if (amigo && x.foto !== v.foto && fotos.has(amigo)) { x.c.send({ t: "foto", v: v.foto, d: fotos.get(amigo) }); x.foto = v.foto; } } catch (e) {} }); }

/* ---------- desenho ---------- */
const caixa = `<svg class="pres" viewBox="0 0 430 480" aria-hidden="true"><ellipse cx="215" cy="466" rx="190" ry="14" fill="#0003"/><rect x="45" y="190" width="340" height="272" rx="14" fill="#C8372D"/><rect x="45" y="190" width="340" height="34" fill="#9E241C"/><rect x="185" y="190" width="60" height="272" fill="#F2C230"/>
  <g class="tampa"><rect x="25" y="128" width="380" height="74" rx="14" fill="#D94A3F"/><rect x="185" y="128" width="60" height="74" fill="#F2C230"/><path d="M215 128C150 128 78 112 88 60c10-46 98-22 127 68ZM215 128c65 0 137-16 127-68-10-46-98-22-127 68Z" fill="#F2C230"/><path d="M215 128c-36 0-88-14-84-44 6-26 60-12 84 44ZM215 128c36 0 88-14 84-44-6-26-60-12-84 44Z" fill="#C99A12"/><circle cx="215" cy="122" r="24" fill="#FFD95A"/></g></svg>`;
const listaRoda = () => alfabeto(E.ordem);
function roda() {
  const l = listaRoda(), n = l.length, cor = [["#C8372D", "#fff"], ["#1B7A4A", "#fff"], ["#F2C230", "#14261E"], ["#F6F1E5", "#14261E"]], tam = Math.min(50, 1500 / n);
  const pt = (r, a) => `${500 + r * Math.sin(a)} ${500 - r * Math.cos(a)}`, g = 2 * Math.PI / n;
  let s = "", b = "";
  l.forEach((sid, k) => {
    const c = cor[k === n - 1 && n % 4 === 1 ? 2 : k % 4], nome = rotulo(sid), t = nome.length > 14 ? nome.slice(0, 13) + "…" : nome;
    const f = Math.min(tam, 560 / t.length);
    s += `<path d="M500 500L${pt(440, k * g)}A440 440 0 0 1 ${pt(440, (k + 1) * g)}Z" fill="${c[0]}" stroke="#0A2A20" stroke-width="3"/><text transform="rotate(${(k + .5) * 360 / n - 90} 500 500)" x="915" y="500" text-anchor="end" dominant-baseline="central" font-family="Rubik,Arial" font-weight="700" font-size="${f}" fill="${c[1]}">${esc(t)}</text>`;
  });
  for (let k = 0; k < 24; k++) { const [x, y] = pt(468, k * Math.PI / 12).split(" "); b += `<circle cx="${x}" cy="${y}" r="11" fill="${k % 2 ? "#F2C230" : "#FFFCF4"}"/>`; }
  const parada = E.foi ? 360 - (l.indexOf(E.ordem[0]) + .5) * 360 / n : 0;
  return `<svg id="roleta" viewBox="0 0 1000 1000" role="img" aria-label="Roleta de Natal"><circle cx="500" cy="500" r="495" fill="#B8322A"/>${b}<g id="roda" style="transform:rotate(${parada}deg)">${s}</g>
    <circle cx="500" cy="500" r="74" fill="#0F3B2C" stroke="#F2C230" stroke-width="10"/><path d="M500 446l16 36 39 4-29 27 8 39-34-20-34 20 8-39-29-27 39-4Z" fill="#F2C230"/><path d="M458-14h84L500 88Z" fill="#fff" stroke="#0A2A20" stroke-width="6" stroke-linejoin="round"/></svg>`;
}
const D = {
  entrada: () => `<div class="entrada"><div class="qr"></div><div class="col"><p class="boas">Natal e Ano-Novo</p><h1>Amigo<br>Oculto</h1><div><div class="cod"></div><p class="end">${esc(base().replace(/^https?:\/\//, ""))}aluno.html</p></div><div class="nomes" id="gente"></div><button class="ir" data-ir>Sortear pessoas</button></div></div>`,
  lista: () => `<div class="lista"><div class="col"><h2>O que você quer ganhar?</h2><div class="nomes" id="gente"></div><button class="ir" data-ir>Ir para a roleta</button></div><div><div class="qr"></div><div class="cod"></div></div></div>`,
  roleta: () => `<div class="giro">${roda()}<div class="col" id="res">${E.foi ? resultado() : `<h2>Quem é a primeira pessoa?</h2><button class="ir" data-ir>Girar</button>`}</div></div>`,
  rev() {
    const de = esc(rotulo(E.ordem[E.i])), para = recebe(E.i), l = pedidos(para), p = E.passo, img = p && fotos.get(para);
    return `<span class="conta">${E.i + 1} de ${E.ordem.length}</span><div class="vez ${p ? "aberto" : "fechado"}"><h2>${p ? `<b>${de}</b> tirou uma pessoa que quer…` : `É a vez de <b>${de}</b>!`}</h2>
      <div class="cena">${img ? `<img class="foto ${p === 1 ? "pula" : ""}" src="${img}" alt="">` : caixa}${p ? `<ul class="quer">${(l.length ? l : img ? [] : ["uma surpresa!"]).map(x => `<li class="${p === 1 ? "pula" : ""}">${esc(x)}</li>`).join("")}${p === 2 ? `<li class="amigo pula">${esc(rotulo(para))}!</li>` : ""}</ul>` : ""}</div>
      <button class="ir" data-ir>${["Revelar presente", "Revelar amigo oculto", E.i < E.ordem.length - 1 ? "Próxima pessoa" : "Boas festas!"][p]}</button></div>`;
  },
  fim: () => `<p class="boas">Boas festas!</p><h1>Feliz Natal e<br>feliz 2027!</h1><div class="pares ${E.ordem.length > 10 ? "muitos" : ""}">${E.ordem.map((s, i) => `<div>${esc(rotulo(s))} <b>→</b> ${esc(rotulo(recebe(i)))}</div>`).join("")}</div>`
};
const resultado = () => `<h2>A primeira pessoa é…</h2><p class="rb nome pula">${esc(rotulo(E.ordem[0]))}!</p>`;
function desenhar() { tela.innerHTML = D[E.fase](); $("refazer").hidden = E.fase === "entrada"; salvar(); pintarSala(); enviar(); }
function pintarSala() {
  const n = online(), g = $("gente");
  $("estado").textContent = status === "on" ? `🟢 ${n.size} ${n.size === 1 ? "celular" : "celulares"}` : status === "erro" ? "🔴 Sem internet" : "⏳ Abrindo a sala";
  document.querySelectorAll(".cod").forEach(e => e.textContent = (codigo || "").toUpperCase());
  document.querySelectorAll(".qr").forEach(q => { const u = base() + "aluno.html?s=" + codigo; if (!codigo || typeof qrcode === "undefined" || q.dataset.u === u) return; const c = qrcode(0, "M"); c.addData(u); c.make(); q.innerHTML = c.createSvgTag({ cellSize: 8, margin: 2, scalable: true }); q.dataset.u = u; });
  if (!g) return;
  const fora = E.fase === "lista" ? [...n].filter(s => !E.ordem.includes(s)) : [], l = E.fase === "lista" ? alfabeto(E.ordem) : [...n];
  g.innerHTML = l.map(s => `<span class="${E.fase === "lista" && temLista(s) ? "ok" : ""}">${E.fase === "lista" && temLista(s) ? "🎁 " : ""}${esc(rotulo(s))}</span>`).join("") + fora.map(s => `<span class="fora">${esc(E.nomes[s])} (fora do sorteio)</span>`).join("");
  g.classList.toggle("muitos", l.length + fora.length > 14);
  if (E.fase === "entrada") tela.querySelector("[data-ir]").hidden = n.size < 3;
}
let tAviso; function avisar(t) { const e = $("aviso"); e.textContent = t; e.classList.add("on"); clearTimeout(tAviso); tAviso = setTimeout(() => e.classList.remove("on"), 2000); }

/* ---------- jogo ---------- */
function sortear() {
  const l = [...online()]; if (l.length < 3) return;
  for (let k = l.length - 1; k > 0; k--) { const r = acaso(k + 1); [l[k], l[r]] = [l[r], l[k]]; }
  Object.assign(E, { fase: "lista", ordem: l, foi: false, i: 0, passo: 0 }); desenhar();
}
async function girar() {
  if (girando) return; girando = true;
  const r = $("roda"), ini = acaso(E.ordem.length); E.ordem = [...E.ordem.slice(ini), ...E.ordem.slice(0, ini)]; E.foi = true; salvar();
  $("res").querySelector("[data-ir]").hidden = true;
  const n = E.ordem.length, passo = 360 / n, fim = 360 * 7 - (listaRoda().indexOf(E.ordem[0]) + .5) * passo + (acaso(61) - 30) / 100 * passo;
  const calmo = matchMedia("(prefers-reduced-motion:reduce)").matches;
  try { await r.animate([{ transform: "rotate(0deg)" }, { transform: `rotate(${fim}deg)` }], { duration: calmo ? 300 : 5500, easing: "cubic-bezier(.12,.7,.1,1)", fill: "forwards" }).finished; } catch (e) {}
  girando = false; if (!r.isConnected) return;
  $("res").innerHTML = resultado(); sumir(3200);
}
/* a roleta some sozinha e começa a vez da primeira pessoa */
function sumir(espera) {
  clearTimeout(relogio);
  relogio = setTimeout(() => { if (E.fase !== "roleta") return; tela.firstElementChild.classList.add("some"); relogio = setTimeout(() => { if (E.fase === "roleta") { E.fase = "rev"; desenhar(); } }, 800); }, espera);
}
function agir() {
  if (E.fase === "entrada") return sortear();
  if (E.fase === "roleta") { if (!E.foi) girar(); return; }
  if (E.fase === "lista") E.fase = "roleta";
  else if (E.fase === "rev") { if (E.passo < 2) E.passo++; else if (E.i < E.ordem.length - 1) { E.i++; E.passo = 0; } else E.fase = "fim"; }
  else return;
  desenhar();
}
function voltar() {
  if (E.fase === "fim") E.fase = "rev"; else if (E.fase === "rev" && E.passo) E.passo--; else if (E.fase === "rev" && E.i) { E.i--; E.passo = 2; } else return;
  desenhar();
}
tela.addEventListener("click", e => { if (e.target.closest("[data-ir]")) agir(); });
$("cheia").onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
/* botões que apagam algo pedem um segundo clique */
function doisCliques(id, pergunta, fazer) {
  const b = $(id), texto = b.textContent; let t;
  const volta = () => { clearTimeout(t); b.classList.remove("certeza"); b.textContent = texto; };
  b.onclick = () => { if (b.classList.contains("certeza")) { volta(); clearTimeout(relogio); fazer(); } else { b.classList.add("certeza"); b.textContent = pergunta; t = setTimeout(volta, 4000); } };
}
doisCliques("nova", "Apagar tudo?", () => { const velho = peer; peer = null; cx.clear(); fotos.clear(); gravar(s => s.clear()); if (velho) velho.destroy(); E = novo(); codigo = null; abrir(); desenhar(); });
doisCliques("refazer", "Refazer o sorteio?", () => { Object.assign(E, { fase: "entrada", ordem: [], foi: false, i: 0, passo: 0 }); desenhar(); });
addEventListener("keydown", e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
  if (e.key === "ArrowRight" || e.key === "PageDown") agir(); else if (e.key === "ArrowLeft" || e.key === "PageUp") voltar(); else if (e.key.toLowerCase() === "f") $("cheia").click();
});
function escala() { const s = Math.min(innerWidth / 1920, innerHeight / 1080); $("palco").style.transform = `scale(${s}) translate(-50%,-50%)`; }
addEventListener("resize", escala); escala();
desenhar(); abrir(); carregarFotos(); if (E.fase === "roleta" && E.foi) sumir(2500);
})();
