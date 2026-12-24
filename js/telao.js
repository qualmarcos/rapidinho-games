(() => {
const C = window.CONTEUDO, T = window.TELAS, PFX = "rapidinho-games-", KEY = "pr-games-";
const PUBLICO = "https://qualmarcos.github.io/rapidinho-games/";
const ICE = { config: { iceServers: [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "turn:openrelay.metered.ca:80", username: "openrelayproject", credential: "openrelayproject" },
  { urls: "turn:openrelay.metered.ca:443", username: "openrelayproject", credential: "openrelayproject" },
  { urls: "turn:openrelay.metered.ca:443?transport=tcp", username: "openrelayproject", credential: "openrelayproject" }] } };
const $ = id => document.getElementById(id), tela = $("tela");
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const letras = "ABCDE", partes = ["", "Natal", "Ano-Novo", "Brasil"];
const S = { get(k, d) { try { return JSON.parse(localStorage.getItem(KEY + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) {} } };

/* ---------- estado (fica só no navegador do professor) ---------- */
const novo = () => ({ tela: 0, pos: {}, nomes: {}, resp: {}, cores: {}, corAberta: false, mural: [], semente: 1 + Math.floor(Math.random() * 1e6) });
let E = Object.assign(novo(), S.get("estado", {})), codigo = S.get("codigo", null);
const salvar = () => S.set("estado", E);
const pos = j => E.pos[j] = E.pos[j] || { i: 0, ab: false, t0: Date.now() };
const atual = () => T[E.tela];
const limpo = s => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z]/g, "");

/* a primeira opção é a certa; aqui a ordem é embaralhada, sempre igual para a mesma turma */
function ordem(j, i) {
  const it = C.jogos[j].itens[i], n = it.o.length, a = [...Array(n).keys()];
  let h = E.semente + i * 7919; for (const c of j) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  for (let k = n - 1; k > 0; k--) { h = (h * 1664525 + 1013904223) >>> 0; const r = Math.floor(h / 4294967296 * (k + 1)); [a[k], a[r]] = [a[r], a[k]]; }
  if (C.jogos[j].tipo === "ordem" && a.every((v, k) => v === k)) a.reverse();
  return a;
}
function opcoes(j, i) { const g = C.jogos[j]; return g.tipo === "vf" ? ["Verdadeiro", "Falso"] : g.tipo === "texto" ? [] : ordem(j, i).map(k => g.itens[i].o[k]); }
function indiceCerto(j, i) { const g = C.jogos[j]; return g.tipo === "vf" ? (g.itens[i].v ? 0 : 1) : ordem(j, i).indexOf(0); }
/* fração de acerto, de 0 a 1 */
function nota(j, i, v) {
  const g = C.jogos[j];
  if (g.tipo === "texto") return limpo(v) === limpo(g.itens[i].o[0]) ? 1 : 0;
  if (g.tipo === "ordem") { const o = ordem(j, i); return v.filter((x, k) => o[x] === k).length / v.length; }
  return v === indiceCerto(j, i) ? 1 : 0;
}
/* 100 pontos pelo acerto + até 50 pela rapidez */
function pontos(j, i, r) { const n = nota(j, i, r.v); return Math.round(100 * n + (n === 1 ? Math.max(0, 50 - r.ms / 400) : 0)); }
const respostas = (j, i) => (E.resp[j] && E.resp[j][i]) || {};
function total(sid) {
  let s = 0;
  for (const j in E.resp) for (const i in E.resp[j]) { const p = E.pos[j]; if (p && (+i < p.i || p.ab) && E.resp[j][i][sid]) s += pontos(j, +i, E.resp[j][i][sid]); }
  return s;
}
const ranking = () => Object.keys(E.nomes).map(sid => ({ sid, nome: E.nomes[sid], p: total(sid) })).sort((a, b) => b.p - a.p || a.nome.localeCompare(b.nome));

/* ---------- sala ---------- */
let peer = null, status = "off";
const cx = new Map();
const novoCodigo = () => { const a = "abcdefghjkmnpqrstuvwxyz23456789"; let r = ""; for (let i = 0; i < 5; i++) r += a[Math.floor(Math.random() * a.length)]; return r; };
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
    const sid = "s_" + id; // o prefixo evita nomes internos do JavaScript, como "constructor"
    const nome = String(d.nome || "").trim().slice(0, 30) || "Aluno", ja = online().has(sid);
    E.nomes[sid] = nome; salvar(); cx.set(c.connectionId, { c, sid, ult: "" });
    if (!ja) avisar(`${nome} entrou`);
    pintarSala(); return enviar();
  }
  const x = cx.get(c.connectionId), a = atual(); if (!x) return;
  const sid = x.sid;
  if (d.t === "resp" && a.t === "jogo" && d.j === a.j) {
    const p = pos(a.j), g = C.jogos[a.j]; if (p.ab || d.i !== p.i) return;
    const n = opcoes(a.j, p.i).length; let v = d.v;
    if (g.tipo === "texto") { v = String(v || "").trim().slice(0, 40); if (!v) return; }
    else if (g.tipo === "ordem") { if (!Array.isArray(v) || v.length !== n || new Set(v).size !== n || v.some(k => !Number.isInteger(k) || k < 0 || k >= n)) return; }
    else if (!Number.isInteger(v) || v < 0 || v >= n) return;
    ((E.resp[a.j] = E.resp[a.j] || {})[p.i] = E.resp[a.j][p.i] || {})[sid] = { v, ms: Date.now() - p.t0 };
  } else if (d.t === "cor" && a.t === "cores" && !E.corAberta && Number.isInteger(d.v) && C.cores[d.v]) E.cores[sid] = d.v;
  else if (d.t === "desejo" && a.t === "mural") {
    const s = String(d.s || "").trim().slice(0, 90); if (!s || E.mural.filter(m => m.sid === sid).length >= 3) return;
    E.mural.push({ sid, s, id: Date.now() + "-" + Math.random().toString(36).slice(2, 7) });
  } else return;
  salvar(); aoVivo(); enviar();
}
/* o que cada celular mostra agora (a resposta certa só vai depois de revelar) */
function visao(sid) {
  const a = atual();
  if (a.t === "jogo") {
    const p = pos(a.j), g = C.jogos[a.j], it = g.itens[p.i], r = respostas(a.j, p.i)[sid];
    const b = { j: a.j, i: p.i, n: g.itens.length, nome: g.nome, tipo: g.tipo, p: it.p, f: it.f, o: opcoes(a.j, p.i), r: r ? r.v : null };
    if (!p.ab) return { k: "perg", ...b };
    const certa = g.tipo === "texto" ? it.o[0] : g.tipo === "ordem" ? it.o : b.o[indiceCerto(a.j, p.i)];
    return { k: "res", ...b, certa, e: it.e, nota: r ? nota(a.j, p.i, r.v) : null, pts: r ? pontos(a.j, p.i, r) : 0, total: total(sid) };
  }
  if (a.t === "cores") return { k: "cores", cores: C.cores.map(c => c.slice(0, 2)), r: E.cores[sid] ?? null, sig: E.corAberta && E.cores[sid] != null ? C.cores[E.cores[sid]][2] : null, ab: E.corAberta };
  if (a.t === "mural") return { k: "mural", verbos: C.desejos, meus: E.mural.filter(m => m.sid === sid).map(m => m.s) };
  if (a.t === "placar") { const r = ranking(), k = r.findIndex(x => x.sid === sid); return { k: "placar", lugar: k + 1, de: r.length, p: k < 0 ? 0 : r[k].p, final: !!a.final }; }
  return { k: "espera", video: a.t === "video" };
}
function enviar() { cx.forEach(x => { try { const v = visao(x.sid), s = JSON.stringify(v); if (s === x.ult || !x.c.open) return; x.c.send({ t: "tela", v }); x.ult = s; } catch (e) {} }); }

