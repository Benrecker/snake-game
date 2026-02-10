const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreElement = document.getElementById("score");
const highScoreElement = document.getElementById("high-score");
const modeElement = document.getElementById("mode");

const tileSize = 20;
const tilesPerAxis = canvas.width / tileSize;

const modes = {
  classic: {
    label: "Classic",
    speed: 120,
    wrap: false,
    noDeath: false,
    accelerate: false,
  },
  wrap: {
    label: "Wrap World",
    speed: 120,
    wrap: true,
    noDeath: false,
    accelerate: false,
  },
  speed: {
    label: "Speed Run",
    speed: 135,
    wrap: false,
    noDeath: false,
    accelerate: true,
  },
  zen: {
    label: "Zen",
    speed: 125,
    wrap: true,
    noDeath: true,
    accelerate: false,
  },
};

let snake;
let direction;
let pendingDirection;
let food;
let score;
let highScore = Number(localStorage.getItem("snake-high-score") || 0);
let gameOver;
let currentModeKey = "classic";
let tickMs = modes[currentModeKey].speed;
let lastTickTime = 0;

highScoreElement.textContent = String(highScore);

function resetGame() {
  snake = [
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 },
  ];
  direction = { x: 1, y: 0 };
  pendingDirection = { ...direction };
  score = 0;
  gameOver = false;
  tickMs = modes[currentModeKey].speed;
  scoreElement.textContent = "0";
  placeFood();
}

function placeFood() {
  do {
    food = {
      x: Math.floor(Math.random() * tilesPerAxis),
      y: Math.floor(Math.random() * tilesPerAxis),
    };
  } while (snake.some((segment) => segment.x === food.x && segment.y === food.y));
}

function wrapPosition(position) {
  let { x, y } = position;
  if (x < 0) x = tilesPerAxis - 1;
  if (x >= tilesPerAxis) x = 0;
  if (y < 0) y = tilesPerAxis - 1;
  if (y >= tilesPerAxis) y = 0;
  return { x, y };
}

function update() {
  if (gameOver) return;

  const mode = modes[currentModeKey];
  direction = pendingDirection;

  const head = snake[0];
  let next = { x: head.x + direction.x, y: head.y + direction.y };

  if (mode.wrap || mode.noDeath) {
    next = wrapPosition(next);
  }

  const hitWall =
    next.x < 0 || next.x >= tilesPerAxis || next.y < 0 || next.y >= tilesPerAxis;
  const hitBody = snake.some((segment) => segment.x === next.x && segment.y === next.y);

  if ((hitWall && !mode.wrap && !mode.noDeath) || (hitBody && !mode.noDeath)) {
    gameOver = true;
    return;
  }

  if (hitBody && mode.noDeath) {
    snake.pop();
  }

  snake.unshift(next);

  if (next.x === food.x && next.y === food.y) {
    score += 1;
    scoreElement.textContent = String(score);

    if (mode.accelerate) {
      tickMs = Math.max(60, tickMs - 3);
    }

    if (score > highScore) {
      highScore = score;
      localStorage.setItem("snake-high-score", String(highScore));
      highScoreElement.textContent = String(highScore);
    }

    placeFood();
  } else {
    snake.pop();
  }
}

function drawFood() {
  const x = food.x * tileSize;
  const y = food.y * tileSize;

  ctx.fillStyle = "#ff5f78";
  circle(x + tileSize * 0.5, y + tileSize * 0.56, tileSize * 0.3);
  ctx.fill();

  ctx.fillStyle = "#6ef0a3";
  circle(x + tileSize * 0.63, y + tileSize * 0.35, tileSize * 0.09);
  ctx.fill();
}

