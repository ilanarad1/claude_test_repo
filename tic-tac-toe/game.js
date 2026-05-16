// ============================================
// Game State
// ============================================
let board = Array(9).fill(null);
let currentPlayer = 'x';
let gameActive = true;
let gameMode = null; // 'pvp' or 'ai'
let scores = { x: 0, o: 0, draw: 0 };
let aiThinking = false;

const WIN_COMBOS = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // cols
    [0, 4, 8], [2, 4, 6]              // diagonals
];

// Line coordinates for win animation (percentages)
const LINE_COORDS = {
    '0,1,2': { x1: 5, y1: 16.7, x2: 95, y2: 16.7 },
    '3,4,5': { x1: 5, y1: 50, x2: 95, y2: 50 },
    '6,7,8': { x1: 5, y1: 83.3, x2: 95, y2: 83.3 },
    '0,3,6': { x1: 16.7, y1: 5, x2: 16.7, y2: 95 },
    '1,4,7': { x1: 50, y1: 5, x2: 50, y2: 95 },
    '2,5,8': { x1: 83.3, y1: 5, x2: 83.3, y2: 95 },
    '0,4,8': { x1: 5, y1: 5, x2: 95, y2: 95 },
    '2,4,6': { x1: 95, y1: 5, x2: 5, y2: 95 }
};

// ============================================
// DOM Elements
// ============================================
const cells = document.querySelectorAll('.cell');
const turnText = document.getElementById('turn-text');
const turnSymbol = document.getElementById('turn-symbol');
const scoreX = document.getElementById('score-x');
const scoreO = document.getElementById('score-o');
const scoreDraw = document.getElementById('score-draw');
const modeScreen = document.getElementById('mode-screen');
const gameScreen = document.getElementById('game-screen');
const resultModal = document.getElementById('result-modal');
const resultEmoji = document.getElementById('result-emoji');
const resultText = document.getElementById('result-text');
const winLine = document.getElementById('line');

// ============================================
// Mode Selection
// ============================================
function selectMode(mode) {
    gameMode = mode;
    modeScreen.classList.remove('active');
    setTimeout(() => {
        gameScreen.classList.add('active');
    }, 50);
}

function goBack() {
    gameScreen.classList.remove('active');
    scores = { x: 0, o: 0, draw: 0 };
    updateScoreboard();
    resetBoard();
    setTimeout(() => {
        modeScreen.classList.add('active');
    }, 50);
}

// ============================================
// Game Logic
// ============================================
function handleCellClick(index) {
    if (!gameActive || board[index] || aiThinking) return;

    makeMove(index, currentPlayer);

    const winner = checkWinner();
    if (winner) {
        endGame(winner);
        return;
    }
    if (board.every(c => c !== null)) {
        endGame('draw');
        return;
    }

    currentPlayer = currentPlayer === 'x' ? 'o' : 'x';
    updateTurnIndicator();

    // AI move
    if (gameMode === 'ai' && currentPlayer === 'o' && gameActive) {
        aiThinking = true;
        setTimeout(() => {
            const aiMove = getBestMove();
            makeMove(aiMove, 'o');

            const w = checkWinner();
            if (w) {
                endGame(w);
                aiThinking = false;
                return;
            }
            if (board.every(c => c !== null)) {
                endGame('draw');
                aiThinking = false;
                return;
            }

            currentPlayer = 'x';
            updateTurnIndicator();
            aiThinking = false;
        }, 400);
    }
}

function makeMove(index, player) {
    board[index] = player;
    const cell = cells[index];
    cell.classList.add(player, 'taken');
}

function checkWinner() {
    for (const combo of WIN_COMBOS) {
        const [a, b, c] = combo;
        if (board[a] && board[a] === board[b] && board[a] === board[c]) {
            return { winner: board[a], combo };
        }
    }
    return null;
}

function endGame(result) {
    gameActive = false;

    if (result === 'draw') {
        scores.draw++;
        setTimeout(() => showResult('draw'), 400);
    } else {
        const { winner, combo } = result;
        scores[winner]++;

        // Highlight winning cells
        combo.forEach(i => cells[i].classList.add('win-cell'));

        // Draw win line
        const key = combo.join(',');
        const coords = LINE_COORDS[key];
        if (coords) {
            winLine.setAttribute('x1', coords.x1);
            winLine.setAttribute('y1', coords.y1);
            winLine.setAttribute('x2', coords.x2);
            winLine.setAttribute('y2', coords.y2);
            winLine.style.stroke = winner === 'x' ? '#ff6b9d' : '#4deeea';
            winLine.classList.add('visible');
        }

        setTimeout(() => showResult(winner), 700);
    }

    updateScoreboard();
}

