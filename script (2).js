
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// =====================================
// MENU AND PAUSE ELEMENTS
// =====================================

const mainMenu = document.getElementById("mainMenu");
const playButton = document.getElementById("playButton");
const instructionsButton = document.getElementById("instructionsButton");
const instructions = document.getElementById("instructions");
const backButton = document.getElementById("backButton");
const bestScoreDisplay = document.getElementById("bestScore");

const pauseButton = document.getElementById("pauseButton");
const pauseMenu = document.getElementById("pauseMenu");
const resumeButton = document.getElementById("resumeButton");
const restartButton = document.getElementById("restartButton");
const menuButton = document.getElementById("menuButton");

let gameStarted = false;
let isPaused = false;

let bestScore = 0;

try {
  bestScore = Number(localStorage.getItem("starfallBestScore")) || 0;
} catch (error) {
  bestScore = 0;
}

bestScoreDisplay.textContent = bestScore;

// PLAY
playButton.addEventListener("click", () => {
  startAudio();

  instructions.style.display = "none";
  mainMenu.style.display = "none";
  pauseMenu.style.display = "none";
  pauseButton.style.display = "block";

  gameStarted = true;
  isPaused = false;

  resetGame();
});

// INSTRUCTIONS
instructionsButton.addEventListener("click", () => {
  instructions.style.display = "block";
  playButton.style.display = "none";
  instructionsButton.style.display = "none";
});

backButton.addEventListener("click", () => {
  instructions.style.display = "none";
  playButton.style.display = "block";
  instructionsButton.style.display = "block";
});

// PAUSE
function pauseGame() {
  if (!gameStarted || gameOver || isPaused) return;

  isPaused = true;
  firing = false;

  Object.keys(keys).forEach(key => keys[key] = false);

  pauseMenu.style.display = "flex";
  pauseButton.textContent = "▶ RESUME";
}

// RESUME
function resumeGame() {
  if (!gameStarted || !isPaused) return;

  isPaused = false;
  pauseMenu.style.display = "none";
  pauseButton.textContent = "Ⅱ PAUSE";

  // Prevent an immediate collision after resuming.
  invincibleUntil = performance.now() + 300;
}

// PAUSE BUTTON ALSO RESUMES
pauseButton.addEventListener("click", () => {
  if (isPaused) {
    resumeGame();
  } else {
    pauseGame();
  }
});

resumeButton.addEventListener("click", resumeGame);

// RESTART
restartButton.addEventListener("click", () => {
  isPaused = false;
  pauseMenu.style.display = "none";
  pauseButton.textContent = "Ⅱ PAUSE";

  resetGame();
});

// RETURN TO MAIN MENU
menuButton.addEventListener("click", () => {
  isPaused = false;
  gameStarted = false;

  firing = false;
  Object.keys(keys).forEach(key => keys[key] = false);

  pauseMenu.style.display = "none";
  pauseButton.style.display = "none";
  mainMenu.style.display = "flex";

  playButton.style.display = "block";
  instructionsButton.style.display = "block";
  instructions.style.display = "none";
});

// =====================================
// SOUND SYSTEM
// =====================================

let audioContext = null;

function startAudio() {
  try {
    if (!audioContext) {
      audioContext = new (
        window.AudioContext || window.webkitAudioContext
      )();
    }

    if (audioContext.state === "suspended") {
      audioContext.resume();
    }
  } catch (error) {
    console.log("Audio unavailable:", error);
  }
}

function playSound(type) {
  if (!audioContext || audioContext.state !== "running") return;

  const now = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();

  oscillator.connect(gain);
  gain.connect(audioContext.destination);

  if (type === "laser") {
    oscillator.type = "sawtooth";
    oscillator.frequency.setValueAtTime(700, now);
    oscillator.frequency.exponentialRampToValueAtTime(180, now + 0.12);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
  }

  if (type === "explosion") {
    oscillator.type = "square";
    oscillator.frequency.setValueAtTime(150, now);
    oscillator.frequency.exponentialRampToValueAtTime(35, now + 0.3);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
  }

  if (type === "collect") {
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(500, now);
    oscillator.frequency.exponentialRampToValueAtTime(1100, now + 0.18);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
  }

  if (type === "shield") {
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(250, now);
    oscillator.frequency.exponentialRampToValueAtTime(800, now + 0.35);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
  }

  if (type === "gameover") {
    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(500, now);
    oscillator.frequency.exponentialRampToValueAtTime(90, now + 0.7);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
  }

  oscillator.start(now);
  oscillator.stop(now + 0.75);
}

