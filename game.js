// --- Configuração Inicial ---
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const LARGURA_TELA = canvas.width;
const ALTURA_TELA = canvas.height;

// --- Configurações do Jogo ---
const TAMANHO_NAVE = 15;
const VELOCIDADE_ROTACAO = 0.05; // radianos por frame
const PROPULSAO = 0.1;           // Aceleração
const FRICCAO = 0.99;            // Desaceleração (1 = sem fricção, 0 = parada total)
const VELOCIDADE_BALA = 7;
const DURACAO_BALA = 60;         // frames (1 segundo a 60fps)
const COOLDOWN_TIRO = 15;        // frames entre tiros
const RAIO_ASTEROIDE_GRANDE = 40;
const RAIO_ASTEROIDE_MEDIO = 20;
const RAIO_ASTEROIDE_PEQUENO = 10;
const VEL_ASTEROIDE_MAX = 1.0;
const NUM_ASTEROIDES_INICIAL = 4;
const PONTOS_GRANDE = 20;
const PONTOS_MEDIO = 50;
const PONTOS_PEQUENO = 100;
const DURACAO_INVENCIVEL = 180;  // 3 segundos a 60fps

// --- Variáveis do Jogo ---
let nave;
let balas = [];
let asteroides = [];
let pontuacao = 0;
let vidas = 3;
let gameOver = false;
let contadorTiro = 0;
let contadorInvencivel = 0;
let nivel = 0;

// Objeto para guardar as teclas pressionadas
let teclas = {
    ArrowLeft: false,
    ArrowRight: false,
    ArrowUp: false,
    " ": false //
};

// --- Estrutura da Nave ---
function criarNave() {
    return {
        x: LARGURA_TELA / 2,
        y: ALTURA_TELA / 2,
        angulo: -Math.PI / 2, // Apontar para cima (em radianos)
        vel: { x: 0, y: 0 },
        raio: TAMANHO_NAVE / 2
    };
}

// --- Controles ---
document.addEventListener('keydown', (evento) => {
    if (evento.key in teclas) {
        teclas[evento.key] = true;
    }
    // Reiniciar o jogo
    if (gameOver && evento.key === 'Enter') {
        reiniciarJogo();
    }
});

document.addEventListener('keyup', (evento) => {
    if (evento.key in teclas) {
        teclas[evento.key] = false;
    }
});

// --- Funções de Criação ---

function reiniciarJogo() {
    vidas = 3;
    pontuacao = 0;
    nivel = 0;
    gameOver = false;
    nave = criarNave();
    balas = [];
    asteroides = [];
    iniciarNivel();
}

function iniciarNivel() {
    nivel++;
    // Garante que a nave está no centro e invencível
    nave.x = LARGURA_TELA / 2;
    nave.y = ALTURA_TELA / 2;
    nave.vel = { x: 0, y: 0 };
    contadorInvencivel = DURACAO_INVENCIVEL;

    // Criar asteroides
    asteroides = [];
    for (let i = 0; i < NUM_ASTEROIDES_INICIAL + nivel; i++) {
        let x, y;
        // Evita que asteroides nasçam em cima da nave
        do {
            x = Math.random() * LARGURA_TELA;
            y = Math.random() * ALTURA_TELA;
        } while (distancia(x, y, nave.x, nave.y) < RAIO_ASTEROIDE_GRANDE * 2);
        
        asteroides.push(criarAsteroide(x, y, RAIO_ASTEROIDE_GRANDE));
    }
}

function criarAsteroide(x, y, raio) {
    let velX = (Math.random() - 0.5) * 2 * VEL_ASTEROIDE_MAX;
    let velY = (Math.random() - 0.5) * 2 * VEL_ASTEROIDE_MAX;

    // Criar a forma irregular do asteroide
    let vertices = [];
    let numVertices = Math.floor(Math.random() * 5) + 7; // 7 a 12 vertices
    for (let i = 0; i < numVertices; i++) {
        let ang = (i / numVertices) * Math.PI * 2;
        // Adiciona uma variação ao raio para ficar irregular
        let r = raio + (Math.random() - 0.5) * raio * 0.4;
        vertices.push({
            x: Math.cos(ang) * r,
            y: Math.sin(ang) * r
        });
    }
    return { x, y, velX, velY, raio, vertices };
}

function atirar() {
    let bala = {
        x: nave.x + Math.cos(nave.angulo) * TAMANHO_NAVE, // Posição da ponta da nave
        y: nave.y + Math.sin(nave.angulo) * TAMANHO_NAVE,
        velX: Math.cos(nave.angulo) * VELOCIDADE_BALA + nave.vel.x, // Adiciona inércia da nave
        velY: Math.sin(nave.angulo) * VELOCIDADE_BALA + nave.vel.y,
        duracao: DURACAO_BALA,
        raio: 2
    };
    balas.push(bala);
    contadorTiro = COOLDOWN_TIRO; // Reseta o cooldown
}

