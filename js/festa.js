/* Enfeites de Natal e Ano-Novo, no telão e no celular. */
(() => {
  const cores = ["#E5483A", "#F2C230", "#34B36B", "#5B93F0"];
  const div = (id, html) => { const d = document.createElement("div"); d.id = id; d.setAttribute("aria-hidden", "true"); d.innerHTML = html; return d; };
  function luzes(largura, voltas) {
    const w = largura / voltas; let fio = "M0 6", l = "", k = 0;
    for (let v = 0; v < voltas; v++) {
      fio += ` q${w / 2} 44 ${w} 0`;
      for (let i = 0; i < 5; i++) { const t = (i + .5) / 5, x = (v + t) * w, y = 6 + 88 * t * (1 - t); l += `<g style="animation-delay:${-(k * .37) % 2}s"><rect x="${x - 4}" y="${y - 2}" width="8" height="8" rx="2" fill="#071E16"/><ellipse cx="${x}" cy="${y + 15}" rx="8" ry="11" fill="${cores[k++ % 4]}"/></g>`; }
    }
    return `<svg viewBox="0 0 ${largura} 58"><path d="${fio}" fill="none" stroke="#071E16" stroke-width="4"/>${l}</svg>`;
  }
  function fogo(x, y, r, cor, atraso) {
    let s = ""; for (let a = 0; a < 16; a++) { const g = a * Math.PI / 8, k = a % 2 ? .72 : 1, c = Math.cos(g), n = Math.sin(g); s += `<path d="M${c * r * .35 * k} ${n * r * .35 * k}L${c * r * k} ${n * r * k}"/><circle cx="${c * r * 1.12 * k}" cy="${n * r * 1.12 * k}" r="5" fill="${cor}" stroke="none"/>`; }
    return `<g transform="translate(${x} ${y})"><g class="fogo" style="animation-delay:${atraso}s" stroke="${cor}" stroke-width="5" stroke-linecap="round">${s}</g></g>`;
  }
  const pinheiro = (x, y, e, c) => `<g transform="translate(${x} ${y}) scale(${e})" fill="${c}"><path d="M0-190 46-112H22L72-46H36L96 26H-96L-36-46H-72L-22-112H-46Z"/><rect x="-13" y="24" width="26" height="34" fill="#5B3A24"/></g>`;
  const palco = document.getElementById("palco"), cel = document.querySelector("header");
  if (palco) {
    let f = ""; for (let i = 0; i < 34; i++) { const s = 7 + i * 7 % 13, d = 11 + i * 5 % 12; f += `<i style="left:${(i * 61.8) % 100}%;width:${s}px;height:${s}px;animation-duration:${d}s;animation-delay:${-(i * 3.7) % d}s"></i>`; }
    palco.prepend(div("ceu", `<svg viewBox="0 0 1920 992" preserveAspectRatio="xMidYMax slice">
      ${fogo(190, 250, 130, "#F2C230", 0)}${fogo(1740, 230, 140, "#F2C230", -1.3)}${fogo(960, 170, 110, "#E5483A", -2.4)}${fogo(560, 180, 90, "#F6F1E5", -3.3)}${fogo(1370, 190, 100, "#34B36B", -.7)}
      <path d="M0 850Q480 740 960 840T1920 800V992H0Z" fill="#1B5A43"/>${[[90, 880, 1, "#0C4632"], [250, 905, .7, "#12583F"], [1690, 880, .8, "#12583F"], [1830, 890, 1.1, "#0C4632"]].map(a => pinheiro(...a)).join("")}
      <path d="M0 925Q400 860 900 925T1920 905V992H0Z" fill="#F6F1E5"/></svg>`), div("neve", f));
    palco.append(div("luzes", luzes(1920, 8)));
  }
  if (cel) cel.append(div("luzes", luzes(480, 3)));
})();
