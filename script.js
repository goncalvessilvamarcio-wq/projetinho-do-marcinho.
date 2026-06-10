const gameArea = document.getElementById('gameArea');
const jogador = document.getElementById('jogador');
const scoreDisplay = document.getElementById('score');
const moedasDisplay = document.getElementById('moedas');
const moedasLojaDisplay = document.getElementById('moedas-loja-qtd');
const vidasDisplay = document.getElementById('vidas');
const faseDisplay = document.getElementById('fase-id');
const nomeFaseDisplay = document.getElementById('nome-fase');
const telaInicial = document.getElementById('tela-inicial');
const gameOverTela = document.getElementById('game-over');
const btnIniciar = document.getElementById('btn-iniciar');
const btnReiniciar = document.getElementById('btn-reiniciar');
const pontosFinais = document.getElementById('pontos-finais');
const motivoDerrota = document.getElementById('motivo-derrota');
const alertaEscudo = document.getElementById('alerta-escudo');
const alertaChuva = document.getElementById('alerta-chuva');
const botoesSkin = document.querySelectorAll('.btn-skin');

let score = 0;
let moedas = 0; 
let vidas = 3;
let faseAtual = 1;
let jogoAtivo = false;
let velocidadeQueda = 3.5;
let temEscudo = false;
let chuvaDoBemAtiva = false;
let frequenciaGeracao = 1100;
let geradorItens;
let skinEquipada = "🌾";
let skinsCompradas = ["🌾"]; 

// Lógica de Compra e Seleção na Lojinha
botoesSkin.forEach(botao => {
  botao.addEventListener('click', () => {
    const emoji = botao.dataset.emoji;
    const preco = parseInt(botao.dataset.preco);

    if (skinsCompradas.includes(emoji)) {
      equiparSkin(emoji, botao);
    } else {
      if (moedas >= preco) {
        moedas -= preco;
        skinsCompradas.push(emoji);
        botao.classList.remove('bloqueado');
        botao.querySelector('small').textContent = "Equipar";
        atualizarInterfaceMoedas();
        equiparSkin(emoji, botao);
      } else {
        alert(`Moedas insuficientes! Você precisa de 🪙${preco}.`);
      }
    }
  });
});

function equiparSkin(emoji, botaoAlvo) {
  skinEquipada = emoji;
  jogador.textContent = emoji;
  botoesSkin.forEach(b => b.classList.remove('selecionado'));
  botaoAlvo.classList.add('selecionado');
}

function atualizarInterfaceMoedas() {
  moedasDisplay.textContent = moedas;
  moedasLojaDisplay.textContent = moedas;
}

// Eventos de Movimentação (Mouse e Mobile)
gameArea.addEventListener('mousemove', (e) => {
  if (!jogoAtivo) return;
  let xPos = e.clientX;
  if (xPos > 40 && xPos < window.innerWidth - 40) jogador.style.left = `${xPos}px`;
});

gameArea.addEventListener('touchmove', (e) => {
  if (!jogoAtivo) return;
  let xPos = e.touches.clientX;
  if (xPos > 40 && xPos < window.innerWidth - 40) jogador.style.left = `${xPos}px`;
});

// Mecânica de queda e colisão imediata
function criarItem() {
  if (!jogoAtivo) return;

  const item = document.createElement('div');
  item.className = 'item-queda';
  
  const chance = Math.random();
  let tipo = '';

  if (chuvaDoBemAtiva) {
    if (chance < 0.70) { tipo = 'pulgao'; item.textContent = '🐛'; }
    else { tipo = 'surpresa'; item.textContent = '❓'; }
  } else {
    if (chance < 0.55) { tipo = 'pulgao'; item.textContent = '🐛'; }
    else if (chance < 0.75) { tipo = 'veneno'; item.textContent = '💨'; }
    else if (chance < 0.88) { tipo = 'oleo'; item.textContent = '🛢️'; }
    else { tipo = 'surpresa'; item.textContent = '❓'; }
  }

  item.dataset.tipo = tipo;
  item.style.left = `${Math.random() * (window.innerWidth - 50)}px`;
  gameArea.appendChild(item);

  let quedaInterval = setInterval(() => {
    if (!jogoAtivo) {
      clearInterval(quedaInterval);
      item.remove();
      return;
    }

    let topPos = parseFloat(item.style.top || -60);
    topPos += velocidadeQueda;
    item.style.top = `${topPos}px`;

    // Ao colidir, remove o elemento do mapa na hora e aplica o efeito
    if (detectarColisao(jogador, item)) {
      clearInterval(quedaInterval);
      item.remove(); 
      processarColeta(tipo);
    }

    if (topPos > gameArea.clientHeight) {
      clearInterval(quedaInterval);
      item.remove();
    }
  }, 10);
}

