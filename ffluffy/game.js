// ===== FLAPPY BIRD GAME =====

const GRAVITY = 0.45;
const JUMP_STRENGTH = -8;
const PIPE_WIDTH = 60;
const PIPE_GAP = 155;
const PIPE_SPEED = 2.8;
const PIPE_INTERVAL = 1500; // ms

let canvas, ctx;
let bird, pipes, score, gameRunning, gameStarted, animId;
let lastPipeTime = 0;

// Bird sprite colors
const BIRD_COLORS = {
  body: '#FFD700',
  wing: '#FFA500',
  eye: '#1a1a2e',
  beak: '#FF6B00',
};

// Sky gradient colors
const SKY_TOP = '#87CEEB';
const SKY_BOTTOM = '#E0F7FA';

function initGame() {
  canvas = document.getElementById('gameCanvas');
  ctx = canvas.getContext('2d');

  // Keyboard controls
  document.addEventListener('keydown', onKeyDown);
  canvas.addEventListener('click', onCanvasClick);

  resetState();
  showStartOverlay();
  drawIdleFrame();
}

function resetState() {
  bird = {
    x: 90,
    y: canvas.height / 2,
    vy: 0,
    radius: 18,
    angle: 0,
  };
  pipes = [];
  score = 0;
  gameRunning = false;
  gameStarted = false;
  lastPipeTime = 0;
  updateScoreDisplay(0);
}

function stopGame() {
  gameRunning = false;
  gameStarted = false;
  if (animId) cancelAnimationFrame(animId);
  document.removeEventListener('keydown', onKeyDown);
  if (canvas) canvas.removeEventListener('click', onCanvasClick);
}

function showStartOverlay() {
  document.getElementById('start-overlay').style.display = 'flex';
  document.getElementById('gameover-overlay').style.display = 'none';
}

function hideOverlays() {
  document.getElementById('start-overlay').style.display = 'none';
  document.getElementById('gameover-overlay').style.display = 'none';
}

function showGameOver() {
  const best = getUserBest();
  document.getElementById('final-score').textContent = score;
  document.getElementById('final-best').textContent = best;
  document.getElementById('gameover-overlay').style.display = 'flex';
}

function startGame() {
  hideOverlays();
  resetState();
  gameRunning = true;
  gameStarted = true;
  lastPipeTime = performance.now();
  loop(performance.now());
}

function restartGame() {
  if (animId) cancelAnimationFrame(animId);
  startGame();
}

function onKeyDown(e) {
  if (e.code === 'Space' || e.key === ' ' || e.key === 'ArrowUp') {
    e.preventDefault();
    handleJump();
  }
}

function onCanvasClick() {
  handleJump();
}

function handleJump() {
  if (!gameStarted) {
    startGame();
    return;
  }
  if (gameRunning) {
    bird.vy = JUMP_STRENGTH;
  }
}

// ===== GAME LOOP =====
function loop(timestamp) {
  if (!gameRunning) return;

  update(timestamp);
  draw();
  animId = requestAnimationFrame(loop);
}

function update(timestamp) {
  // Physics
  bird.vy += GRAVITY;
  bird.y += bird.vy;
  bird.angle = Math.min(Math.max(bird.vy * 3.5, -30), 90);

  // Spawn pipes
  if (timestamp - lastPipeTime > PIPE_INTERVAL) {
    spawnPipe();
    lastPipeTime = timestamp;
  }

  // Move pipes
  for (let i = pipes.length - 1; i >= 0; i--) {
    pipes[i].x -= PIPE_SPEED;

    // Score point
    if (!pipes[i].passed && pipes[i].x + PIPE_WIDTH < bird.x - bird.radius) {
      pipes[i].passed = true;
      score++;
      updateScoreDisplay(score);
    }

    // Remove off-screen
    if (pipes[i].x + PIPE_WIDTH < 0) {
      pipes.splice(i, 1);
    }
  }

  // Collision
  if (checkCollision()) {
    endGame();
  }
}

function spawnPipe() {
  const minTop = 60;
  const maxTop = canvas.height - PIPE_GAP - 60;
  const topHeight = Math.random() * (maxTop - minTop) + minTop;

  pipes.push({
    x: canvas.width + 10,
    topHeight,
    passed: false,
  });
}

function checkCollision() {
  // Floor and ceiling
  if (bird.y + bird.radius >= canvas.height - 30 || bird.y - bird.radius <= 0) {
    return true;
  }

  // Pipes
  for (const pipe of pipes) {
    const birdLeft = bird.x - bird.radius + 4;
    const birdRight = bird.x + bird.radius - 4;
    const birdTop = bird.y - bird.radius + 4;
    const birdBottom = bird.y + bird.radius - 4;

    const pipeRight = pipe.x + PIPE_WIDTH;
    const pipeLeft = pipe.x;
    const gapTop = pipe.topHeight;
    const gapBottom = pipe.topHeight + PIPE_GAP;

    if (birdRight > pipeLeft && birdLeft < pipeRight) {
      if (birdTop < gapTop || birdBottom > gapBottom) {
        return true;
      }
    }
  }

  return false;
}