/* ---------- desenho ---------- */
const foto = it => it.f ? `<div class="foto"><i style="background-image:url(img/${it.f}.jpg)"></i><img src="img/${it.f}.jpg" alt=""></div>` : it.t ? `<div class="foto emoji">${it.t}</div>` : "";
const lado = r => `<aside class="lado"><div class="qr"></div><div class="c codigo"></div><div class="n" id="qtd">0</div><p>${r}</p><div class="nomes" id="quem"></div></aside>`;
const D = {
  capa: () => `<div class="capa"><div><img class="logo" src="img/logo.svg" alt="Rapidinho"><h1>Rapidinho<br>Games</h1></div><div class="disco"><img class="emb" src="img/emblema.png" alt=""></div></div>
    <div class="partes">${[["pinheiro", "Uma história de Natal", 1], ["praia", "Ano-Novo no Brasil", 2], ["capivara", "Curiosidades do Brasil", 3]].map(([f, n, p]) => `<button data-ir="${T.findIndex(x => x.parte === p)}">${foto({ f })}<span>${n}</span></button>`).join("")}</div>`,
  palavras: () => `<div class="topo"><h1>Palavras da história</h1></div><div class="palavras">${C.palavras.map(p => `<button><span>${p[0]}</span>${p[1]}<em>${p[2]}</em></button>`).join("")}</div>`,
  video: () => `<div class="topo"><h2>${C.video.titulo}</h2><a href="https://www.youtube.com/watch?v=${C.video.id}" target="_blank" rel="noopener">${C.video.canal} · abrir no YouTube</a></div>
    <div class="video"><iframe src="https://www.youtube.com/embed/${C.video.id}?rel=0&cc_load_policy=1&cc_lang_pref=pt&hl=pt-BR" title="${C.video.titulo}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>`,
  qr: () => `<div class="qrg"><div class="qr"></div><div><h1>Agora é a sua vez!</h1><div class="cod codigo" style="margin-top:34px"></div><p class="end">${esc(base().replace(/^https?:\/\//, ""))}aluno.html</p><div class="nomes" id="todos"></div></div></div>`,
  jogo(a) {
    const g = C.jogos[a.j], p = pos(a.j), it = g.itens[p.i], o = opcoes(a.j, p.i), r = Object.values(respostas(a.j, p.i)), f = foto(it);
    let m = "";
    if (g.tipo === "texto") m = `<div class="resp">${p.ab ? esc(it.o[0]) : "✏️ …"}</div>`;
    else if (g.tipo === "ordem") m = (p.ab ? it.o : o).map((t, k) => `<div class="op ${p.ab ? "certa" : ""}"><b>${p.ab ? k + 1 : "?"}</b><span>${esc(t)}</span></div>`).join("");
    else m = o.map((t, k) => { const n = r.filter(x => x.v === k).length; return `<div class="op ${p.ab ? (k === indiceCerto(a.j, p.i) ? "certa" : "errada") : ""}">${p.ab ? `<i style="width:${r.length ? n / r.length * 100 : 0}%"></i>` : ""}<b>${g.tipo === "vf" ? "VF"[k] : letras[k]}</b><span>${esc(t)}</span>${p.ab ? `<small>${n}</small>` : ""}</div>`; }).join("");
    return `<div class="topo"><h2>${g.icone} ${g.nome}</h2>${g.itens.length > 1 ? `<span class="conta">${p.i + 1} de ${g.itens.length}</span>` : ""}</div>
      <div class="jogo"><div class="perg ${f ? "cf" : ""}">${f}<div class="corpo"><p class="q">${esc(it.p).replace(/\[(.+?)\]/, "<mark>$1</mark>")}</p>${m}<p class="exp ${p.ab ? "" : "v"}">${esc(it.e)}</p></div></div>${lado("respostas")}</div>`;
  },
  cores: () => `<div class="topo"><h2>👕 Que cor você vai usar no Ano-Novo?</h2></div><div class="jogo"><div class="cores">${C.cores.map((c, i) => `<div class="cor" style="background:${c[1]};color:${["Branco", "Amarelo", "Rosa"].includes(c[0]) ? "#0F3B2C" : "#fff"}"><span class="v" data-cor="${i}"></span>${c[0]}<em class="${E.corAberta ? "on" : ""}">${c[2]}</em></div>`).join("")}</div>${lado("votos")}</div>`,
  mural: () => `<div class="topo"><h2>✨ Em 2027, eu vou…</h2></div><div class="jogo"><div class="mural" id="mural"></div>${lado("desejos")}</div>`,
  placar(a) {
    const r = ranking(), d = k => r[k] ? `<div class="deg d${k + 1}" style="animation-delay:${(2 - k) * .5}s"><div>${["🥇", "🥈", "🥉"][k]}</div>${esc(r[k].nome)}<p>${r[k].p}</p></div>` : "<span></span>";
    return `<div class="topo"><h1>${a.final ? "Parabéns, turma! 🎉" : "Placar"}</h1></div>${r.length ? `<div class="podio ${r.length < 4 ? "so" : ""}">${d(1)}${d(0)}${d(2)}<ol class="resto">${r.slice(3, 13).map((x, k) => `<li><span>${k + 4}º</span>${esc(x.nome)}<b>${x.p}</b></li>`).join("")}</ol></div>` : `<p class="vazio" style="color:#B9D0C4">Ainda não há jogadores.</p>`}`;
  },
  creditos: () => `<div class="topo"><h2>Créditos</h2></div><p style="font-size:26px;margin-bottom:22px">Vídeo: “${C.video.titulo}”, ${C.video.canal}, exibido pelo player do YouTube. Fotos: Wikimedia Commons e Wikipédia.</p>
    <ul class="cred">${window.CREDITOS.map(c => `<li><b>${c.foto}</b>: ${esc(c.autor)} · ${esc(c.licenca)} · <a href="${esc(c.fonte)}" target="_blank" rel="noopener">fonte</a></li>`).join("")}</ul>`
};
function acao() {
  const a = atual();
  if (a.t === "jogo") { const p = pos(a.j), ult = p.i === C.jogos[a.j].itens.length - 1; return !p.ab ? "Revelar" : ult ? null : "Próxima"; }
  if (a.t === "cores" && !E.corAberta) return "Revelar";
  return null;
}
function desenhar() {
  const a = atual();
  if (a.t === "jogo" && !E.pos[a.j]) pos(a.j);
  tela.className = ["capa", "video", "qr", "placar"].includes(a.t) ? "escura" : "";
  tela.innerHTML = D[a.t](a);
  $("onde").textContent = a.parte ? partes[a.parte] : "";
  const t = acao(); $("acao").hidden = !t; $("acao").textContent = t || "";
  $("ant").disabled = E.tela === 0; $("prox").disabled = E.tela === T.length - 1;
  salvar(); pintarSala(); aoVivo(); enviar();
}
/* atualiza só os números, sem redesenhar a tela (não interrompe o vídeo) */
function aoVivo() {
  const a = atual(); let ids = [];
  if (a.t === "jogo") ids = Object.keys(respostas(a.j, pos(a.j).i));
  if (a.t === "cores") { ids = Object.keys(E.cores); tela.querySelectorAll("[data-cor]").forEach(e => { const n = Object.values(E.cores).filter(v => v === +e.dataset.cor).length; e.textContent = n || ""; }); }
  if (a.t === "mural") { ids = [...new Set(E.mural.map(m => m.sid))]; $("mural").innerHTML = E.mural.map(m => `<div class="rec">${esc(m.s)}<small>${esc(E.nomes[m.sid] || "")}</small><button data-tirar="${m.id}" aria-label="Apagar">×</button></div>`).join("") || `<p class="vazio">viajar, aprender, conhecer…</p>`; }
  if ($("qtd")) { $("qtd").textContent = a.t === "mural" ? E.mural.length : ids.length; $("quem").innerHTML = ids.map(s => `<span>${esc(E.nomes[s] || "")}</span>`).join(""); }
}
function pintarSala() {
  const n = online();
  $("estado").textContent = status === "on" ? `🟢 ${n.size} ${n.size === 1 ? "celular" : "celulares"}` : status === "erro" ? "🔴 Sem internet" : "⏳ Abrindo a sala";
  document.querySelectorAll(".codigo").forEach(e => e.textContent = (codigo || "").toUpperCase());
  document.querySelectorAll(".qr").forEach(q => { const u = base() + "aluno.html?s=" + codigo; if (!codigo || typeof qrcode === "undefined" || q.dataset.u === u) return; const g = qrcode(0, "M"); g.addData(u); g.make(); q.innerHTML = g.createSvgTag({ cellSize: 8, margin: 2, scalable: true }); q.dataset.u = u; });
  if ($("todos")) $("todos").innerHTML = [...n].map(s => `<span>${esc(E.nomes[s])}</span>`).join("");
}
let tAviso; function avisar(t) { const e = $("aviso"); e.textContent = t; e.classList.add("on"); clearTimeout(tAviso); tAviso = setTimeout(() => e.classList.remove("on"), 2000); }