// =====================================
// GAME SETTINGS
// =====================================

const playerSpeed = 5;
const keys = {};

const player = {
  x: 0,
  y: 0,
  width: 44,
  height: 55
};

let lives = 3;
let health = 100;
let score = 0;

let gameOver = false;
let gameOverAt = 0;
let invincibleUntil = 0;

const restartDelay = 3000;

// SHIELD
let shieldActive = false;
let shieldUntil = 0;
const shieldDuration = 3000;
const shieldCooldown = 7000;
let lastShield = -shieldCooldown;

// SHOOTING
let bullets = [];
let lastShot = 0;
const fireRate = 250;
let firing = false;

// ENEMIES
let enemies = [];
let enemyTimer = 0;
const enemySpawnRate = 1300;

// POWER-UPS
let powerUps = [];
let powerUpTimer = 0;
const powerUpSpawnRate = 8000;

// STARS
let stars = [];

// =====================================
// BEST SCORE
// =====================================

function saveBestScore() {
  if (score > bestScore) {
    bestScore = score;

    try {
      localStorage.setItem("starfallBestScore", bestScore);
    } catch (error) {
      console.log("Could not save best score.");
    }

    bestScoreDisplay.textContent = bestScore;
  }
}

// =====================================
// CANVAS
// =====================================

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();

  canvas.width = rect.width;
  canvas.height = rect.height;

  player.x = canvas.width / 2;
  player.y = canvas.height - 100;

  stars = [];

  for (let i = 0; i < 120; i++) {
    stars.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      size: Math.random() * 2 + 0.5,
      speed: Math.random() * 2 + 0.5
    });
  }
}

// =====================================
// KEYBOARD CONTROLS
// =====================================

window.addEventListener("keydown", event => {
  const key = event.key.toLowerCase();

  // Escape toggles pause/resume.
  if (key === "escape") {
    event.preventDefault();

    if (isPaused) {
      resumeGame();
    } else {
      pauseGame();
    }

    return;
  }

  if (!gameStarted || gameOver || isPaused) return;

  startAudio();

  if (key.startsWith("arrow") || key === " ") {
    event.preventDefault();
  }

  keys[key] = true;

  if (key === "shift") {
    activateShield();
  }
});

window.addEventListener("keyup", event => {
  keys[event.key.toLowerCase()] = false;
});

window.addEventListener("blur", () => {
  Object.keys(keys).forEach(key => keys[key] = false);
  firing = false;
});

// =====================================
// MOBILE MOVEMENT
// =====================================

document.querySelectorAll("#controls button[data-key]")
.forEach(button => {
  const key = button.dataset.key;

  button.addEventListener("pointerdown", event => {
    event.preventDefault();

    if (!gameStarted || gameOver || isPaused) return;

    startAudio();

    keys[key] = true;
    button.setPointerCapture(event.pointerId);
  });

  function releaseKey() {
    keys[key] = false;
  }

  button.addEventListener("pointerup", releaseKey);
  button.addEventListener("pointercancel", releaseKey);
  button.addEventListener("lostpointercapture", releaseKey);
});

// =====================================
// FIRE BUTTON
// =====================================

const fireButton = document.getElementById("fireButton");

fireButton.addEventListener("pointerdown", event => {
  event.preventDefault();

  if (!gameStarted || gameOver || isPaused) return;

  startAudio();

  firing = true;
  fireButton.setPointerCapture(event.pointerId);
});

function stopFiring() {
  firing = false;
}

fireButton.addEventListener("pointerup", stopFiring);
fireButton.addEventListener("pointercancel", stopFiring);
fireButton.addEventListener("lostpointercapture", stopFiring);

// =====================================
// SHIELD BUTTON
// =====================================

const shieldButton = document.getElementById("shieldButton");

shieldButton.addEventListener("pointerdown", event => {
  event.preventDefault();

  if (!gameStarted || gameOver || isPaused) return;

  startAudio();
  activateShield();
});

