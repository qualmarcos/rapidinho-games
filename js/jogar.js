(() => {
const PFX = "rapidinho-adedonha-";
const ICE = { config: { iceServers: [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "turn:openrelay.metered.ca:80", username: "openrelayproject", credential: "openrelayproject" },
  { urls: "turn:openrelay.metered.ca:443", username: "openrelayproject", credential: "openrelayproject" },
  { urls: "turn:openrelay.metered.ca:443?transport=tcp", username: "openrelayproject", credential: "openrelayproject" }] } };
const $ = id => document.getElementById(id), app = $("app");
const { limpa, comeca, maos } = PALAVRAS;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const L = { get(k) { try { return localStorage.getItem("pr-games-" + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem("pr-games-" + k, v); } catch (e) {} } };
const limpar = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, "");
const daURL = limpar(new URLSearchParams(location.search).get("s") || "");
let codigo = daURL, nome = L.get("nome") || "", sid = "", dentro = false, peer = null, con = null, espera = null, V = { k: "espera" }, chave = "", dif = 0, religou = false, rasc = null, tRasc;
/* um identificador diferente para cada sala: o de uma sala não serve em outra */
function entrarNaSala() {
  sid = L.get("sid-" + codigo);
  if (!sid) { sid = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, "0")).join(""); L.set("sid-" + codigo, sid); }
  L.set("sala-adedonha", codigo); dentro = true;
}
const rede = t => $("rede").textContent = t;

function entrada() {
  app.innerHTML = `<h1>Olá! Qual é o seu nome?</h1>${daURL ? "" : `<label for="c">Código da sala</label><input id="c" maxlength="8" autocomplete="off" autocapitalize="characters" value="${esc(codigo.toUpperCase())}">`}
    <label for="n">Nome</label><input id="n" maxlength="30" autocomplete="given-name" value="${esc(nome)}"><button class="ir" id="go">Entrar</button>`;
  const go = () => { const n = $("n").value.trim(); if ($("c")) codigo = limpar($("c").value); if (!n) return $("n").focus(); if (!codigo) return $("c").focus(); nome = n; L.set("nome", n); entrarNaSala(); chave = ""; conectar(); desenhar(); };
  $("go").onclick = go; app.querySelectorAll("input").forEach(i => i.onkeydown = e => { if (e.key === "Enter") go(); });
}
function depois() { clearTimeout(espera); if (dentro) espera = setTimeout(conectar, 3000); }
function conectar() {
  clearTimeout(espera); if (!dentro) return;
  if (typeof Peer === "undefined") return rede("🔴 Sem internet");
  rede("⏳ Conectando");
  if (!peer || peer.destroyed) {
    const p = peer = new Peer(undefined, ICE);
    p.on("open", ligar);
    p.on("error", e => { rede(e.type === "peer-unavailable" ? "⏳ Procurando a sala" : "🔴 Sem conexão"); depois(); });
    p.on("disconnected", () => { if (!(con && con.open)) depois(); });
  } else if (peer.disconnected) { try { peer.reconnect(); } catch (e) { peer.destroy(); depois(); } }
  else if (peer.open) ligar();
}
function ligar() {
  if (con && con.open) return rede("🟢 Conectado");
  const c = con = peer.connect(PFX + codigo, { reliable: true });
  const prazo = setTimeout(() => { if (c === con && !c.open) { c.close(); depois(); } }, 12000);
  c.on("open", () => { clearTimeout(prazo); rede("🟢 Conectado"); religou = true; c.send({ t: "entrar", sid, nome }); });
  c.on("data", d => { if (c !== con || !d || d.t !== "tela" || !d.v) return; dif = Date.now() - d.agora || 0;
    if (V.k === "escreve" && d.v.k === "corrige") mandarRascunho(); // as últimas letras digitadas
    V = d.v; desenhar(); if (religou) { religou = false; if (V.k === "escreve") mandarRascunho(); } });
  c.on("close", () => { if (c === con) { rede("⏳ Reconectando"); depois(); } });
  c.on("error", () => { if (c === con) depois(); });
}
function mandar(m) { if (con && con.open) { con.send(m); return true; } rede("🔴 Sem conexão"); depois(); return false; }