function drawSnake() {
  snake.forEach((segment, index) => {
    const x = segment.x * tileSize;
    const y = segment.y * tileSize;
    const isHead = index === 0;

    ctx.fillStyle = isHead ? "#7cf7b5" : index % 2 === 0 ? "#48dc8d" : "#3ec47f";
    roundRect(x + 1.5, y + 1.5, tileSize - 3, tileSize - 3, isHead ? 8 : 6);
    ctx.fill();

    if (!isHead) {
      ctx.fillStyle = "rgba(16, 56, 38, 0.3)";
      roundRect(x + 6, y + 6, tileSize - 12, tileSize - 12, 4);
      ctx.fill();
      return;
    }

    const eyeOffset = 4.5;
    const leftEye = orientedPoint(x, y, direction, { fx: 0.68, fy: 0.34 });
    const rightEye = orientedPoint(x, y, direction, { fx: 0.68, fy: 0.66 });

    ctx.fillStyle = "#f6fffb";
    circle(leftEye.x, leftEye.y, eyeOffset * 0.48);
    circle(rightEye.x, rightEye.y, eyeOffset * 0.48);
    ctx.fill();

    ctx.fillStyle = "#102017";
    circle(leftEye.x, leftEye.y, eyeOffset * 0.25);
    circle(rightEye.x, rightEye.y, eyeOffset * 0.25);
    ctx.fill();

    const tongueStart = orientedPoint(x, y, direction, { fx: 0.94, fy: 0.5 });
    const tongueEndA = orientedPoint(x, y, direction, { fx: 1.1, fy: 0.42 });
    const tongueEndB = orientedPoint(x, y, direction, { fx: 1.1, fy: 0.58 });

    ctx.strokeStyle = "#ff7f98";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(tongueStart.x, tongueStart.y);
    ctx.lineTo((tongueEndA.x + tongueEndB.x) / 2, (tongueEndA.y + tongueEndB.y) / 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo((tongueEndA.x + tongueEndB.x) / 2, (tongueEndA.y + tongueEndB.y) / 2);
    ctx.lineTo(tongueEndA.x, tongueEndA.y);
    ctx.moveTo((tongueEndA.x + tongueEndB.x) / 2, (tongueEndA.y + tongueEndB.y) / 2);
    ctx.lineTo(tongueEndB.x, tongueEndB.y);
    ctx.stroke();
  });
}

function orientedPoint(tileX, tileY, facing, point) {
  const px = tileX + point.fx * tileSize;
  const py = tileY + point.fy * tileSize;
  const cx = tileX + tileSize * 0.5;
  const cy = tileY + tileSize * 0.5;

  if (facing.x === 1) return { x: px, y: py };
  if (facing.x === -1) return { x: cx - (px - cx), y: py };
  if (facing.y === -1) return { x: cx + (py - cy), y: cy - (px - cx) };
  return { x: cx - (py - cy), y: cy + (px - cx) };
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawFood();
  drawSnake();

  if (gameOver) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.58)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.font = "bold 30px Inter, sans-serif";
    ctx.fillText("Game Over", canvas.width / 2, canvas.height / 2 - 12);
    ctx.font = "16px Inter, sans-serif";
    ctx.fillText("Press Space to restart", canvas.width / 2, canvas.height / 2 + 18);
  }
}

function loop(timestamp) {
  if (timestamp - lastTickTime >= tickMs) {
    update();
    lastTickTime = timestamp;
  }
  draw();
  requestAnimationFrame(loop);
}

function circle(x, y, radius) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
}

function roundRect(x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function isOppositeDirection(nextDirection) {
  return nextDirection.x === -direction.x && nextDirection.y === -direction.y;
}

modeElement.addEventListener("change", () => {
  currentModeKey = modeElement.value;
  resetGame();
});

document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  const controls = {
    arrowup: { x: 0, y: -1 },
    w: { x: 0, y: -1 },
    arrowdown: { x: 0, y: 1 },
    s: { x: 0, y: 1 },
    arrowleft: { x: -1, y: 0 },
    a: { x: -1, y: 0 },
    arrowright: { x: 1, y: 0 },
    d: { x: 1, y: 0 },
  };

  if (key === " ") {
    if (gameOver) {
      resetGame();
    }
    return;
  }

  const nextDirection = controls[key];
  if (!nextDirection || isOppositeDirection(nextDirection)) {
    return;
  }

  pendingDirection = nextDirection;
});

resetGame();
requestAnimationFrame(loop);