/* ---------- controles ---------- */
function ir(n) {
  if (n < 0 || n >= T.length || n === E.tela) return; E.tela = n;
  const a = atual(); if (a.t === "jogo") { const p = pos(a.j); if (!p.ab && !Object.keys(respostas(a.j, p.i)).length) p.t0 = Date.now(); }
  desenhar();
}
function agir() {
  const a = atual(), t = acao(); if (!t) return;
  if (a.t === "cores") E.corAberta = true;
  else { const p = pos(a.j); if (!p.ab) p.ab = true; else { p.i++; p.ab = false; p.t0 = Date.now(); } }
  desenhar();
}
const avancar = () => acao() ? agir() : ir(E.tela + 1);
$("ant").onclick = () => ir(E.tela - 1); $("prox").onclick = () => ir(E.tela + 1); $("acao").onclick = agir;
$("cheia").onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
let tNova; $("nova").onclick = e => {
  const b = e.currentTarget;
  if (!b.classList.contains("certeza")) { b.classList.add("certeza"); b.textContent = "Apagar pontos?"; tNova = setTimeout(() => { b.classList.remove("certeza"); b.textContent = "Nova turma"; }, 4000); return; }
  clearTimeout(tNova); b.classList.remove("certeza"); b.textContent = "Nova turma";
  const velho = peer; peer = null; cx.clear(); if (velho) velho.destroy();
  E = novo(); codigo = null; abrir(); desenhar();
};
tela.addEventListener("click", e => {
  const i = e.target.closest("[data-ir]"), p = e.target.closest(".palavras button"), x = e.target.closest("[data-tirar]");
  if (i) ir(+i.dataset.ir); if (p) p.classList.toggle("on");
  if (x) { E.mural = E.mural.filter(m => m.id !== x.dataset.tirar); salvar(); aoVivo(); enviar(); }
});
addEventListener("keydown", e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === "ArrowRight" || e.key === "PageDown") avancar(); else if (e.key === "ArrowLeft" || e.key === "PageUp") ir(E.tela - 1); else if (e.key.toLowerCase() === "f") $("cheia").click();
});
function escala() { const s = Math.min(innerWidth / 1920, innerHeight / 1080); $("palco").style.transform = `scale(${s}) translate(-50%,-50%)`; }
addEventListener("resize", escala); escala();
if (!T[E.tela]) E.tela = 0;
desenhar(); abrir();
})();
