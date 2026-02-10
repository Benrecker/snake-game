const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreElement = document.getElementById("score");
const highScoreElement = document.getElementById("high-score");

const tileSize = 20;
const tilesPerAxis = canvas.width / tileSize;
const speedMs = 120;

let snake;
let direction;
let pendingDirection;
let food;
let score;
let highScore = Number(localStorage.getItem("snake-high-score") || 0);
let gameOver;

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
  scoreElement.textContent = "0";
  placeFood();
  draw();
}

function placeFood() {
  do {
    food = {
      x: Math.floor(Math.random() * tilesPerAxis),
      y: Math.floor(Math.random() * tilesPerAxis),
    };
  } while (snake.some((segment) => segment.x === food.x && segment.y === food.y));
}

function update() {
  if (gameOver) return;

  direction = pendingDirection;
  const head = snake[0];
  const next = { x: head.x + direction.x, y: head.y + direction.y };

  const hitWall =
    next.x < 0 || next.x >= tilesPerAxis || next.y < 0 || next.y >= tilesPerAxis;
  const hitBody = snake.some((segment) => segment.x === next.x && segment.y === next.y);

  if (hitWall || hitBody) {
    gameOver = true;
    draw();
    return;
  }

  snake.unshift(next);

  if (next.x === food.x && next.y === food.y) {
    score += 1;
    scoreElement.textContent = String(score);

    if (score > highScore) {
      highScore = score;
      localStorage.setItem("snake-high-score", String(highScore));
      highScoreElement.textContent = String(highScore);
    }

    placeFood();
  } else {
    snake.pop();
  }

  draw();
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#ff6b81";
  roundRect(food.x * tileSize + 2, food.y * tileSize + 2, tileSize - 4, tileSize - 4, 6);
  ctx.fill();

  snake.forEach((segment, index) => {
    ctx.fillStyle = index === 0 ? "#6ef0a3" : "#33d17a";
    roundRect(
      segment.x * tileSize + 1,
      segment.y * tileSize + 1,
      tileSize - 2,
      tileSize - 2,
      index === 0 ? 8 : 6,
    );
    ctx.fill();
  });

  if (gameOver) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.font = "bold 32px Inter, sans-serif";
    ctx.fillText("Game Over", canvas.width / 2, canvas.height / 2 - 8);
    ctx.font = "16px Inter, sans-serif";
    ctx.fillText("Press Space to restart", canvas.width / 2, canvas.height / 2 + 22);
  }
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
setInterval(update, speedMs);
