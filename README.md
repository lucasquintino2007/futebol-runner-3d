# ⚽ Football Runners

> *"Conduza a bola, drible obstáculos e fuja do zagueiro pelo maior tempo possível"*

Jogo 3D do tipo **Endless Runner** (corrida infinita em 3 pistas) com temática de futebol, inspirado na dinâmica arcade de *Subway Surfers* e desenvolvido para rodar **100% direto no navegador** — tanto no **computador** quanto no **celular** — utilizando HTML5, CSS3, JavaScript modular e **Three.js** (`r147`).

**Link para o jogo:** https://lucasquintino2007.github.io/futebol-runner-3d/

---

## 🎓 Contexto Acadêmico & Autoria

- **Projeto desenvolvido para:** Disciplina de **Engenharia de Prompt aplicada à IA** — **Uniube (Universidade de Uberaba)**
- **Autoria:** **Lucas Quintino Veloso Mendes**

---

## 📸 Capturas de Tela

### Menu Inicial
![Menu Inicial do Football Runners](./assets/menu-inicial.jpg)

### Gameplay 3D em Campo
![Gameplay 3D no Camp Nou](./assets/gameplay-camp-nou.jpg)

### Mercado de Transferências (Loja)
![Mercado de Transferências](./assets/mercado-transferencias.jpg)

### Vestiário (Inventário e Equipamento)
![Vestiário do Jogador](./assets/vestiario.jpg)

---

## 🎮 Como Jogar

### 💻 No Computador (Teclado)
| Tecla | Ação |
| :--- | :--- |
| `A` ou `←` | Mover para a pista da esquerda |
| `D` ou `→` | Mover para a pista da direita |
| `W`, `↑` ou `Espaço` | Pular sobre obstáculos baixos (levando a bola junto) |
| `S` ou `↓` | Agachar / dar carrinho (ou acelerar a queda durante o pulo) |
| `P` ou `Esc` | Pausar e retomar a partida |

### 📱 No Celular (Toque / Gestos)
| Gesto | Ação |
| :--- | :--- |
| **Deslizar para a esquerda / direita** | Trocar de pista |
| **Deslizar para cima** | Pular com a bola |
| **Deslizar para baixo** | Agachar / dar carrinho |
| **Botões no topo da tela** | Pausar partida e ativar/silenciar som |

---

## ⚙️ Mecânicas do Jogo

### 1. Condução de Bola & Perseguição
- O atacante corre conduzindo a bola nos pés em tempo real, acompanhando trocas de pista, pulos e carrinhos.
- Um **zagueiro adversário** persegue o jogador logo atrás:
  - **Tropeço leve:** ao raspar na lateral de um obstáculo ou no topo de uma barreira baixa, o marcador cola perigosamente atrás do jogador.
  - **Desarme (Game Over):** uma colisão frontal direta (ou um segundo tropeço antes de se recuperar) faz o zagueiro dar o carrinho, roubar a bola e encerrar a partida.

### 2. Obstáculos de Treinamento
- **Obstáculos baixos (exigem pulo):** cones de treino e mini-barreiras de agilidade.
- **Obstáculos altos (exigem agachar/deslizar):** traves suspensas de treino onde é necessário passar por baixo.
- **Bloqueio total (exigem troca de pista):** barreiras de manequins de falta, gols inteiros e carrinhos de equipamentos móveis que avançam pela pista.

### 3. Coletáveis e Power-ups
- **Moedas douradas:** distribuídas em linhas retas, trilhas baixas, diagonais entre pistas e **arcos de pulo** alinhados à trajetória sobre obstáculos baixos.
- **⚡ Chuteira Turbo:** arrancada invencível em alta velocidade com multiplicação de pontos (`x2`) que derruba obstáculos pelo caminho.
- **🧲 Imã de Moedas:** atrai automaticamente moedas próximas para o jogador.
- **🛡️ Drible Elástico (Escudo):** protege contra 1 colisão sem encerrar a corrida.
- **✖️2 Multiplicador 2x:** faz cada moeda coletada valer **2 moedas** tanto na corrida quanto no saldo total acumulado.

### 4. Mercado de Transferências, Vestiário & Persistência
- **Mercado de Transferências:** loja com **43 jogadores** (como *Neymar Jr*, *Vinicius Jr*, *Lionel Messi*, *Cristiano Ronaldo*, *Lamine Yamal*, *Pelé*, *Maradona*, *Ronaldinho*, *Zlatan Ibrahimovic*, entre outros) e **23 estádios** (como *Maracanã*, *Mineirão*, *Neo Química Arena*, *Camp Nou*, *Santiago Bernabéu*, *Allianz Arena*, *Anfield*, *Signal Iduna Park*, *San Siro*, entre outros).
- **Vestiário:** lista os jogadores e estádios desbloqueados, permitindo equipar qualquer um deles com atualização imediata do uniforme 3D e da ambientação do estádio (gramado, arquibancadas, torcida, refletores, céu e placas).
- **Salvamento local (`localStorage`):** pontuação recorde, saldo de moedas, itens comprados, equipamento ativo e preferência de som são salvos automaticamente no navegador.

### 5. Áudio Procedural
- Efeitos sonoros gerados diretamente via **Web Audio API** (apito do juiz, toques na bola, pulo, deslize na grama, coleta de moedas em sequência, power-ups, tropeço e desarme), sem dependência de arquivos externos de áudio.

---

## 🚀 Como Executar

### Opção 1 — Abrir direto no Computador
1. Baixe ou clone este repositório.
2. Abra o arquivo `index.html` diretamente no navegador (necessário acesso à internet para carregar o Three.js via CDN).

### Opção 2 — Servidor Local (Computador + Celular no mesmo Wi-Fi)
No Windows, execute `start-server.bat` (ou rode no PowerShell):

```powershell
powershell -ExecutionPolicy Bypass -File .\start-server.ps1
```

O terminal exibirá o endereço local para o computador (`http://localhost:8080/`) e o endereço na rede Wi-Fi (`http://<IP-DO-SEU-PC>:8080/`) para abrir diretamente no navegador do celular.

---

## 📁 Estrutura do Projeto

```text
futebol-runner-3d/
├── assets/                   # Capturas de tela do jogo
│   ├── menu-inicial.jpg
│   ├── gameplay-camp-nou.jpg
│   ├── mercado-transferencias.jpg
│   └── vestiario.jpg
├── src/
│   ├── config.js             # Velocidade, física, catálogo de jogadores/estádios e cores
│   ├── audio.js              # Sintetizador de efeitos sonoros (Web Audio API)
│   ├── input.js              # Controles de teclado e gestos touch (swipe)
│   ├── textures.js           # Texturas procedurais (gramado, bola, placas, números)
│   ├── world.js              # Estádio infinito 3D e troca dinâmica de temas
│   ├── player.js             # Atacante 3D, condução da bola e auras dos power-ups
│   ├── chaser.js             # Zagueiro adversário perseguidor
│   ├── obstacles.js          # Obstáculos de treino e padrões transponíveis
│   ├── collectibles.js       # Moedas, arcos de pulo e power-ups
│   ├── game.js               # Loop principal, colisões, HUD, loja e vestiário
│   └── main.js               # Inicialização da interface e motor 3D
├── index.html                # Estrutura HTML5 das telas e HUD
├── styles.css                # Estilos responsivos (Desktop + Mobile)
├── start-server.ps1          # Servidor HTTP local em PowerShell/.NET
├── start-server.bat          # Atalho para iniciar o servidor no Windows
└── README.md                 # Documentação do projeto
```
