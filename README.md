# Rapidinho Games

Jogos para a aula de português (nível básico), com o visual do Português Rapidinho. O professor projeta a página e os alunos participam pelo celular.

- **Tela do professor:** https://qualmarcos.github.io/rapidinho-games/
- **Página do aluno:** aberta pelo QR Code (ou `aluno.html` + código da sala)

| Parte | Atividades |
|---|---|
| Natal | Palavras da história, vídeo, QR Code, O que aconteceu?, Quem disse?, Coloque em ordem, Conserte a fala do Cebolinha, Amigo secreto, Placar |
| Ano-Novo | Que cor você vai usar?, Verdadeiro ou falso?, Mural "Em 2027, eu vou…", Placar |
| Brasil | Você sabia?, Em que estado fica?, Pódio final |

**Teclas:** → revela e avança, ← volta, F tela cheia. **Nova turma** apaga pontos e cria outro código.

**Pontos:** 100 por acerto e até 50 pela rapidez. A tela das cores e o mural não valem pontos.

**Amigo secreto:** precisa de 3 celulares ou mais. O site sorteia, cada aluno recebe um nome no celular e escolhe as dicas; a turma adivinha e quem foi revelado é o próximo. "Sortear de novo" refaz o sorteio.

**Tema de Natal:** para desligar depois das festas, troque `true` por `false` em `js/tema.js`.

**Mudar perguntas:** edite `js/conteudo.js`. Na múltipla escolha, a primeira opção é a certa; o site embaralha.

**Funcionamento:** os celulares se conectam ao navegador do professor (WebRTC com PeerJS), sem banco de dados. Nomes e respostas ficam só no navegador do professor. A aba do professor precisa ficar aberta.

O vídeo é da Turma da Mônica (canal oficial) e aparece pelo player do YouTube. Fotos: Wikimedia Commons, com autor e licença na última tela.
