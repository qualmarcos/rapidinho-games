(() => {
const PFX = "rapidinho-oculto-";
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
let codigo = daURL, nome = L.get("nome") || "", sid = "", dentro = false, peer = null, con = null, espera = null, V = { k: "espera" }, chave = "", rasc = null, ver = false, minha = null, doAmigo = null;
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
  c.on("data", d => { if (c === con && d && d.t === "tela" && d.v) { V = d.v; desenhar(); } else if (c === con && d && d.t === "foto" && FOTO.test(d.d)) { doAmigo = { v: d.v, d: d.d }; desenhar(); } });
  c.on("close", () => { if (c === con) { rede("⏳ Reconectando"); depois(); } });
  c.on("error", () => { if (c === con) depois(); });
}
function mandar(m) { if (con && con.open) { con.send(m); return true; } rede("🔴 Sem conexão"); depois(); return false; }

const FOTO = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/;
/* diminui a foto antes de enviar; isso também apaga a localização gravada nela */
function reduzir(arq) {
  return new Promise((ok, no) => {
    const l = new FileReader(); l.onerror = no; l.onload = () => {
      const i = new Image(); i.onerror = no; i.onload = () => {
        const e = Math.min(1, 1000 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement("canvas"), x = c.getContext("2d");
        c.width = Math.max(1, Math.round(i.naturalWidth * e)); c.height = Math.max(1, Math.round(i.naturalHeight * e));
        x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); ok(c.toDataURL("image/jpeg", .78));
      }; i.src = l.result;
    }; l.readAsDataURL(arq);
  });
}
/* o nome só aparece quando o aluno toca */
const segredo = v => !v.para ? "" : `<button class="segredo" id="ver">${ver ? `${esc(v.para)}<small>${v.quer.length ? "Quer ganhar: " + v.quer.map(esc).join(" · ") : v.foto ? "Quer ganhar:" : "Ainda não escreveu a lista."}</small>${v.foto && doAmigo && doAmigo.v === v.foto ? `<img src="${doAmigo.d}" alt="Foto do presente">` : ""}<small>Toque para esconder</small>` : `🤫 Quem você tirou?<small>Toque para ver. Só você pode saber!</small>`}</button>`;
function desenhar() {
  if (!dentro) return entrada();
  const v = V, mesma = v.k === chave, campos = () => [...app.querySelectorAll("[data-l]")];
  if (mesma && campos().length) rasc = campos().map(e => e.value); else if (!mesma) { rasc = v.r && v.r.length ? [...v.r] : null; ver = false; scrollTo(0, 0); }
  const foco = mesma ? campos().indexOf(document.activeElement) : -1, cur = foco >= 0 ? document.activeElement.selectionStart : 0; chave = v.k;
  const meio = (e, t, p) => `<div class="meio"><div>${e}</div><h1>${t}</h1>${p ? `<p>${p}</p>` : ""}</div>`;
  let h = "";
  if (v.k === "lista") h = (v.para ? segredo(v) : `<p class="msg" style="margin:0 0 24px">O sorteio já começou. Fale com o professor.</p>`) + `<h1>O que você quer ganhar?</h1>${[0, 1, 2].map(i => `<input data-l maxlength="60" autocomplete="off" aria-label="Presente ${i + 1}" placeholder="${["Eu quero um livro", "Eu quero uma viagem", "Eu quero…"][i]}" value="${esc((rasc || v.r)[i] || "")}">`).join("")}<label class="galeria">📷 ${v.minha || minha ? "Trocar a foto" : "Foto do presente"}<input type="file" id="arq" accept="image/*"></label>${minha ? `<img class="previa" src="${minha}" alt="A sua foto">` : v.minha ? `<p class="msg">📷 Foto enviada.</p>` : ""}${v.minha || minha ? `<button class="tirar" id="tirar">Tirar a foto da lista</button>` : ""}<p id="erro" role="alert"></p><button class="ir" id="ok">Enviar a minha lista</button>${v.r.length || v.minha ? `<p class="msg">🎁 Lista enviada. Você ainda pode mudar.</p>` : ""}`;
  else if (v.k === "vez") h = meio("🎁", "É a sua vez!", "Fale: “Eu tirei uma pessoa que…”") + segredo(v);
  else if (v.k === "voce") h = meio("🎉", `${esc(v.de)} tirou você!`, v.ult ? "Boas festas!" : "Agora é a sua vez.");
  else if (v.k === "olhe") h = meio("👀", `É a vez de ${esc(v.de)}`, "Quem é o amigo oculto?") + segredo(v);
  else if (v.k === "fim") h = meio("🎆", "Feliz Natal e feliz 2027!", "") + segredo(v);
  else h = meio("🎅", `Olá, ${esc(nome)}!`, "O sorteio já vai começar.");
  app.innerHTML = h + `<p class="quem">${esc(nome)} <button id="mudar">mudar nome</button></p>`;
  $("mudar").onclick = () => { dentro = false; clearTimeout(espera); const c = con; con = null; if (c) c.close(); V = { k: "espera" }; minha = doAmigo = null; rede(""); entrada(); };
  if ($("ver")) $("ver").onclick = () => { ver = !ver; desenhar(); };
  if ($("ok")) $("ok").onclick = () => { const l = campos().map(e => e.value.trim()).filter(Boolean); if (!l.length && !v.minha && !minha) return campos()[0].focus(); mandar(minha && !v.minha ? { t: "lista", l, foto: minha } : { t: "lista", l }); };
  const textos = () => campos().map(e => e.value.trim()).filter(Boolean);
  if ($("arq")) $("arq").onchange = async e => {
    const a = e.target.files[0]; if (!a) return;
    try { minha = await reduzir(a); } catch (x) { if ($("erro")) $("erro").textContent = "Não consegui abrir esta foto. Escolha outra."; return; }
    if (V.k === "lista") { mandar({ t: "lista", l: textos(), foto: minha }); desenhar(); }
  };
  if ($("tirar")) $("tirar").onclick = () => { minha = null; mandar({ t: "lista", l: textos(), foto: null }); desenhar(); };
  campos().forEach((e, i, l) => e.onkeydown = k => { if (k.key === "Enter") l[i + 1] ? l[i + 1].focus() : $("ok").click(); });
  if (foco >= 0 && campos()[foco]) { campos()[foco].focus(); campos()[foco].setSelectionRange(cur, cur); }
}
desenhar();
/* só volta sozinho para a última sala em que o aluno tocou em Entrar */
if (nome && codigo && L.get("sala") === codigo) { entrarNaSala(); conectar(); desenhar(); }
})();