// --- Funções de Atualização (Lógica) ---

function atualizar() {
    if (gameOver) return;

    atualizarNave();
    atualizarBalas();
    atualizarAsteroides();
    checarColisoes();

    // --- ADICIONE ESTE BLOCO ---
    // Checa se o espaço está pressionado e se o cooldown acabou
    if (teclas[" "] && contadorTiro === 0) {
        atirar();
    }
    // --- FIM DO BLOCO NOVO ---

    if (contadorInvencivel > 0) {
        contadorInvencivel--;
    }
    if (contadorTiro > 0) {
        contadorTiro--;
    }

    // Checar se o nível acabou (sem asteroides)
    if (asteroides.length === 0) {
        iniciarNivel();
    }
}

function atualizarNave() {
    // 1. Rotação
    if (teclas.ArrowLeft) {
        nave.angulo -= VELOCIDADE_ROTACAO;
    }
    if (teclas.ArrowRight) {
        nave.angulo += VELOCIDADE_ROTACAO;
    }

    // 2. Propulsão (Aceleração)
    if (teclas.ArrowUp) {
        nave.vel.x += Math.cos(nave.angulo) * PROPULSAO;
        nave.vel.y += Math.sin(nave.angulo) * PROPULSAO;
    }

    // 3. Fricção (desaceleração natural)
    nave.vel.x *= FRICCAO;
    nave.vel.y *= FRICCAO;

    // 4. Mover a nave
    nave.x += nave.vel.x;
    nave.y += nave.vel.y;

    // 5. Loop de Tela (Screen Wrap)
    wrap(nave);
}

function atualizarBalas() {
    // Loop reverso para poder remover itens do array sem pular índices
    for (let i = balas.length - 1; i >= 0; i--) {
        let bala = balas[i];
        bala.x += bala.velX;
        bala.y += bala.velY;
        bala.duracao--;

        wrap(bala);

        // Remove a bala se o tempo dela acabar
        if (bala.duracao <= 0) {
            balas.splice(i, 1);
        }
    }
}

function atualizarAsteroides() {
    for (const asteroide of asteroides) {
        asteroide.x += asteroide.velX;
        asteroide.y += asteroide.velY;
        wrap(asteroide);
    }
}

// --- Funções de Colisão ---

function checarColisoes() {
    // 1. Balas vs Asteroides
    for (let i = balas.length - 1; i >= 0; i--) {
        for (let j = asteroides.length - 1; j >= 0; j--) {
            if (colisaoCirculo(balas[i], asteroides[j])) {
                // Remove a bala
                balas.splice(i, 1);
                // Quebra o asteroide
                quebrarAsteroide(asteroides[j], j);
                
                // Sai do loop interno, pois a bala já foi destruída
                break; 
            }
        }
    }

    // 2. Nave vs Asteroides
    if (contadorInvencivel === 0) {
        for (let i = 0; i < asteroides.length; i++) {
            if (colisaoCirculo(nave, asteroides[i])) {
                morrer();
                break;
            }
        }
    }
}

function quebrarAsteroide(asteroide, index) {
    // Adiciona pontuação
    if (asteroide.raio === RAIO_ASTEROIDE_GRANDE) {
        pontuacao += PONTOS_GRANDE;
        // Quebra em 2 médios
        asteroides.push(criarAsteroide(asteroide.x, asteroide.y, RAIO_ASTEROIDE_MEDIO));
        asteroides.push(criarAsteroide(asteroide.x, asteroide.y, RAIO_ASTEROIDE_MEDIO));
    } else if (asteroide.raio === RAIO_ASTEROIDE_MEDIO) {
        pontuacao += PONTOS_MEDIO;
        // Quebra em 2 pequenos
        asteroides.push(criarAsteroide(asteroide.x, asteroide.y, RAIO_ASTEROIDE_PEQUENO));
        asteroides.push(criarAsteroide(asteroide.x, asteroide.y, RAIO_ASTEROIDE_PEQUENO));
    } else {
        // Asteroide pequeno
        pontuacao += PONTOS_PEQUENO;
    }
    
    // Remove o asteroide original
    asteroides.splice(index, 1);
}

function morrer() {
    vidas--;
    if (vidas <= 0) {
        gameOver = true;
    } else {
        // Respawn
        nave = criarNave();
        contadorInvencivel = DURACAO_INVENCIVEL;
    }
}