/* rasc = o que está escrito nesta rodada; vai para o telão enquanto o aluno digita */
function mandarRascunho(stop) { clearTimeout(tRasc); if (rasc) mandar(stop ? { t: "resp", n: rasc.n, l: rasc.l, stop: true } : { t: "resp", n: rasc.n, l: rasc.l }); }
const num = x => Number(x) || 0;
const meio = (e, t, p) => `<div class="meio"><div>${e}</div><h1>${t}</h1>${p ? `<p>${p}</p>` : ""}</div>`;
function desenhar() {
  if (!dentro) return entrada();
  const v = V, nova = v.k + (v.n || ""), mesma = nova === chave && !!$("quem"); chave = nova; if (!mesma) scrollTo(0, 0);
  if (v.k === "escreve") { if (!mesma) montar(v); return tique(); }
  let h = "";
  if (v.k === "dedos") h = `<h1>Quantos dedos?</h1><div class="grade">${[...Array(11).keys()].map(i => `<button data-d="${i}" aria-pressed="${v.d === i}" aria-label="${i}">${maos(i)}<b>${i}</b></button>`).join("")}</div>`;
  else if (v.k === "olhe") h = meio("👀", "Olhe para a tela!", "Qual é a letra?");
  else if (v.k === "corrige") h = `<h1>Letra ${esc(v.letra)}</h1><ul class="minhas">${v.l.map(x => `<li><span><small>${esc(x.c)}</small>${esc(x.r || "—")}</span><b class="${num(x.p) ? "" : "zero"}">${num(x.p) ? "+" : ""}${num(x.p)}</b></li>`).join("")}</ul>`;
  else if (v.k === "placar") h = meio("⭐", `${num(v.p)} pontos`, num(v.lugar) ? `Você está em ${num(v.lugar)}º lugar.` : "");
  else if (v.k === "fim") h = v.lugar === 1 && v.p ? meio("🏆", "Você ganhou!", `${num(v.p)} pontos. Boas festas!`) : meio("🎆", `${num(v.p)} pontos`, "Boas festas!");
  else h = meio("🎅", `Olá, ${esc(nome)}!`, "O jogo já vai começar.");
  app.innerHTML = h + rodape(); ligarComuns();
  app.querySelectorAll("[data-d]").forEach(b => b.onclick = () => mandar({ t: "dedos", d: +b.dataset.d }));
}
const rodape = () => `<p class="quem" id="quem">${esc(nome)} <button id="mudar">mudar nome</button></p>`;
function ligarComuns() { $("mudar").onclick = () => { dentro = false; clearTimeout(espera); const c = con; con = null; if (c) c.close(); V = { k: "espera" }; rasc = null; rede(""); entrada(); }; }

/* Os campos são criados uma vez por rodada: as novidades da sala nunca apagam o que está escrito. */
function montar(v) {
  if (!rasc || rasc.n !== v.n) rasc = { n: v.n, l: v.cats.map((_, i) => v.r[i] || "") };
  app.innerHTML = `<div class="topo"><b class="letra">${esc(v.letra)}</b><div><span id="tempo" role="timer"></span><p id="parou" role="status"></p></div></div>${v.cats.map((c, i) => `<label for="r${i}">${esc(c)}</label><input id="r${i}" data-l maxlength="30" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="${i < v.cats.length - 1 ? "next" : "done"}" value="${esc(rasc.l[i])}">`).join("")}<button class="ir stop" id="stop">STOP!</button>` + rodape();
  ligarComuns();
  const campos = [...app.querySelectorAll("[data-l]")], ver = () => { campos.forEach(e => e.classList.toggle("errada", !!limpa(e.value) && !comeca(e.value, v.letra))); $("stop").disabled = !!V.parou || !campos.every(e => limpa(e.value)); };
  campos.forEach((e, i) => {
    e.oninput = () => { rasc.l[i] = e.value; ver(); clearTimeout(tRasc); tRasc = setTimeout(() => mandarRascunho(), 350); };
    e.onkeydown = k => { if (k.key === "Enter" && !k.isComposing) campos[i + 1] ? campos[i + 1].focus() : e.blur(); };
  });
  $("stop").onclick = () => mandarRascunho(true); ver();
}
function tique() {
  if (V.k !== "escreve" || !$("tempo")) return;
  const s = Math.max(0, Math.ceil((V.fim + dif - Date.now()) / 1000));
  $("tempo").textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; $("tempo").classList.toggle("pouco", s <= 10);
  $("parou").textContent = V.parou ? `${V.parou} disse STOP!` : ""; if (V.parou) $("stop").disabled = true;
}
setInterval(tique, 250);
desenhar();
/* só volta sozinho para a última sala em que o aluno tocou em Entrar */
if (nome && codigo && L.get("sala-adedonha") === codigo) { entrarNaSala(); conectar(); desenhar(); }
})();