function activateShield() {
  const now = performance.now();

  if (!gameStarted || gameOver || isPaused) return;
  if (now - lastShield < shieldCooldown) return;

  shieldActive = true;
  shieldUntil = now + shieldDuration;
  lastShield = now;

  playSound("shield");
}

// =====================================
// SHOOTING
// =====================================

function shootLaser() {
  const now = performance.now();

  if (now - lastShot < fireRate) return;

  bullets.push({
    x: player.x,
    y: player.y - 30,
    speed: 9
  });

  lastShot = now;
  playSound("laser");
}

function updateBullets() {
  for (let i = bullets.length - 1; i >= 0; i--) {
    bullets[i].y -= bullets[i].speed;

    if (bullets[i].y < -20) {
      bullets.splice(i, 1);
    }
  }
}

function drawBullets() {
  ctx.save();
  ctx.shadowColor = "#00eaff";
  ctx.shadowBlur = 15;
  ctx.fillStyle = "#00eaff";

  for (const bullet of bullets) {
    ctx.fillRect(bullet.x - 3, bullet.y, 6, 22);
  }

  ctx.restore();
}

// =====================================
// ENEMIES
// =====================================

function spawnEnemy() {
  enemies.push({
    x: 30 + Math.random() * (canvas.width - 60),
    y: -40,
    width: 38,
    height: 38,
    speed: 1.5 + Math.random() * 1.5
  });
}

function updateEnemies() {
  const now = performance.now();

  if (now - enemyTimer > enemySpawnRate) {
    spawnEnemy();
    enemyTimer = now;
  }

  for (let i = enemies.length - 1; i >= 0; i--) {
    enemies[i].y += enemies[i].speed;

    if (enemies[i].y > canvas.height + 50) {
      enemies.splice(i, 1);
    }
  }
}

