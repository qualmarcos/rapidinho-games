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
const novo = () => ({ tela: 0, pos: {}, nomes: {}, resp: {}, cores: {}, corAberta: false, amigo: null, mural: [], semente: 1 + Math.floor(Math.random() * 1e6) });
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
  const am = E.amigo;
  if (am) for (const i in am.palp) if ((+i < am.i || am.ab) && am.palp[i][sid] && am.palp[i][sid].v === recebe(+i)) s += Math.round(100 + Math.max(0, 50 - am.palp[i][sid].ms / 400));
  return s;
}

/* ---------- amigo secreto ----------
   ordem é uma roda: cada pessoa tira a seguinte, então quem é revelado é o próximo a falar. */
const recebe = i => E.amigo.ordem[(i + 1) % E.amigo.ordem.length];
function rotulo(sid) { /* dois alunos com o mesmo nome viram "Ana" e "Ana (2)" */
  const l = E.amigo ? E.amigo.ordem : [], n = E.nomes[sid] || "", iguais = l.filter(x => E.nomes[x] === n).sort(), k = iguais.indexOf(sid);
  return k > 0 ? `${n} (${k + 1})` : n;
}
/* quem ainda pode ser o amigo secreto desta rodada, em ordem alfabética para não dar pista */
const candidatos = () => { const { ordem: o, i } = E.amigo; return [...o.slice(i + 1), ...(i > 0 ? [o[0]] : [])].sort((a, b) => rotulo(a).localeCompare(rotulo(b))); };
const frases = d => !d ? [] : [`Meu amigo secreto é uma pessoa ${d.jeito.join(" e ")}.`, `Essa pessoa gosta de ${d.gosta}.`, ...(d.extra ? [d.extra] : []), `O meu presente é ${d.presente}.`];
function sortear() {
  const l = [...online()];
  for (let k = l.length - 1; k > 0; k--) { const r = crypto.getRandomValues(new Uint32Array(1))[0] % (k + 1); [l[k], l[r]] = [l[r], l[k]]; }
  E.amigo = { fase: "dicas", ordem: l, dicas: {}, palp: {}, t: Date.now(), i: 0, ab: false, t0: 0 };
}
function receberDica(sid, d) {
  const am = E.amigo, A = C.amigo; if (!am || am.fase !== "dicas" || !am.ordem.includes(sid)) return false;
  const j = Array.isArray(d.jeito) ? [...new Set(d.jeito)].filter(x => A.jeito.includes(x)).slice(0, 2) : [];
  if (!j.length || !A.gosta.includes(d.gosta) || !A.presente.includes(d.presente)) return false;
  am.dicas[sid] = { jeito: j, gosta: d.gosta, presente: d.presente, extra: String(d.extra || "").trim().slice(0, 80) }; return true;
}
function receberPalpite(sid, d) {
  const am = E.amigo; if (!am || am.fase !== "rev" || am.ab || d.i !== am.i || sid === am.ordem[am.i]) return false;
  const c = candidatos(); if (c.length < 2 || !Number.isInteger(d.v) || !c[d.v]) return false;
  (am.palp[am.i] = am.palp[am.i] || {})[sid] = { v: c[d.v], ms: Date.now() - am.t0 }; return true;
}
function visaoAmigo(sid) {
  const am = E.amigo; if (!am) return { k: "espera", amigo: true };
  const eu = am.ordem.indexOf(sid);
  if (am.fase === "dicas") return eu < 0 ? { k: "espera" } : { k: "dicas", s: am.t, para: rotulo(recebe(eu)), op: C.amigo, r: am.dicas[sid] || null };
  const de = am.ordem[am.i], b = { i: am.i, s: am.t, de: rotulo(de), fr: frases(am.dicas[de]) }, para = recebe(am.i), r = (am.palp[am.i] || {})[sid];
  if (am.ab) return { k: "amres", ...b, para: rotulo(para), souEu: para === sid, certo: r ? r.v === para : null, total: total(sid) };
  if (de === sid) return { k: "fala", ...b, para: rotulo(para) };
  const c = candidatos(); return { k: "palpite", ...b, o: c.length > 1 ? c.map(rotulo) : [], r: r ? c.indexOf(r.v) : null };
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
  } else if (d.t === "dica" && a.t === "amigo") { if (!receberDica(sid, d)) return; }
  else if (d.t === "palpite" && a.t === "amigo") { if (!receberPalpite(sid, d)) return; }
  else return;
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
  if (a.t === "amigo") return visaoAmigo(sid);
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
  capa: () => `<div class="capa cap4"><div><img class="logo" src="img/logo.svg" alt="Rapidinho"><h1>Rapidinho<br>Games</h1></div><div class="disco"><img class="emb" src="img/emblema.png" alt=""><svg class="gorro" viewBox="0 0 300 220" aria-hidden="true"><path d="M40 168C60 70 130 18 214 34c40 8 58 40 60 84-22-22-40-28-58-22 22 22 34 44 40 72Z" fill="#C8372D"/><path d="M150 40c40 10 60 30 66 56 18-6 36 0 58 22-2-44-20-76-60-84-24-4-46-2-64 6Z" fill="#9E241C"/><circle cx="274" cy="130" r="25" fill="#fff"/><rect x="22" y="152" width="252" height="50" rx="25" fill="#fff"/></svg></div></div>
    <div class="partes p4">${[["gramado", "Uma história de Natal", 1], ["presentes", "Amigo secreto", "amigo"], ["praia", "Ano-Novo no Brasil", 2], ["capivara", "Curiosidades do Brasil", 3]].map(([f, n, p]) => `<button data-ir="${T.findIndex(x => x.parte === p || x.t === p)}">${foto({ f })}<span>${n}</span></button>`).join("")}</div>`,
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
  amigo() {
    const am = E.amigo, topo = c => `<div class="topo"><h2>🎁 Amigo secreto</h2>${c}</div>`;
    if (!am) return topo("") + `<div class="jogo"><div class="etqs antes" id="etqs"></div>${lado("participantes")}</div>`;
    if (am.fase === "dicas") return topo("") + `<div class="jogo"><div class="etqs" id="etqs"></div>${lado("prontos")}</div>`;
    const de = am.ordem[am.i], fr = frases(am.dicas[de]);
    return topo(`<span class="conta">${am.i + 1} de ${am.ordem.length}</span>`) + `<div class="jogo"><div class="am ${am.ab ? "aberta" : ""}"><div class="caixa-p">${am.ab ? (am.dicas[de] ? am.dicas[de].presente.split(" ")[0] : "🎉") : "🎁"}</div>
      <div class="falas"><small>${esc(rotulo(de))} diz:</small>${(fr.length ? fr : ["Meu amigo secreto é uma pessoa…"]).map(f => `<p>${esc(f)}</p>`).join("")}<p class="nome-r ${am.ab ? "" : "v"}">${am.ab ? "É " + esc(rotulo(recebe(am.i))) + "!" : "?"}</p></div></div>${lado("palpites")}</div>`;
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
  if (a.t === "amigo") { const am = E.amigo; return !am ? (online().size >= 3 ? "Sortear" : null) : am.fase === "dicas" ? "Começar" : !am.ab ? "Revelar" : am.i < am.ordem.length - 1 ? "Próxima" : null; }
  if (a.t === "cores" && !E.corAberta) return "Revelar";
  return null;
}
function pintarAcao() { const t = acao(); $("acao").hidden = !t; $("acao").textContent = t || ""; $("refazer").hidden = !(atual().t === "amigo" && E.amigo); }
function desenhar() {
  const a = atual();
  if (a.t === "jogo" && !E.pos[a.j]) pos(a.j);
  tela.className = ["capa", "video", "qr", "placar"].includes(a.t) ? "escura" : "";
  tela.innerHTML = D[a.t](a);
  $("onde").textContent = a.parte ? partes[a.parte] : "";
  pintarAcao();
  $("ant").disabled = E.tela === 0; $("prox").disabled = E.tela === T.length - 1;
  salvar(); pintarSala(); aoVivo(); enviar();
}
/* atualiza só os números, sem redesenhar a tela (não interrompe o vídeo) */
function aoVivo() {
  const a = atual(); let ids = [];
  if (a.t === "jogo") ids = Object.keys(respostas(a.j, pos(a.j).i));
  if (a.t === "cores") { ids = Object.keys(E.cores); tela.querySelectorAll("[data-cor]").forEach(e => { const n = Object.values(E.cores).filter(v => v === +e.dataset.cor).length; e.textContent = n || ""; }); }
  if (a.t === "mural") { ids = [...new Set(E.mural.map(m => m.sid))]; $("mural").innerHTML = E.mural.map(m => `<div class="rec">${esc(m.s)}<small>${esc(E.nomes[m.sid] || "")}</small><button data-tirar="${m.id}" aria-label="Apagar">×</button></div>`).join("") || `<p class="vazio">viajar, aprender, conhecer…</p>`; }
  if (a.t === "amigo") {
    const am = E.amigo; ids = !am ? [...online()] : am.fase === "dicas" ? Object.keys(am.dicas) : Object.keys(am.palp[am.i] || {});
    if ($("etqs")) $("etqs").innerHTML = (am ? am.ordem : ids).map(s => `<span class="etq ${am && am.dicas[s] ? "ok" : ""}">${am && am.dicas[s] ? "🎁 " : ""}${esc(rotulo(s))}</span>`).join("") || `<p class="vazio">3 pessoas ou mais</p>`;
  }
  if ($("qtd")) { $("qtd").textContent = a.t === "mural" ? E.mural.length : ids.length; $("quem").innerHTML = (a.t === "amigo" && $("etqs") ? [] : ids).map(s => `<span>${esc(E.nomes[s] || "")}</span>`).join(""); }
}
function pintarSala() {
  const n = online();
  $("estado").textContent = status === "on" ? `🟢 ${n.size} ${n.size === 1 ? "celular" : "celulares"}` : status === "erro" ? "🔴 Sem internet" : "⏳ Abrindo a sala";
  document.querySelectorAll(".codigo").forEach(e => e.textContent = (codigo || "").toUpperCase());
  document.querySelectorAll(".qr").forEach(q => { const u = base() + "aluno.html?s=" + codigo; if (!codigo || typeof qrcode === "undefined" || q.dataset.u === u) return; const g = qrcode(0, "M"); g.addData(u); g.make(); q.innerHTML = g.createSvgTag({ cellSize: 8, margin: 2, scalable: true }); q.dataset.u = u; });
  if (atual().t === "amigo") { pintarAcao(); aoVivo(); }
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
  else if (a.t === "amigo") {
    const am = E.amigo;
    if (!am) sortear(); else if (am.fase === "dicas") { am.fase = "rev"; am.t0 = Date.now(); } else if (!am.ab) am.ab = true; else { am.i++; am.ab = false; am.t0 = Date.now(); }
  }
  else { const p = pos(a.j); if (!p.ab) p.ab = true; else { p.i++; p.ab = false; p.t0 = Date.now(); } }
  desenhar();
}
const avancar = () => acao() ? agir() : ir(E.tela + 1);
$("ant").onclick = () => ir(E.tela - 1); $("prox").onclick = () => ir(E.tela + 1); $("acao").onclick = agir;
$("cheia").onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
/* botões que apagam algo pedem um segundo clique */
function doisCliques(id, pergunta, fazer) {
  const b = $(id), texto = b.textContent; let t;
  const volta = () => { clearTimeout(t); b.classList.remove("certeza"); b.textContent = texto; };
  b.onclick = () => { if (b.classList.contains("certeza")) { volta(); fazer(); } else { b.classList.add("certeza"); b.textContent = pergunta; t = setTimeout(volta, 4000); } };
}
doisCliques("nova", "Apagar pontos?", () => { const velho = peer; peer = null; cx.clear(); if (velho) velho.destroy(); E = novo(); codigo = null; abrir(); desenhar(); });
doisCliques("refazer", "Apagar o sorteio?", () => { E.amigo = null; desenhar(); });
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
