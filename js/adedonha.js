(() => {
const PFX = "rapidinho-adedonha-", KEY = "pr-adedonha-", PUBLICO = "https://qualmarcos.github.io/rapidinho-games/";
const ICE = { config: { iceServers: [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "turn:openrelay.metered.ca:80", username: "openrelayproject", credential: "openrelayproject" },
  { urls: "turn:openrelay.metered.ca:443", username: "openrelayproject", credential: "openrelayproject" },
  { urls: "turn:openrelay.metered.ca:443?transport=tcp", username: "openrelayproject", credential: "openrelayproject" }] } };
const { limpa, comeca, maos } = PALAVRAS;
const $ = id => document.getElementById(id), tela = $("tela");
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const S = { get(k, d) { try { return JSON.parse(localStorage.getItem(KEY + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) {} } };
const acaso = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;

/* letras com palavras fáceis no nível básico (sem H, K, Q, U, W, X, Y e Z) */
const LETRAS = [..."ABCDEFGIJLMNOPRSTV"];
const CATS = ["Nome", "País ou cidade", "Animal", "Comida", "Objeto", "Profissão", "Roupa", "Fruta", "Cor", "Verbo", "Natal e Ano-Novo"];
const MAX_CATS = 8, TEMPOS = [60, 120, 180], ESPERA_STOP = 10;

/* ---------- estado (fica só no navegador do professor) ----------
   fase: entrada → dedos → letra → escrita → correcao → placar → (dedos…) → fim
   pontos guarda as rodadas fechadas; os da rodada atual são calculados na hora. */
const novo = () => ({ fase: "entrada", nomes: {}, extras: [], cats: CATS.slice(0, 5), tempo: 120, usadas: [], n: 0, dedos: {}, livres: [], passos: 0, soma: 0, foi: false, letra: "", resp: {}, veto: {}, c: 0, fim: 0, parou: "", pontos: {} });
let E = Object.assign(novo(), S.get("estado", {})), codigo = S.get("codigo", null), fechou = 0;
const salvar = () => S.set("estado", E);
/* nomes iguais viram "Ana" e "Ana (2)" */
function rotulo(sid) { const n = E.nomes[sid] || "", iguais = Object.keys(E.nomes).filter(x => E.nomes[x] === n).sort(), k = iguais.indexOf(sid); return k > 0 ? `${n} (${k + 1})` : n; }
const alfabeto = l => [...l].sort((a, b) => rotulo(a).localeCompare(rotulo(b)) || a.localeCompare(b));

/* ---------- pontos: 10 se só um escreveu, 5 se é repetida, 0 se não vale ---------- */
const texto = (s, c) => (E.resp[s] || [])[c] || "";
const vale = (s, c) => !!limpa(texto(s, c)) && (E.veto[s + "|" + c] ?? comeca(texto(s, c), E.letra));
const donos = c => Object.keys(E.resp).filter(s => texto(s, c));
const ponto = (s, c) => !vale(s, c) ? 0 : donos(c).some(o => o !== s && vale(o, c) && limpa(texto(o, c)) === limpa(texto(s, c))) ? 5 : 10;
const rodada = s => E.cats.reduce((t, _, c) => t + ponto(s, c), 0);
const total = s => (E.pontos[s] || 0) + rodada(s);
function classificacao() {
  const on = online(), l = Object.keys(E.nomes).map(s => ({ s, p: total(s) })).filter(x => x.p || on.has(x.s));
  return l.map(x => ({ ...x, lugar: 1 + l.filter(y => y.p > x.p).length })).sort((a, b) => a.lugar - b.lugar || rotulo(a.s).localeCompare(rotulo(b.s)));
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
    if (Object.keys(E.nomes).length >= 60) { const on = online(); Object.keys(E.nomes).forEach(s => { if (!on.has(s) && !E.pontos[s] && !E.resp[s]) delete E.nomes[s]; }); }
    E.nomes[sid] = String(d.nome || "").trim().slice(0, 30) || "Aluno"; salvar(); cx.set(c.connectionId, { c, sid, ult: "" });
    if (!ja) avisar(`${E.nomes[sid]} entrou`);
    pintarSala(); return enviar();
  }
  const x = cx.get(c.connectionId); if (!x) return;
  if (d.t === "dedos" && E.fase === "dedos" && Number.isInteger(d.d) && d.d >= 0 && d.d <= 10) { E.dedos[x.sid] = d.d; salvar(); pintarSala(); return enviar(); }
  /* as palavras chegam enquanto o aluno escreve; as últimas podem chegar logo depois do fim */
  const atrasada = E.fase === "correcao" && Date.now() - fechou < 3000;
  if (d.t !== "resp" || d.n !== E.n || !Array.isArray(d.l) || !(E.fase === "escrita" || atrasada)) return;
  E.resp[x.sid] = E.cats.map((_, i) => String(d.l[i] || "").trim().slice(0, 30));
  if (atrasada) return desenhar();
  if (d.stop === true && !E.parou && completo(x.sid)) { E.parou = x.sid; E.fim = Math.min(E.fim, Date.now() + ESPERA_STOP * 1000); }
  salvar(); pintarSala(); enviar();
}
const completo = s => E.cats.every((_, c) => limpa(texto(s, c)));
/* o que cada celular mostra agora */
function visao(sid) {
  if (E.fase === "entrada") return { k: "espera" };
  if (E.fase === "dedos") return { k: "dedos", d: E.dedos[sid] ?? -1 };
  if (E.fase === "letra") return { k: "olhe" };
  if (E.fase === "escrita") return { k: "escreve", n: E.n, letra: E.letra, cats: E.cats, fim: E.fim, parou: E.parou ? rotulo(E.parou) : "", r: E.resp[sid] || [] };
  if (E.fase === "correcao") return { k: "corrige", letra: E.letra, l: E.cats.slice(0, E.c + 1).map((x, c) => ({ c: x, r: texto(sid, c), p: ponto(sid, c) })) };
  const eu = classificacao().find(x => x.s === sid) || { p: 0, lugar: 0 };
  return { k: E.fase, p: eu.p, lugar: eu.lugar };
}
function enviar() { cx.forEach(x => { try { const v = visao(x.sid), s = JSON.stringify(v); if (!x.c.open || s === x.ult) return; x.c.send({ t: "tela", v, agora: Date.now() }); x.ult = s; } catch (e) {} }); }

/* ---------- desenho ---------- */
const D = {
  entrada: () => `<div class="entrada ade"><div><div class="qr"></div><div class="cod"></div><p class="end">${esc(base().replace(/^https?:\/\//, ""))}jogar.html</p></div><div class="col"><h1>Adedonha</h1>
    <div class="fichas" role="group" aria-label="Categorias">${[...CATS, ...E.extras].map(c => `<button data-cat="${esc(c)}" aria-pressed="${E.cats.includes(c)}">${esc(c)}</button>`).join("")}<input id="outra" maxlength="24" placeholder="Outra categoria" aria-label="Outra categoria" autocomplete="off"></div>
    <div class="fichas" role="group" aria-label="Tempo">${TEMPOS.map(t => `<button data-tempo="${t}" aria-pressed="${E.tempo === t}">${t / 60} min</button>`).join("")}</div>
    <div class="nomes" id="gente"></div><button class="ir" data-ir>Começar</button></div></div>`,
  dedos: () => `<div class="centro"><h1>Quantos dedos?</h1><div class="nomes" id="gente"></div><button class="ir" data-ir>Adedonha!</button></div>`,
  letra() {
    const l = alfabeto(Object.keys(E.dedos));
    return `<div class="centro">${l.length ? `<div class="todos ${l.length > 21 ? "mini" : l.length > 8 ? "muitos" : ""}">${l.map(s => `<div>${maos(E.dedos[s])}<b>${esc(rotulo(s))}: ${E.dedos[s]}</b></div>`).join("")}</div>` : ""}
      <div class="abc">${E.livres.map(x => `<i>${x}</i>`).join("")}</div><div class="final" id="final"></div></div>`;
  },
  escrita: () => `<div class="escrita"><div class="letra">${E.letra}</div><div class="col"><div class="tempo" id="tempo" role="timer"></div><p class="parou" id="parou"></p><ul class="cats">${E.cats.map(c => `<li>${esc(c)}</li>`).join("")}</ul><div class="nomes" id="gente"></div><button class="ir" data-ir>Parar agora</button></div></div>`,
  correcao() {
    const c = E.c, l = donos(c).sort((a, b) => vale(b, c) - vale(a, c) || limpa(texto(a, c)).localeCompare(limpa(texto(b, c))) || rotulo(a).localeCompare(rotulo(b)));
    cartas = l;
    return `<span class="conta">${c + 1} de ${E.cats.length}</span><div class="centro"><h2><b class="selo">${E.letra}</b> ${esc(E.cats[c])}</h2><div class="cartas ${l.length > 18 ? "mini" : l.length > 8 ? "muitos" : ""}">${l.map((s, i) => { const p = ponto(s, c); return `<button data-carta="${i}" class="${p ? "" : "nao"}" title="Aceitar ou recusar"><span><b>${esc(texto(s, c))}</b><small>${esc(rotulo(s))}</small></span><em>${p}</em></button>`; }).join("") || `<p class="boas">Ninguém escreveu.</p>`}</div>
      <button class="ir" data-ir>${c < E.cats.length - 1 ? "Próxima categoria" : "Ver os pontos"}</button></div>`;
  },
  placar: () => `<div class="centro"><h2>Pontos</h2>${lista(classificacao())}<div class="dupla"><button class="ir" data-ir>Próxima letra</button><button class="ir leve" data-fim>Terminar o jogo</button></div></div>`,
  fim() {
    const l = classificacao(), g = l.filter(x => x.lugar === 1 && x.p), n = g.map(x => esc(rotulo(x.s))), nomes = n.length > 1 ? n.slice(0, -1).join(", ") + " e " + n.at(-1) : n[0];
    return `<div class="centro"><p class="boas">Boas festas!</p><h1 class="${(nomes || "").length > 24 ? "menor" : ""}">${nomes ? `🏆 ${nomes}` : "Fim de jogo"}</h1>${lista(l)}<button class="ir" data-ir>Jogar de novo</button></div>`;
  }
};
let cartas = [];
const lista = l => `<ol class="pontos ${l.length > 18 ? "mini" : l.length > 8 ? "muitos" : ""}">${l.map(x => `<li class="l${x.p ? x.lugar : 0}"><i>${x.lugar}º</i><span>${esc(rotulo(x.s))}</span><b>${x.p}</b></li>`).join("")}</ol>`;
function desenhar() { tela.innerHTML = D[E.fase](); salvar(); pintarSala(); relogio(); enviar(); if (E.fase === "letra") contar(); }
function pintarSala() {
  const n = online(), g = $("gente");
  $("estado").textContent = status === "on" ? `🟢 ${n.size} ${n.size === 1 ? "celular" : "celulares"}` : status === "erro" ? "🔴 Sem internet" : "⏳ Abrindo a sala";
  document.querySelectorAll(".cod").forEach(e => e.textContent = (codigo || "").toUpperCase());
  document.querySelectorAll(".qr").forEach(q => { const u = base() + "jogar.html?s=" + codigo; if (!codigo || typeof qrcode === "undefined" || q.dataset.u === u) return; const c = qrcode(0, "M"); c.addData(u); c.make(); q.innerHTML = c.createSvgTag({ cellSize: 8, margin: 2, scalable: true }); q.dataset.u = u; });
  if ($("parou")) $("parou").textContent = E.parou ? `${rotulo(E.parou)} disse STOP!` : "";
  if (!g) return;
  const pronto = s => E.fase === "dedos" ? s in E.dedos : E.fase === "escrita" && completo(s);
  g.innerHTML = alfabeto(n).map(s => `<span class="${pronto(s) ? "ok" : ""}">${pronto(s) ? (E.fase === "dedos" ? "✊ " : "✅ ") : ""}${esc(rotulo(s))}</span>`).join("");
  g.classList.toggle("muitos", n.size > 10);
  if (E.fase === "entrada") tela.querySelector("[data-ir]").hidden = n.size < 2 || !E.cats.length;
}
let tAviso; function avisar(t) { const e = $("aviso"); e.textContent = t; e.classList.add("on"); clearTimeout(tAviso); tAviso = setTimeout(() => e.classList.remove("on"), 2000); }

/* ---------- jogo ---------- */
function relogio() {
  if (E.fase !== "escrita") return;
  const s = Math.max(0, Math.ceil((E.fim - Date.now()) / 1000)), e = $("tempo");
  if (e) { e.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; e.classList.toggle("pouco", s <= 10); }
  if (!s) fechar();
}
setInterval(relogio, 250);
function fechar() { fechou = Date.now(); E.fase = "correcao"; E.c = 0; desenhar(); }
/* soma os dedos e conta o alfabeto até a letra; letras que já saíram ficam de fora */
function somar() {
  E.livres = LETRAS.filter(x => !E.usadas.includes(x)); if (!E.livres.length) { E.usadas = []; E.livres = LETRAS; }
  E.soma = Object.values(E.dedos).reduce((a, b) => a + b, 0); E.passos = E.soma || 1 + acaso(E.livres.length);
  E.letra = E.livres[(E.passos - 1) % E.livres.length]; E.foi = false; E.fase = "letra"; desenhar();
}
function contar() {
  const t = [...tela.querySelectorAll(".abc i")], fim = E.passos - 1, n = E.n, fica = $("final");
  const marca = k => t.forEach((e, i) => e.classList.toggle("aqui", i === k % t.length));
  const pronto = () => { marca(fim); E.foi = true; salvar(); fica.innerHTML = `<h1 class="pula">Letra ${E.letra}!</h1><button class="ir" data-ir>Valendo!</button>`; };
  if (E.foi) return pronto();
  const dura = matchMedia("(prefers-reduced-motion:reduce)").matches ? 200 : Math.min(5500, 900 + fim * 130), ini = performance.now();
  (function anda(agora) {
    if (!fica.isConnected || E.n !== n || E.fase !== "letra") return;
    const p = Math.min(1, Math.max(0, (agora - ini) / dura)), k = Math.floor((1 - (1 - p) ** 2) * fim + 1e-6);
    marca(k); fica.innerHTML = `<h1>${k + 1}</h1>`; p < 1 ? requestAnimationFrame(anda) : setTimeout(() => { if (fica.isConnected) pronto(); }, 500);
  })(ini);
}
function outraRodada() { E.n++; E.dedos = {}; E.resp = {}; E.veto = {}; E.parou = ""; E.c = 0; E.fase = "dedos"; }
function agir() {
  if (E.fase === "entrada") { if (online().size < 2 || !E.cats.length) return; outraRodada(); }
  else if (E.fase === "dedos") return somar();
  else if (E.fase === "letra") { if (!E.foi) return; E.usadas.push(E.letra); E.fim = Date.now() + E.tempo * 1000; E.fase = "escrita"; }
  else if (E.fase === "escrita") return fechar();
  else if (E.fase === "correcao") { if (E.c < E.cats.length - 1) E.c++; else E.fase = "placar"; }
  else if (E.fase === "placar") { const p = {}; Object.keys(E.nomes).forEach(s => { const t = total(s); if (t) p[s] = t; }); outraRodada(); E.pontos = p; }
  else { E.pontos = {}; E.usadas = []; E.resp = {}; E.veto = {}; E.fase = "entrada"; }
  desenhar();
}
function voltar() {
  if (E.fase === "fim") E.fase = "placar"; else if (E.fase === "placar") E.fase = "correcao"; else if (E.fase === "correcao" && E.c) E.c--; else return;
  desenhar();
}
function categoria(c) { if (E.cats.includes(c)) E.cats = E.cats.filter(x => x !== c); else if (E.cats.length < MAX_CATS) E.cats.push(c); else return avisar(`No máximo ${MAX_CATS} categorias`); desenhar(); }
tela.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
  if ("ir" in d) agir(); else if ("fim" in d) { E.fase = "fim"; desenhar(); }
  else if (d.cat) categoria(d.cat); else if (d.tempo) { E.tempo = +d.tempo; desenhar(); }
  else if (d.carta) { const s = cartas[d.carta]; E.veto[s + "|" + E.c] = !vale(s, E.c); desenhar(); }
});
tela.addEventListener("keydown", e => {
  if (e.target.id !== "outra" || e.key !== "Enter" || e.isComposing) return;
  const c = e.target.value.trim(), ja = [...CATS, ...E.extras].find(x => limpa(x) === limpa(c)); if (!limpa(c)) return;
  if (!ja) E.extras.push(c);
  if (!E.cats.includes(ja || c)) categoria(ja || c);
  desenhar(); $("outra").focus();
});
$("cheia").onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
/* apagar tudo pede um segundo clique */
{ const b = $("nova"), antes = b.textContent; let t; const volta = () => { clearTimeout(t); b.classList.remove("certeza"); b.textContent = antes; };
  b.onclick = () => { if (!b.classList.contains("certeza")) { b.classList.add("certeza"); b.textContent = "Apagar tudo?"; t = setTimeout(volta, 4000); return; }
    volta(); const velho = peer, { extras, cats, tempo } = E; peer = null; cx.clear(); if (velho) velho.destroy(); E = Object.assign(novo(), { extras, cats, tempo }); codigo = null; abrir(); desenhar(); }; }
addEventListener("keydown", e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || e.target.tagName === "INPUT") return;
  if (e.key === "ArrowRight" || e.key === "PageDown") { if (E.fase !== "escrita") agir(); } else if (e.key === "ArrowLeft" || e.key === "PageUp") voltar(); else if (e.key.toLowerCase() === "f") $("cheia").click();
});
function escala() { const s = Math.min(innerWidth / 1920, innerHeight / 1080); $("palco").style.transform = `scale(${s}) translate(-50%,-50%)`; }
addEventListener("resize", escala); escala();
desenhar(); abrir();
})();