function drawEnemy(enemy) {
  ctx.save();
  ctx.translate(enemy.x, enemy.y);

  ctx.shadowColor = "#ff1744";
  ctx.shadowBlur = 15;

  ctx.fillStyle = "#9b1237";
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(-25, 16);
  ctx.lineTo(-9, 11);
  ctx.lineTo(0, 20);
  ctx.lineTo(9, 11);
  ctx.lineTo(25, 16);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#ff304f";
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(10, 8);
  ctx.lineTo(0, 18);
  ctx.lineTo(-10, 8);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#ffb3c1";
  ctx.beginPath();
  ctx.ellipse(0, -5, 4, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// =====================================
// POWER-UPS
// =====================================

function spawnPowerUp() {
  const types = ["health", "score", "shield"];
  const type = types[Math.floor(Math.random() * types.length)];

  powerUps.push({
    x: 30 + Math.random() * (canvas.width - 60),
    y: -30,
    type: type,
    speed: 1.7
  });
}

function updatePowerUps() {
  const now = performance.now();

  if (now - powerUpTimer > powerUpSpawnRate) {
    spawnPowerUp();
    powerUpTimer = now;
  }

  for (let i = powerUps.length - 1; i >= 0; i--) {
    const item = powerUps[i];

    item.y += item.speed;

    const distance = Math.hypot(
      item.x - player.x,
      item.y - player.y
    );

    if (distance < 38) {
      if (item.type === "health") {
        health = Math.min(100, health + 25);
      }

      if (item.type === "score") {
        score += 50;
        saveBestScore();
      }

      if (item.type === "shield") {
        lastShield = now - shieldCooldown;
      }

      playSound("collect");
      powerUps.splice(i, 1);
      continue;
    }

    if (item.y > canvas.height + 30) {
      powerUps.splice(i, 1);
    }
  }
}

function drawPowerUps() {
  for (const item of powerUps) {
    ctx.save();
    ctx.translate(item.x, item.y);

    let color = "#00eaff";
    let symbol = "H";

    if (item.type === "score") {
      color = "#ffd700";
      symbol = "+";
    }

    if (item.type === "shield") {
      color = "#d946ff";
      symbol = "S";
    }

    ctx.shadowColor = color;
    ctx.shadowBlur = 18;

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = "#081126";
    ctx.font = "bold 17px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(symbol, 0, 1);

    ctx.restore();
  }
}

// =====================================
// COLLISIONS
// =====================================

function checkCollisions() {
  for (let i = enemies.length - 1; i >= 0; i--) {
    for (let j = bullets.length - 1; j >= 0; j--) {
      const enemy = enemies[i];
      const bullet = bullets[j];

      if (
        Math.abs(enemy.x - bullet.x) < 20 &&
        Math.abs(enemy.y - bullet.y) < 22
      ) {
        enemies.splice(i, 1);
        bullets.splice(j, 1);

        score += 10;
        saveBestScore();
        playSound("explosion");

        break;
      }
    }
  }

  const now = performance.now();

  if (now < invincibleUntil) return;

  for (let i = enemies.length - 1; i >= 0; i--) {
    const enemy = enemies[i];

    const distance = Math.hypot(
      enemy.x - player.x,
      enemy.y - player.y
    );

    if (distance < 38) {
      enemies.splice(i, 1);

      if (shieldActive && now < shieldUntil) continue;

      health -= 50;
      invincibleUntil = now + 1200;

      playSound("explosion");

      if (health <= 0) {
        lives--;
        health = 100;
      }

      if (lives <= 0) {
        lives = 0;
        gameOver = true;
        gameOverAt = now;

        saveBestScore();
        playSound("gameover");
      }

      break;
    }
  }
}

// =====================================
// HUD
// =====================================

function drawHUD() {
  ctx.save();

  ctx.fillStyle = "white";
  ctx.font = "bold 17px Arial";
  ctx.textAlign = "left";

  ctx.fillText("SCORE: " + score, 15, 28);
  ctx.fillText("LIVES: " + lives, 15, 53);
  ctx.fillText("HEALTH", 15, 80);

  ctx.fillStyle = "#333";
  ctx.fillRect(85, 65, 110, 13);

  ctx.fillStyle = health > 40 ? "#00e676" : "#ff304f";
  ctx.fillRect(85, 65, 110 * health / 100, 13);

  const shieldReady =
    performance.now() - lastShield >= shieldCooldown;

  ctx.fillStyle = "white";
  ctx.font = "12px Arial";

  ctx.fillText(
    "SHIELD: " +
    (shieldActive ? "ACTIVE" : shieldReady ? "READY" : "RECHARGING"),
    15, 105
  );

  ctx.restore();
}

// =====================================
// SHIELD EFFECT
// =====================================

function drawShield() {
  if (!shieldActive) return;

  ctx.save();
  ctx.strokeStyle = "#b84dff";
  ctx.lineWidth = 3;
  ctx.shadowColor = "#a855f7";
  ctx.shadowBlur = 20;

  ctx.beginPath();
  ctx.arc(player.x, player.y, 42, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

// =====================================
// BACKGROUND
// =====================================

function drawBackground() {
  ctx.fillStyle = "#050816";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (const star of stars) {
    ctx.fillStyle = "white";
    ctx.globalAlpha = Math.random() * 0.5 + 0.5;

    ctx.beginPath();
    ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
    ctx.fill();

    star.y += star.speed;

    if (star.y > canvas.height) {
      star.y = 0;
      star.x = Math.random() * canvas.width;
    }
  }

  ctx.globalAlpha = 1;
}

// =====================================
// FIGHTER JET
// =====================================

function drawPlayer() {
  ctx.save();
  ctx.translate(player.x, player.y);

  ctx.shadowColor = "#00dfff";
  ctx.shadowBlur = 20;

  // ENGINE FLAMES
  ctx.fillStyle = "#00dfff";
  ctx.beginPath();
  ctx.moveTo(-8, 14);
  ctx.lineTo(-5, 34 + Math.random() * 8);
  ctx.lineTo(0, 21);
  ctx.lineTo(5, 34 + Math.random() * 8);
  ctx.lineTo(8, 14);
  ctx.closePath();
  ctx.fill();

  // WINGS
  ctx.fillStyle = "#1766a8";
  ctx.beginPath();
  ctx.moveTo(-9, -8);
  ctx.lineTo(-37, 20);
  ctx.lineTo(-29, 25);
  ctx.lineTo(-7, 15);
  ctx.lineTo(0, 23);
  ctx.lineTo(7, 15);
  ctx.lineTo(29, 25);
  ctx.lineTo(37, 20);
  ctx.lineTo(9, -8);
  ctx.closePath();
  ctx.fill();

  // BODY
  ctx.fillStyle = "#e8f4ff";
  ctx.beginPath();
  ctx.moveTo(0, -36);
  ctx.lineTo(11, -8);
  ctx.lineTo(9, 18);
  ctx.lineTo(0, 25);
  ctx.lineTo(-9, 18);
  ctx.lineTo(-11, -8);
  ctx.closePath();
  ctx.fill();

  // CENTRE STRIPE
  ctx.fillStyle = "#39baff";
  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.lineTo(3, 15);
  ctx.lineTo(0, 20);
  ctx.lineTo(-3, 15);
  ctx.closePath();
  ctx.fill();

  // COCKPIT
  ctx.fillStyle = "#123b70";
  ctx.beginPath();
  ctx.ellipse(0, -13, 5, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#8beaff";
  ctx.fillRect(-2, -20, 2, 7);

  ctx.restore();
}

// =====================================
// PLAYER MOVEMENT
// =====================================

function updatePlayer() {
  if (keys["arrowleft"] || keys["a"]) player.x -= playerSpeed;
  if (keys["arrowright"] || keys["d"]) player.x += playerSpeed;
  if (keys["arrowup"] || keys["w"]) player.y -= playerSpeed;
  if (keys["arrowdown"] || keys["s"]) player.y += playerSpeed;

  player.x = Math.max(40, Math.min(canvas.width - 40, player.x));
  player.y = Math.max(40, Math.min(canvas.height - 40, player.y));
}

// =====================================
// GAME OVER SCREEN
// =====================================

function drawGameOver() {
  ctx.fillStyle = "rgba(0, 0, 0, 0.8)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.textAlign = "center";

  ctx.fillStyle = "#ff304f";
  ctx.font = "bold 38px Arial";
  ctx.fillText("GAME OVER", canvas.width / 2, canvas.height / 2 - 25);

  ctx.fillStyle = "white";
  ctx.font = "20px Arial";
  ctx.fillText(
    "FINAL SCORE: " + score,
    canvas.width / 2,
    canvas.height / 2 + 15
  );

  ctx.font = "15px Arial";
  ctx.fillText(
    "Restarting in 3 seconds...",
    canvas.width / 2,
    canvas.height / 2 + 50
  );

  ctx.textAlign = "left";
}

// =====================================
// RESET GAME
// =====================================

function resetGame() {
  lives = 3;
  health = 100;
  score = 0;

  bullets = [];
  enemies = [];
  powerUps = [];

  player.x = canvas.width / 2;
  player.y = canvas.height - 100;

  shieldActive = false;
  shieldUntil = 0;
  lastShield = -shieldCooldown;

  lastShot = 0;
  enemyTimer = performance.now();
  powerUpTimer = performance.now();

  invincibleUntil = 0;
  firing = false;

  Object.keys(keys).forEach(key => keys[key] = false);

  gameOver = false;
}

// =====================================
// MAIN GAME LOOP
// =====================================

function gameLoop() {
  drawBackground();

  if (!gameStarted) {
    requestAnimationFrame(gameLoop);
    return;
  }

  // FREEZE GAMEPLAY WHILE PAUSED
  if (isPaused) {
    requestAnimationFrame(gameLoop);
    return;
  }

  if (gameOver) {
    drawHUD();
    drawGameOver();

    if (performance.now() - gameOverAt >= restartDelay) {
      resetGame();
    }

    requestAnimationFrame(gameLoop);
    return;
  }

  const now = performance.now();

  if (shieldActive && now > shieldUntil) {
    shieldActive = false;
  }

  updatePlayer();

  if (firing || keys[" "]) {
    shootLaser();
  }

  updateBullets();
  updateEnemies();
  updatePowerUps();
  checkCollisions();

  if (gameOver) {
    drawHUD();
    drawGameOver();

    requestAnimationFrame(gameLoop);
    return;
  }

  drawBullets();
  enemies.forEach(drawEnemy);
  drawPowerUps();

  if (now >= invincibleUntil || Math.floor(now / 100) % 2 === 0) {
    drawPlayer();
  }

  drawShield();
  drawHUD();

  requestAnimationFrame(gameLoop);
}

// =====================================
// START
// =====================================

window.addEventListener("resize", resizeCanvas);

resizeCanvas();
gameLoop();
