(() => {
const PFX = "rapidinho-games-";
const ICE = { config: { iceServers: [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "turn:openrelay.metered.ca:80", username: "openrelayproject", credential: "openrelayproject" },
  { urls: "turn:openrelay.metered.ca:443", username: "openrelayproject", credential: "openrelayproject" },
  { urls: "turn:openrelay.metered.ca:443?transport=tcp", username: "openrelayproject", credential: "openrelayproject" }] } };
const $ = id => document.getElementById(id), app = $("app");
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const L = { get(k) { try { return localStorage.getItem("pr-games-" + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem("pr-games-" + k, v); } catch (e) {} } };
const limpar = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, "");
const daURL = limpar(new URLSearchParams(location.search).get("s") || "");
let codigo = daURL, nome = L.get("nome") || "", sid = "", dentro = false, peer = null, con = null, espera = null, V = { k: "espera" }, chave = "", seq = [], ver = false, dica = {};
const num = x => Number(x) || 0;
/* um identificador diferente para cada sala: o de uma sala não serve em outra */
function entrarNaSala() {
  sid = L.get("sid-" + codigo);
  if (!sid) { sid = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, "0")).join(""); L.set("sid-" + codigo, sid); }
  L.set("sala", codigo); dentro = true;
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
  c.on("open", () => { clearTimeout(prazo); rede("🟢 Conectado"); c.send({ t: "entrar", sid, nome }); });
  c.on("data", d => { if (c === con && d && d.t === "tela" && d.v) { V = d.v; desenhar(); } });
  c.on("close", () => { if (c === con) { rede("⏳ Reconectando"); depois(); } });
  c.on("error", () => { if (c === con) depois(); });
}
function mandar(m) { if (con && con.open) { con.send(m); return true; } rede("🔴 Sem conexão"); depois(); return false; }

