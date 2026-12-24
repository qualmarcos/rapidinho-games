/* Todo o conteúdo dos jogos fica aqui. Para mudar uma pergunta, edite só este arquivo.
   Nas perguntas de múltipla escolha, a PRIMEIRA opção é sempre a certa (o site embaralha). */
window.CONTEUDO = {
  video: { id: "rmE0VzGGo7s", titulo: "A Árvore de Natal", canal: "Turma da Mônica (canal oficial)" },
  palavras: [
    ["🌲", "o pinheiro", "el pino"], ["🎄", "a árvore de Natal", "el árbol de Navidad"], ["🌳", "a floresta", "el bosque"],
    ["✨", "enfeitar", "adornar, decorar"], ["🪚", "cortar", "cortar"], ["❓", "sumir", "desaparecer"]],
  jogos: {
    historia: { nome: "O que aconteceu?", icone: "🎬", tipo: "mc", itens: [
      { p: "O que sumiu da cidade?", o: ["Os pinheiros", "Os presentes", "Os cachorros"], e: "Todos os pinheiros da cidade sumiram." },
      { p: "Quem dá a notícia na televisão?", o: ["Uma repórter", "O Papai Noel", "A Magali"], e: "É a repórter Kátia Tudo." },
      { p: "O que o vendedor vende na TV?", o: ["Árvores de Natal", "Panetones", "Brinquedos"], e: "Ele vende árvores de Natal de verdade." },
      { p: "Por que a família da Mônica fica sem árvore?", o: ["Porque o estoque acabou", "Porque a casa é pequena", "Porque a Mônica não gosta"], e: "“Não ligue mais. O estoque acabou.”" },
      { p: "Qual é a ideia da Mônica?", o: ["Fazer uma árvore", "Comprar uma árvore", "Viajar no Natal"], e: "“Vamos fazer a nossa árvore!”" },
      { p: "Para onde a turma vai?", o: ["Para a floresta", "Para a praia", "Para a escola"], e: "Na floresta ainda tem um pinheiro." },
      { p: "Quem cortou os pinheiros?", o: ["O vendedor e o ajudante", "O Cebolinha e o Cascão", "O pai da Mônica"], e: "O vendedor da TV e o ajudante, Ariovaldo." },
      { p: "Como termina a história?", o: ["Os ladrões são presos", "O pinheiro é cortado", "A turma compra uma árvore"], e: "A turma salva o último pinheiro!" }] },
    quem: { nome: "Quem disse?", icone: "💬", tipo: "mc", itens: [
      { p: "“Vamos fazer a nossa árvore!”", o: ["Mônica", "Cascão", "O vendedor"], e: "A Mônica quer usar a criatividade." },
      { p: "“Ai… Eu estou com medo!”", o: ["Cascão", "Mônica", "A repórter"], e: "O Cascão tem medo da floresta. Estar com medo = tener miedo." },
      { p: "“Acho que dessa vez ficaremos sem árvore.”", o: ["O pai da Mônica", "Magali", "Ariovaldo"], e: "É o Seu Sousa, o pai da Mônica." },
      { p: "“Esse pinheiro vai render uma grana violenta!”", o: ["O vendedor", "Cebolinha", "A mãe da Mônica"], e: "“Grana” é uma gíria: significa dinheiro." },
      { p: "“Ninguém vai cortar este pinheiro!”", o: ["Mônica", "O vendedor", "Magali"], e: "A Mônica protege o pinheiro." },
      { p: "“Feliz Natal, chefinho!”", o: ["Ariovaldo", "Cascão", "A repórter"], e: "Ariovaldo é o ajudante do vendedor." }] },
    ordem: { nome: "Coloque em ordem", icone: "🔢", tipo: "ordem", itens: [
      { p: "Qual é a ordem da história?", o: ["Os pinheiros somem da cidade.", "A turma faz uma árvore diferente.", "A turma vai para a floresta.", "O vendedor quer cortar o último pinheiro.", "Os ladrões são presos."], e: "Agora conte a história: primeiro…, depois…, no final…" }] },
    cebolinha: { nome: "Conserte a fala do Cebolinha", icone: "🗣️", tipo: "texto", itens: [
      { p: "“Mas ela está meio [estlanha]…”", o: ["estranha"], e: "estranha = rara" },
      { p: "“Enfeitar o [pinheilo] aqui?”", o: ["pinheiro"], e: "O pinheiro, os pinheiros." },
      { p: "“Aqui na [flolesta]?”", o: ["floresta"], e: "A floresta tem muitas árvores." },
      { p: "“Está dando um [tlabalhão]!”", o: ["trabalhão"], e: "trabalhão = muito trabalho" },
      { p: "“[Lápido]!”", o: ["rápido"], e: "Rápido! Rapidinho! 😄" }] },
    simpatias: { nome: "Verdadeiro ou falso?", icone: "🎆", tipo: "vf", itens: [
      { p: "A festa de Ano-Novo também se chama Réveillon.", v: true, f: "fogos", e: "A palavra vem do francês." },
      { p: "No Brasil, o Ano-Novo é no inverno.", v: false, f: "praia", e: "É no verão! Muita gente passa a festa na praia." },
      { p: "Muitas pessoas pulam sete ondas no mar.", v: true, t: "🌊", e: "São sete ondas e sete pedidos." },
      { p: "A cor tradicional da festa é o preto.", v: false, t: "👕", e: "É o branco, a cor da paz." },
      { p: "Comer lentilha traz sorte e dinheiro.", v: true, f: "lentilha", e: "É uma tradição de origem italiana." },
      { p: "Comer frango na virada traz sorte.", v: false, t: "🐔", e: "A tradição diz que não: a galinha cisca para trás!" },
      { p: "Algumas pessoas guardam sementes de romã na carteira.", v: true, f: "roma", e: "É para ter dinheiro o ano todo. Romã = granada." }] },
    curiosidades: { nome: "Você sabia?", icone: "🇧🇷", tipo: "mc", itens: [
      { p: "Além da festa, o que é “Natal” no Brasil?", t: "🏖️", o: ["Uma cidade", "Um rio", "Uma comida"], e: "Natal é a capital do Rio Grande do Norte e tem praias lindas." },
      { p: "Em que estação é o Natal no Brasil?", f: "panetone", o: ["No verão", "No inverno", "No outono"], e: "Faz calor, mas o panetone está na mesa!" },
      { p: "A capivara é o maior… do mundo.", f: "capivara", o: ["roedor", "peixe", "gato"], e: "É da família dos ratos e pode pesar mais de 50 quilos." },
      { p: "Onde nasce a jabuticaba?", f: "jabuticaba", o: ["No tronco da árvore", "Embaixo da terra", "Dentro da água"], e: "A fruta é preta por fora, branca por dentro e muito doce." },
      { p: "O brigadeiro leva chocolate, manteiga e…", f: "brigadeiro", o: ["leite condensado", "queijo", "arroz"], e: "Não existe aniversário brasileiro sem brigadeiro." },
      { p: "O Brasil é o maior produtor mundial de…", f: "cafe", o: ["café", "chá", "azeite"], e: "“Café da manhã” é o nome do desayuno." },
      { p: "Qual é a capital do Brasil?", f: "brasilia", o: ["Brasília", "Rio de Janeiro", "São Paulo"], e: "Brasília é a capital desde 1960." },
      { p: "Em que cidade fica o Maracanã?", f: "maracana", o: ["Rio de Janeiro", "Salvador", "Manaus"], e: "É um dos estádios mais famosos do mundo." }] },
    estados: { nome: "Em que estado fica?", icone: "📍", tipo: "mc", itens: [
      { p: "Onde fica o Cristo Redentor?", f: "rio", o: ["Rio de Janeiro", "Minas Gerais", "Ceará"], e: "Fica no morro do Corcovado." },
      { p: "Onde fica o Pelourinho?", f: "bahia", o: ["Bahia", "Paraná", "Goiás"], e: "É o centro histórico de Salvador." },
      { p: "Onde ficam os Lençóis Maranhenses?", f: "maranhao", o: ["Maranhão", "São Paulo", "Santa Catarina"], e: "São dunas com lagoas de água da chuva." },
      { p: "Onde ficam as Cataratas do Iguaçu?", f: "parana", o: ["Paraná", "Bahia", "Pará"], e: "Ficam na fronteira com a Argentina." },
      { p: "Onde fica o Teatro Amazonas?", f: "amazonas", o: ["Amazonas", "Rio Grande do Sul", "Pernambuco"], e: "Fica em Manaus, no meio da Amazônia." },
      { p: "Onde fica a Avenida Paulista?", f: "saopaulo", o: ["São Paulo", "Rio de Janeiro", "Alagoas"], e: "O prédio vermelho é o MASP, um museu de arte." },
      { p: "Onde fica Fernando de Noronha?", f: "pernambuco", o: ["Pernambuco", "Espírito Santo", "Amazonas"], e: "É um arquipélago no Oceano Atlântico." }] }
  },
  cores: [["Branco", "#FFFFFF", "paz"], ["Amarelo", "#F2C230", "dinheiro"], ["Vermelho", "#C0392B", "paixão"], ["Rosa", "#EE8FB4", "amor"], ["Verde", "#1B9A55", "saúde"], ["Azul", "#1F4E9C", "tranquilidade"]],
  /* amigo secreto: os adjetivos concordam com "uma pessoa", por isso são femininos */
  amigo: {
    jeito: ["alegre", "divertida", "inteligente", "gentil", "tranquila", "criativa", "simpática", "curiosa"],
    gosta: ["música", "café", "viajar", "esportes", "cozinhar", "filmes", "animais", "dançar", "ler", "praia"],
    presente: ["📚 um livro", "🍞 um panetone", "✈️ uma viagem", "🎧 um fone", "🌻 uma flor", "🍫 um chocolate", "👕 uma camiseta", "☕ uma xícara"] },
  desejos: ["viajar", "aprender", "estudar", "conhecer", "trabalhar", "comer", "dançar", "descansar"]
};
/* A sequência das telas. */
window.TELAS = [
  { t: "capa" }, { t: "palavras", parte: 1 }, { t: "video", parte: 1 }, { t: "qr", parte: 1 },
  { t: "jogo", j: "historia", parte: 1 }, { t: "jogo", j: "quem", parte: 1 }, { t: "jogo", j: "ordem", parte: 1 }, { t: "jogo", j: "cebolinha", parte: 1 }, { t: "amigo", parte: 1 }, { t: "placar", parte: 1 },
  { t: "cores", parte: 2 }, { t: "jogo", j: "simpatias", parte: 2 }, { t: "mural", parte: 2 }, { t: "placar", parte: 2 },
  { t: "jogo", j: "curiosidades", parte: 3 }, { t: "jogo", j: "estados", parte: 3 }, { t: "placar", parte: 3, final: true }, { t: "creditos" }];
