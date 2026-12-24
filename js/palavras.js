/* O que o telão e o celular da Adedonha têm em comum. */
const PALAVRAS = (() => {
  /* "O Gato!" → "gato": sem acento, sem pontuação e sem o artigo da frente */
  const limpa = t => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/^(os?|as?|uma?|uns|umas) (?=\S)/, "");
  const comeca = (t, letra) => !!letra && limpa(t)[0] === letra.toLowerCase();
  /* uma mão com n dedos levantados (0 a 5) */
  function mao(n, direita) {
    const dedos = [[62, 78], [36, 92], [10, 98], [-16, 86]], pele = "#F6C79B", linha = "#A8693B";
    let s = "";
    dedos.forEach(([x, h], i) => { const alto = i < Math.min(n, 4) ? h : 22; s += `<rect x="${x + 28}" y="${112 - alto}" width="24" height="${alto + 34}" rx="12"/>`; });
    s += n === 5 ? `<rect x="108" y="86" width="24" height="86" rx="12" transform="rotate(38 120 160)"/>` : "";
    s += `<rect x="10" y="108" width="106" height="92" rx="30"/>` + (n === 5 ? "" : `<rect x="44" y="142" width="70" height="25" rx="12"/>`);
    return `<svg viewBox="0 0 180 210"><g transform="${direita ? "" : "translate(180 0) scale(-1 1)"}" fill="${pele}" stroke="${linha}" stroke-width="4">${s}</g></svg>`;
  }
  const maos = n => `<span class="maos">${mao(Math.min(n, 5), false)}${mao(Math.max(n - 5, 0), true)}</span>`;
  return { limpa, comeca, maos };
})();