function endGame() {
  gameRunning = false;
  saveUserBest(score);
  setTimeout(showGameOver, 400);
}

function updateScoreDisplay(s) {
  document.getElementById('header-score').textContent = `ניקוד: ${s}`;
}

// ===== DRAWING =====
function drawBackground() {
  // Sky
  const skyGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  skyGrad.addColorStop(0, '#5BC8F5');
  skyGrad.addColorStop(1, '#C5EEF7');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Clouds (static decorative)
  drawCloud(60, 70, 0.8);
  drawCloud(220, 50, 1.1);
  drawCloud(340, 90, 0.7);
}

function drawCloud(x, y, scale) {
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.arc(x * scale, y, 18 * scale, 0, Math.PI * 2);
  ctx.arc((x + 22) * scale, y - 8, 22 * scale, 0, Math.PI * 2);
  ctx.arc((x + 44) * scale, y, 18 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGround() {
  // Ground
  ctx.fillStyle = '#8BC34A';
  ctx.fillRect(0, canvas.height - 30, canvas.width, 30);
  ctx.fillStyle = '#5D4037';
  ctx.fillRect(0, canvas.height - 10, canvas.width, 10);
}

function drawPipe(pipe) {
  const pipeColor = '#4CAF50';
  const pipeDark = '#388E3C';
  const capH = 22;
  const capExtra = 8;

  // Top pipe body
  ctx.fillStyle = pipeColor;
  ctx.fillRect(pipe.x, 0, PIPE_WIDTH, pipe.topHeight - capH);

  // Top pipe cap
  ctx.fillStyle = pipeDark;
  ctx.fillRect(pipe.x - capExtra / 2, pipe.topHeight - capH, PIPE_WIDTH + capExtra, capH);

  // Pipe highlight (left strip)
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(pipe.x + 6, 0, 8, pipe.topHeight);

  // Bottom pipe body
  const bottomY = pipe.topHeight + PIPE_GAP;
  ctx.fillStyle = pipeColor;
  ctx.fillRect(pipe.x, bottomY + capH, PIPE_WIDTH, canvas.height - bottomY - capH);

  // Bottom pipe cap
  ctx.fillStyle = pipeDark;
  ctx.fillRect(pipe.x - capExtra / 2, bottomY, PIPE_WIDTH + capExtra, capH);

  // Bottom pipe highlight
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(pipe.x + 6, bottomY + capH, 8, canvas.height - bottomY - capH);
}

function drawBird() {
  ctx.save();
  ctx.translate(bird.x, bird.y);
  ctx.rotate((bird.angle * Math.PI) / 180);

  const r = bird.radius;

  // Body
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = BIRD_COLORS.body;
  ctx.fill();
  ctx.strokeStyle = '#E6A000';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Wing
  ctx.beginPath();
  ctx.ellipse(-4, 6, 10, 6, -0.4, 0, Math.PI * 2);
  ctx.fillStyle = BIRD_COLORS.wing;
  ctx.fill();

  // Eye white
  ctx.beginPath();
  ctx.arc(8, -5, 6, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();

  // Eye pupil
  ctx.beginPath();
  ctx.arc(9, -5, 3.2, 0, Math.PI * 2);
  ctx.fillStyle = BIRD_COLORS.eye;
  ctx.fill();

  // Beak
  ctx.beginPath();
  ctx.moveTo(14, -2);
  ctx.lineTo(22, 1);
  ctx.lineTo(14, 4);
  ctx.closePath();
  ctx.fillStyle = BIRD_COLORS.beak;
  ctx.fill();

  ctx.restore();
}

function drawScore() {
  ctx.save();
  ctx.font = 'bold 38px Arial';
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.textAlign = 'center';
  ctx.fillText(score, canvas.width / 2 + 2, 58);
  ctx.fillStyle = '#fff';
  ctx.fillText(score, canvas.width / 2, 56);
  ctx.restore();
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawBackground();
  for (const pipe of pipes) drawPipe(pipe);
  drawGround();
  drawBird();
  drawScore();
}

function drawIdleFrame() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawBackground();
  drawGround();

  // Draw bird hovering
  const saved = bird;
  bird = { x: 90, y: canvas.height / 2, vy: 0, radius: 18, angle: -10 };
  drawBird();
  bird = saved;
}