const foto = f => f ? `<div class="foto"><i style="background-image:url(img/${esc(f)}.jpg)"></i><img src="img/${esc(f)}.jpg" alt=""></div>` : "";
function desenhar() {
  if (!dentro) return entrada();
  const v = V, nova = JSON.stringify([v.k, v.j, v.i, v.s]), mesma = nova === chave;
  const rasc = mesma && $("tx") ? $("tx").value : null, foco = mesma && document.activeElement === $("tx");
  if (!mesma) { seq = v.tipo === "ordem" && Array.isArray(v.r) ? [...v.r] : []; ver = false; if (v.k === "dicas") dica = v.r ? { ...v.r } : { jeito: [], extra: "" }; scrollTo(0, 0); } chave = nova;
  const topo = v.nome ? `<p class="nome"><span>${esc(v.nome)}</span>${v.n > 1 ? `<span>${num(v.i) + 1} de ${num(v.n)}</span>` : ""}</p>` : "";
  const titulo = v.p ? `<h1>${esc(v.p).replace(/\[(.+?)\]/, "<mark>$1</mark>")}</h1>` : "";
  let h = "";
  if (v.k === "perg") {
    h = topo + foto(v.f) + titulo;
    if (v.tipo === "texto") h += `<label for="tx">Escreva a palavra certa</label><input id="tx" maxlength="40" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" value="${esc(rasc ?? v.r ?? "")}"><button class="ir" id="ok">Enviar</button>`;
    else if (v.tipo === "ordem") h += `<label>Toque nas frases em ordem</label>` + v.o.map((t, k) => `<button class="op ${seq.includes(k) ? "sel" : ""}" data-s="${k}"><b>${seq.includes(k) ? seq.indexOf(k) + 1 : ""}</b>${esc(t)}</button>`).join("") + `<button class="ir" id="ok" ${seq.length < v.o.length ? "disabled" : ""}>Enviar</button>`;
    else h += v.o.map((t, k) => `<button class="op ${v.r === k ? "sel" : ""}" data-v="${k}"><b>${v.tipo === "vf" ? "VF"[k] : "ABCDE"[k]}</b>${esc(t)}</button>`).join("");
    if (v.r !== null) h += `<p class="msg">Resposta enviada. Você ainda pode mudar.</p>`;
  } else if (v.k === "res") {
    const c = v.nota === null ? ["nao", "Você não respondeu."] : v.nota === 1 ? ["", "🎉 Muito bem!"] : v.nota > 0 ? ["", `Quase! ${Math.round(v.nota * v.o.length)} de ${v.o.length} no lugar certo.`] : ["nao", "Não foi desta vez."];
    h = topo + titulo + `<p class="msg ${c[0]}">${c[1]}</p>` + (Array.isArray(v.certa) ? v.certa.map((t, k) => `<div class="op" style="margin:10px 0 0"><b>${k + 1}</b>${esc(t)}</div>`).join("") : `<div class="op sel" style="margin-top:14px"><b>✓</b>${esc(v.certa)}</div>`)
      + `<p class="msg exp">${esc(v.e)}</p><div class="meio" style="padding-top:20px"><p class="pts">+${num(v.pts)}</p><p>Total: <b>${num(v.total)}</b> pontos</p></div>`;
  } else if (v.k === "dicas") {
    const lista = (campo, l) => `<div class="chips">${l.map(x => `<button data-d="${campo}" data-x="${esc(x)}" class="${[].concat(dica[campo] || []).includes(x) ? "sel" : ""}">${esc(x)}</button>`).join("")}</div>`;
    h = `<p class="nome">🎁 Amigo secreto</p><button class="segredo" id="ver">${ver ? esc(v.para) : "🤫 Ver o nome"}<small>${ver ? "Toque para esconder" : "Só você pode ver!"}</small></button>
      <label>É uma pessoa… (1 ou 2)</label>${lista("jeito", v.op.jeito)}<label>Gosta de…</label>${lista("gosta", v.op.gosta)}<label>O meu presente é…</label>${lista("presente", v.op.presente)}
      <label for="tx">Mais uma dica (opcional)</label><input id="tx" maxlength="80" autocomplete="off" placeholder="Essa pessoa mora em…" value="${esc(dica.extra || "")}">
      <button class="ir" id="ok" ${dica.jeito.length && dica.gosta && dica.presente ? "" : "disabled"}>Enviar</button>${v.r ? `<p class="msg">Dicas enviadas. Você ainda pode mudar.</p>` : ""}`;
  } else if (v.k === "fala") {
    h = `<p class="nome">🎁 Amigo secreto</p><h1>É a sua vez! Leia para a turma:</h1>${(v.fr.length ? v.fr : ["Meu amigo secreto é uma pessoa…"]).map(f => `<p class="fala">${esc(f)}</p>`).join("")}
      <button class="segredo" id="ver" style="margin-top:16px">${ver ? esc(v.para) : "🤫 Ver o nome"}<small>${ver ? "Toque para esconder" : "Só você pode ver!"}</small></button>`;
  } else if (v.k === "palpite") {
    h = `<p class="nome">🎁 ${esc(v.de)} diz:</p>${v.fr.map(f => `<p class="fala">${esc(f)}</p>`).join("")}<h1 style="margin-top:18px">${v.o.length ? "Quem é o amigo secreto?" : "Só falta uma pessoa! Quem é?"}</h1>`
      + v.o.map((t, k) => `<button class="op ${v.r === k ? "sel" : ""}" data-p="${k}"><b>${k + 1}</b>${esc(t)}</button>`).join("") + (v.r !== null ? `<p class="msg">Resposta enviada. Você ainda pode mudar.</p>` : "");
  } else if (v.k === "amres") {
    h = `<div class="meio"><div>${v.souEu ? "🎁" : "🎉"}</div><h1>${v.souEu ? `Você é o amigo secreto de ${esc(v.de)}!` : `É ${esc(v.para)}!`}</h1>${v.certo === null ? "" : `<p class="msg ${v.certo ? "" : "nao"}">${v.certo ? "🎉 Muito bem!" : "Não foi desta vez."}</p>`}<p style="margin-top:16px">Total: <b>${num(v.total)}</b> pontos</p></div>`;
  } else if (v.k === "cores") {
    h = `<h1>Que cor você vai usar no Ano-Novo?</h1><div class="cores">${v.cores.map((c, k) => `<button data-c="${k}" class="${v.r === k ? "sel" : ""}" ${v.ab ? "disabled" : ""} style="background:${esc(c[1])};color:${["Branco", "Amarelo", "Rosa"].includes(c[0]) ? "#0F3B2C" : "#fff"}">${esc(c[0])}</button>`).join("")}</div>${v.sig ? `<p class="msg exp">A sua cor significa: ${esc(v.sig)}.</p>` : ""}`;
  } else if (v.k === "mural") {
    h = `<h1>Em 2027, eu vou…</h1>` + (v.meus.length < 3 ? `<label for="tx">Complete a frase</label><input id="tx" maxlength="80" autocomplete="off" value="${esc(rasc ?? "Eu vou ")}"><div class="chips">${v.verbos.map(w => `<button data-w="${esc(w)}">${esc(w)}</button>`).join("")}</div><button class="ir" id="ok">Enviar</button>` : "") + v.meus.map(m => `<p class="msg">${esc(m)}</p>`).join("");
  } else if (v.k === "placar") h = `<div class="meio"><div>${["", "🥇", "🥈", "🥉"][num(v.lugar)] || "⭐"}</div><h1>${v.final ? `Parabéns, ${esc(nome)}!` : esc(nome)}</h1><p class="pts">${num(v.p)}</p><p>${num(v.lugar)}º lugar de ${num(v.de)}</p></div>`;
  else h = `<div class="meio"><div>${v.video ? "🎬" : v.amigo ? "🎁" : window.NATAL ? "🎅" : "👀"}</div><h1>Olá, ${esc(nome)}!</h1><p>${v.video ? "Assista à história com atenção." : "Olhe para a tela do professor."}</p></div>`;
  app.innerHTML = h + `<p class="quem">${esc(nome)} <button id="mudar">mudar nome</button></p>`;

  $("mudar").onclick = () => { dentro = false; clearTimeout(espera); const c = con; con = null; if (c) c.close(); V = { k: "espera" }; rede(""); entrada(); };
  const resp = r => mandar({ t: "resp", j: v.j, i: v.i, v: r });
  app.querySelectorAll("[data-v]").forEach(b => b.onclick = () => resp(+b.dataset.v));
  app.querySelectorAll("[data-c]").forEach(b => b.onclick = () => mandar({ t: "cor", v: +b.dataset.c }));
  app.querySelectorAll("[data-s]").forEach(b => b.onclick = () => { const k = +b.dataset.s; seq = seq.includes(k) ? seq.filter(x => x !== k) : [...seq, k]; desenhar(); });
  app.querySelectorAll("[data-w]").forEach(b => b.onclick = () => { $("tx").value = "Eu vou " + b.dataset.w + " "; $("tx").focus(); });
  app.querySelectorAll("[data-p]").forEach(b => b.onclick = () => mandar({ t: "palpite", i: v.i, v: +b.dataset.p }));
  app.querySelectorAll("[data-d]").forEach(b => b.onclick = () => {
    const c = b.dataset.d, x = b.dataset.x;
    if (c === "jeito") dica.jeito = dica.jeito.includes(x) ? dica.jeito.filter(y => y !== x) : [...dica.jeito, x].slice(-2); else dica[c] = x;
    desenhar();
  });
  if ($("ver")) $("ver").onclick = () => { ver = !ver; desenhar(); };
  const tx = $("tx"), ok = $("ok");
  if (v.k === "dicas") tx.oninput = () => { dica.extra = tx.value; };
  if (ok) ok.onclick = () => {
    if (v.k === "mural") { const s = tx.value.trim(); if (/^(eu vou)?$/i.test(s)) return tx.focus(); if (mandar({ t: "desejo", s })) tx.value = "Eu vou "; }
    else if (v.k === "dicas") mandar({ t: "dica", ...dica });
    else if (v.tipo === "ordem") resp(seq);
    else if (tx.value.trim()) resp(tx.value.trim());
  };
  if (tx) { tx.onkeydown = e => { if (e.key === "Enter") ok.click(); }; if (foco) { tx.focus(); tx.setSelectionRange(tx.value.length, tx.value.length); } }
}
desenhar();
/* só volta sozinho para a última sala em que o aluno tocou em Entrar */
if (nome && codigo && L.get("sala") === codigo) { entrarNaSala(); conectar(); desenhar(); }
})();