// --- Funções de Desenho (Renderização) ---

function desenhar() {
    // 1. Limpa a tela
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, LARGURA_TELA, ALTURA_TELA);

    // 2. Desenha os objetos
    if (!gameOver) {
        desenharNave();
    }
    desenharBalas();
    desenharAsteroides();
    
    // 3. Desenha a UI (Pontos e Vidas)
    desenharUI();

    // 4. Desenha tela de Game Over
    if (gameOver) {
        desenharGameOver();
    }
}

function desenharNave() {
    // Pisca a nave se estiver invencível
    if (contadorInvencivel > 0) {
        // A cada 10 frames, alterna a visibilidade
        if (Math.floor(contadorInvencivel / 10) % 2 === 0) {
            return; // Pula o desenho
        }
    }

    ctx.save();
    ctx.translate(nave.x, nave.y);
    ctx.rotate(nave.angulo);
    ctx.strokeStyle = 'white';
    ctx.lineWidth = 2;

    // Desenha o triângulo (a nave)
    ctx.beginPath();
    ctx.moveTo(TAMANHO_NAVE, 0); // Ponta
    ctx.lineTo(-TAMANHO_NAVE / 2, -TAMANHO_NAVE / 2); // Asa esquerda
    ctx.lineTo(-TAMANHO_NAVE / 2, TAMANHO_NAVE / 2); // Asa direita
    ctx.closePath();
    ctx.stroke();

    // Desenha o "fogo" (propulsor) se estiver acelerando
    if (teclas.ArrowUp) {
        ctx.strokeStyle = 'red';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-TAMANHO_NAVE / 2, 0); // Centro traseiro
        ctx.lineTo(-TAMANHO_NAVE, 0); // Cauda do fogo
        ctx.stroke();
    }

    ctx.restore();
}

function desenharBalas() {
    ctx.fillStyle = 'white';
    for (const bala of balas) {
        ctx.beginPath();
        ctx.arc(bala.x, bala.y, bala.raio, 0, Math.PI * 2);
        ctx.fill();
    }
}

function desenharAsteroides() {
    ctx.strokeStyle = 'white';
    ctx.lineWidth = 2;
    for (const asteroide of asteroides) {
        ctx.save();
        ctx.translate(asteroide.x, asteroide.y);
        
        ctx.beginPath();
        ctx.moveTo(asteroide.vertices[0].x, asteroide.vertices[0].y);
        for (let j = 1; j < asteroide.vertices.length; j++) {
            ctx.lineTo(asteroide.vertices[j].x, asteroide.vertices[j].y);
        }
        ctx.closePath();
        ctx.stroke();
        
        ctx.restore();
    }
}

function desenharUI() {
    ctx.fillStyle = 'white';
    ctx.font = '24px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('Pontos: ' + pontuacao, 20, 30);
    
    ctx.textAlign = 'right';
    ctx.fillText('Vidas: ' + vidas, LARGURA_TELA - 20, 30);
}

function desenharGameOver() {
    ctx.fillStyle = 'white';
    ctx.font = '50px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', LARGURA_TELA / 2, ALTURA_TELA / 2 - 20);
    
    ctx.font = '20px Arial';
    ctx.fillText('Pontuação Final: ' + pontuacao, LARGURA_TELA / 2, ALTURA_TELA / 2 + 20);
    ctx.fillText('Pressione ENTER para jogar novamente', LARGURA_TELA / 2, ALTURA_TELA / 2 + 60);
}

// --- Funções Utilitárias ---

// Faz o objeto reaparecer do outro lado da tela
function wrap(obj) {
    if (obj.x < 0) obj.x = LARGURA_TELA;
    if (obj.x > LARGURA_TELA) obj.x = 0;
    if (obj.y < 0) obj.y = ALTURA_TELA;
    if (obj.y > ALTURA_TELA) obj.y = 0;
}

// Calcula a distância entre dois pontos
function distancia(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
}

// Checa colisão entre dois círculos (forma simples)
function colisaoCirculo(obj1, obj2) {
    return distancia(obj1.x, obj1.y, obj2.x, obj2.y) < (obj1.raio + obj2.raio);
}

// --- O Game Loop Principal ---

function loop() {
    // 1. Atualizar a lógica (se o jogo não acabou)
    if (!gameOver) {
        atualizar();
    }
    
    // 2. Desenhar tudo na tela
    desenhar();
    
    // 3. Pedir ao navegador para chamar o loop novamente
    requestAnimationFrame(loop);
}

// --- Iniciar o Jogo ---
reiniciarJogo(); // Configura o estado inicial
requestAnimationFrame(loop); // Começa o loop!