function showResult(result) {
    if (result === 'draw') {
        resultEmoji.textContent = '🤝';
        resultText.textContent = '!תיקו';
    } else if (result === 'x') {
        resultEmoji.textContent = '🎉';
        if (gameMode === 'ai') {
            resultText.textContent = '!ניצחת את המחשב';
        } else {
            resultText.textContent = '!X ניצח';
        }
        spawnConfetti();
    } else {
        resultEmoji.textContent = gameMode === 'ai' ? '🤖' : '🎉';
        if (gameMode === 'ai') {
            resultText.textContent = '!המחשב ניצח';
        } else {
            resultText.textContent = '!O ניצח';
        }
        if (gameMode !== 'ai') spawnConfetti();
    }
    resultModal.classList.add('active');
}

// ============================================
// AI (Minimax)
// ============================================
function getBestMove() {
    let bestScore = -Infinity;
    let bestMove = -1;

    for (let i = 0; i < 9; i++) {
        if (board[i] === null) {
            board[i] = 'o';
            const score = minimax(board, 0, false);
            board[i] = null;
            if (score > bestScore) {
                bestScore = score;
                bestMove = i;
            }
        }
    }
    return bestMove;
}

function minimax(b, depth, isMaximizing) {
    const result = checkWinnerForMinimax(b);
    if (result !== null) {
        if (result === 'o') return 10 - depth;
        if (result === 'x') return depth - 10;
        return 0; // draw
    }

    if (isMaximizing) {
        let best = -Infinity;
        for (let i = 0; i < 9; i++) {
            if (b[i] === null) {
                b[i] = 'o';
                best = Math.max(best, minimax(b, depth + 1, false));
                b[i] = null;
            }
        }
        return best;
    } else {
        let best = Infinity;
        for (let i = 0; i < 9; i++) {
            if (b[i] === null) {
                b[i] = 'x';
                best = Math.min(best, minimax(b, depth + 1, true));
                b[i] = null;
            }
        }
        return best;
    }
}

function checkWinnerForMinimax(b) {
    for (const [a, c1, c2] of WIN_COMBOS) {
        if (b[a] && b[a] === b[c1] && b[a] === b[c2]) return b[a];
    }
    if (b.every(c => c !== null)) return 'draw';
    return null;
}

// ============================================
// UI Updates
// ============================================
function updateTurnIndicator() {
    if (currentPlayer === 'x') {
        turnSymbol.textContent = '✕';
        turnSymbol.className = 'turn-symbol x-color';
        turnText.textContent = gameMode === 'ai' ? 'התור שלך' : 'תור של';
    } else {
        turnSymbol.textContent = '○';
        turnSymbol.className = 'turn-symbol o-color';
        turnText.textContent = gameMode === 'ai' ? 'המחשב חושב...' : 'תור של';
    }
}

function updateScoreboard() {
    scoreX.textContent = scores.x;
    scoreO.textContent = scores.o;
    scoreDraw.textContent = scores.draw;
}

function resetBoard() {
    board = Array(9).fill(null);
    currentPlayer = 'x';
    gameActive = true;
    aiThinking = false;

    cells.forEach(cell => {
        cell.className = 'cell';
    });

    winLine.classList.remove('visible');
    winLine.removeAttribute('x1');
    winLine.removeAttribute('y1');
    winLine.removeAttribute('x2');
    winLine.removeAttribute('y2');

    updateTurnIndicator();
}

function restartGame() {
    resultModal.classList.remove('active');
    setTimeout(() => resetBoard(), 200);
}

// ============================================
// Confetti Effect
// ============================================
function spawnConfetti() {
    const colors = ['#ff6b9d', '#c44dff', '#4deeea', '#44a3f7', '#ffd166', '#06d6a0'];
    for (let i = 0; i < 40; i++) {
        const piece = document.createElement('div');
        piece.className = 'confetti-piece';
        piece.style.left = Math.random() * 100 + 'vw';
        piece.style.background = colors[Math.floor(Math.random() * colors.length)];
        piece.style.animationDelay = Math.random() * 0.5 + 's';
        piece.style.animationDuration = (2 + Math.random() * 1.5) + 's';
        piece.style.width = (6 + Math.random() * 8) + 'px';
        piece.style.height = (6 + Math.random() * 8) + 'px';
        document.body.appendChild(piece);
        setTimeout(() => piece.remove(), 3000);
    }
}
