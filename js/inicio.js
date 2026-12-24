(() => {
const $ = id => document.getElementById(id);
$("maos").innerHTML = PALAVRAS.maos(8);
$("cheia").onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
addEventListener("keydown", e => { if (!e.metaKey && !e.ctrlKey && !e.altKey && !e.repeat && e.key.toLowerCase() === "f") $("cheia").click(); });
function escala() { const s = Math.min(innerWidth / 1920, innerHeight / 1080); $("palco").style.transform = `scale(${s}) translate(-50%,-50%)`; }
addEventListener("resize", escala); escala();
})();
