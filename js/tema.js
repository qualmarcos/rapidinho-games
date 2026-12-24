/* Tema de Natal, no telão e no celular. Depois das festas, troque true por false: o visual normal volta. */
window.NATAL = true;
(() => {
  if (!window.NATAL) return;
  document.documentElement.dataset.tema = "natal";
  const cores = ["#E5483A", "#F2C230", "#34B36B", "#4C82E0"];
  /* fio de luzes: "voltas" curvas com 5 lâmpadas cada */
  function luzes(largura, voltas) {
    const w = largura / voltas; let fio = "M0 6", l = "", k = 0;
    for (let v = 0; v < voltas; v++) {
      fio += ` q${w / 2} 44 ${w} 0`;
      for (let i = 0; i < 5; i++) { const t = (i + .5) / 5, x = (v + t) * w, y = 6 + 88 * t * (1 - t); l += `<g style="animation-delay:${-(k * .37) % 2}s"><rect x="${x - 4}" y="${y - 2}" width="8" height="8" rx="2" fill="#0B2A20"/><ellipse cx="${x}" cy="${y + 15}" rx="8" ry="11" fill="${cores[k++ % 4]}"/></g>`; }
    }
    return `<svg viewBox="0 0 ${largura} 58" aria-hidden="true"><path d="${fio}" fill="none" stroke="#0B2A20" stroke-width="4"/>${l}</svg>`;
  }
  const div = (id, html) => { const d = document.createElement("div"); d.id = id; d.setAttribute("aria-hidden", "true"); d.innerHTML = html; return d; };
  const palco = document.getElementById("palco"), cel = document.querySelector("header");
  if (palco) {
    let f = ""; for (let i = 0; i < 34; i++) { const s = 8 + i * 7 % 15, d = 11 + i * 5 % 12; f += `<i style="left:${(i * 61.8) % 100}%;width:${s}px;height:${s}px;animation-duration:${d}s;animation-delay:${-(i * 3.7) % d}s"></i>`; }
    palco.prepend(div("neve", f)); palco.append(div("luzes", luzes(1920, 8)));
    /* neve acumulada na barra de baixo */
    let m = "M0 0 H1920 V16"; for (let x = 1920, i = 0; x > 0; x -= 120, i++) m += ` q-60 ${[34, 12, 26, 18][i % 4]} -120 0`;
    document.getElementById("barra").prepend(div("monte", `<svg viewBox="0 0 1920 36"><path d="${m} Z" fill="#fff"/></svg>`));
  }
  if (cel) cel.append(div("luzes", luzes(480, 3)));
})();