// Controle de Scores e Economia do Jogo
function processarColeta(tipo) {
  if (tipo === 'pulgao') {
    score += 10;
    moedas += 1;
  } else if (tipo === 'oleo') {
    score = Math.max(0, score - 15);
    moedas = Math.max(0, moedas - 1);
  } else if (tipo === 'veneno') {
    if (!temEscudo) vidas--;
    moedas = Math.max(0, moedas - 1);
  } else if (tipo === 'surpresa') {
    moedas += 1; 
    abrirCaixaSurpresa();
  }

  atualizarInterface();
  checarMudancaDeFase();

  if (vidas <= 0) {
    fimDeJogo("A plantação sofreu muitos danos ecológicos.");
  }
}

// Sorteio de Poderes Secretos da Caixa ❓
function abrirCaixaSurpresa() {
  const sorteio = Math.random();
  
  if (sorteio < 0.40) {
    ativarResistencia12(); 
  } else if (sorteio < 0.75) {
    ativarChuvaDoBem(); 
  } else {
    if (vidas < 3) {
      vidas++;
      atualizarInterface();
    } else {
      score += 25; 
    }
  }
}

function ativarResistencia12() {
  temEscudo = true;
  jogador.classList.add('escudo-ativo');
  alertaEscudo.classList.remove('escondido');
  setTimeout(() => {
    temEscudo = false;
    jogador.classList.remove('escudo-ativo');
    alertaEscudo.classList.add('escondido');
  }, 12000); 
}

function ativarChuvaDoBem() {
  chuvaDoBemAtiva = true;
  alertaChuva.classList.remove('escondido');
  setTimeout(() => {
    chuvaDoBemAtiva = false;
    alertaChuva.classList.add('escondido');
  }, 10000); 
}

// Sistema de Fases Progressivas
function checarMudancaDeFase() {
  let novaFase = 1;
  if (score >= 100 && score < 250) novaFase = 2;
  else if (score >= 250) novaFase = 3;

  if (novaFase !== faseAtual) {
    faseAtual = novaFase;
    gameArea.className = `game-container fase${faseAtual}`;
    if (faseAtual === 2) {
      nomeFaseDisplay.textContent = "Agroindústria Sustentável";
      velocidadeQueda = 5.5;
      ajustarRitmoJogo(850);
    } else if (faseAtual === 3) {
      nomeFaseDisplay.textContent = "Fazenda do Futuro 2026";
      velocidadeQueda = 7.5;
      ajustarRitmoJogo(650);
    }
  }
}

function ajustarRitmoJogo(novoTempo) {
  clearInterval(geradorItens);
  frequenciaGeracao = novoTempo;
  geradorItens = setInterval(criarItem, frequenciaGeracao);
}

function atualizarInterface() {
  scoreDisplay.textContent = score;
  moedasDisplay.textContent = moedas;
  moedasLojaDisplay.textContent = moedas;
  faseDisplay.textContent = faseAtual;
  vidasDisplay.textContent = '❤️'.repeat(vidas) || '💀';
}

function detectarColisao(obj1, obj2) {
  const r1 = obj1.getBoundingClientRect();
  const r2 = obj2.getBoundingClientRect();
  return !(r1.right < r2.left || r1.left > r2.right || r1.bottom < r2.top || r1.top > r2.bottom);
}

function fimDeJogo(mensagem) {
  jogoAtivo = false;
  clearInterval(geradorItens);
  motivoDerrota.textContent = mensagem;
  pontosFinais.textContent = score;
  gameOverTela.classList.remove('escondido');
}

// Disparador Inicial do Loop de Jogo
function iniciarJogo() {
  score = 0;
  vidas = 3;
  faseAtual = 1;
  velocidadeQueda = 3.5;
  jogoAtivo = true;
  temEscudo = false;
  chuvaDoBemAtiva = false;
  nomeFaseDisplay.textContent = "Horta Comunitária";
  gameArea.className = "game-container fase1";
  alertaEscudo.classList.add('escondido');
  alertaChuva.classList.add('escondido');
  telaInicial.classList.add('escondido');
  gameOverTela.classList.add('escondido');
  
  atualizarInterface();
  clearInterval(geradorItens);
  geradorItens = setInterval(criarItem, 1100);
}

btnIniciar.addEventListener('click', iniciarJogo);
btnReiniciar.addEventListener('click', () => {
  gameOverTela.classList.add('escondido');
  telaInicial.classList.remove('escondido');
  atualizarInterfaceMoedas();
});