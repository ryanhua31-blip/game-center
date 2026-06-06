const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
const grid2048 = document.getElementById("grid-2048");
const titleEl = document.getElementById("game-title");
const copyEl = document.getElementById("game-copy");
const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const tabs = Array.from(document.querySelectorAll(".game-tab"));
const touchButtons = Array.from(document.querySelectorAll("[data-touch]"));

const BOARD_SIZE = 10;

const gameState = {
  active: "snake",
  score: 0,
  bestByGame: {
    snake: Number(localStorage.getItem("studyHallArcadeBestSnake") || 0),
    tetris: Number(localStorage.getItem("studyHallArcadeBestTetris") || 0),
    "2048": Number(localStorage.getItem("studyHallArcadeBest2048") || 0),
    pong: Number(localStorage.getItem("studyHallArcadeBestPong") || 0),
    breakout: Number(localStorage.getItem("studyHallArcadeBestBreakout") || 0),
    connect4: Number(localStorage.getItem("studyHallArcadeBestConnect4") || 0),
    minesweeper: Number(localStorage.getItem("studyHallArcadeBestMinesweeper") || 0),
  },
};

bestEl.textContent = gameState.bestByGame.snake;

const snake = {
  grid: 20,
  loop: null,
  running: true,
  over: false,
  direction: { x: 1, y: 0 },
  nextDirection: { x: 1, y: 0 },
  body: [],
  food: { x: 0, y: 0 },
};

const tetrominoes = {
  I: [
    [[1, 1, 1, 1]],
    [[1], [1], [1], [1]],
  ],
  O: [[[1, 1], [1, 1]]],
  T: [
    [[0, 1, 0], [1, 1, 1]],
    [[1, 0], [1, 1], [1, 0]],
    [[1, 1, 1], [0, 1, 0]],
    [[0, 1], [1, 1], [0, 1]],
  ],
  L: [
    [[1, 0, 0], [1, 1, 1]],
    [[1, 1], [1, 0], [1, 0]],
    [[1, 1, 1], [0, 0, 1]],
    [[0, 1], [0, 1], [1, 1]],
  ],
  J: [
    [[0, 0, 1], [1, 1, 1]],
    [[1, 0], [1, 0], [1, 1]],
    [[1, 1, 1], [1, 0, 0]],
    [[1, 1], [0, 1], [0, 1]],
  ],
  S: [
    [[0, 1, 1], [1, 1, 0]],
    [[1, 0], [1, 1], [0, 1]],
  ],
  Z: [
    [[1, 1, 0], [0, 1, 1]],
    [[0, 1], [1, 1], [1, 0]],
  ],
};

const tetris = {
  board: [],
  current: null,
  timer: null,
  dropMs: 650,
  score: 0,
  over: false,
  cell: 20,
  offsetX: 100,
  offsetY: 0,
};

const game2048 = {
  board: [],
  score: 0,
  best: Number(localStorage.getItem("studyHallArcadeBest2048") || 0),
  over: false,
  won: false,
};

const pong = {
  loop: null,
  running: false,
  playerY: 150,
  aiY: 150,
  ball: { x: 200, y: 200, vx: 4, vy: 2.5, radius: 8 },
  score: 0,
  over: false,
};

const breakout = {
  loop: null,
  running: false,
  paddleX: 160,
  paddleWidth: 80,
  ball: { x: 200, y: 280, vx: 2.4, vy: -2.8, radius: 7 },
  lives: 3,
  bricks: [],
  score: 0,
  over: false,
};

const connect4 = {
  board: Array.from({ length: 6 }, () => Array(7).fill(0)),
  currentPlayer: 1,
  over: false,
  winner: 0,
  score: 0,
  aiTimer: null,
};

const minesweeper = {
  width: 8,
  height: 8,
  bombs: 10,
  board: [],
  revealed: [],
  flagged: [],
  over: false,
  won: false,
  score: 0,
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function randomInt(max) {
  return Math.floor(Math.random() * max);
}

function setBestStorage(key, value) {
  localStorage.setItem(key, String(value));
}

function updateHUD(score) {
  gameState.score = score;
  scoreEl.textContent = score;
  const currentBest = gameState.bestByGame[gameState.active] || 0;
  if (score > currentBest) {
    gameState.bestByGame[gameState.active] = score;
    bestEl.textContent = score;
    setBestStorage(`studyHallArcadeBest${capitalize(gameState.active)}`, score);
  }
}

function setTab(game) {
  stopSnake();
  stopTetris();
  stopPong();
  stopBreakout();
  stopConnect4();
  stopMinesweeper();
  gameState.active = game;
  tabs.forEach((tab) => tab.classList.toggle("active", tab.dataset.game === game));
  canvas.classList.toggle("hidden", game === "2048");
  grid2048.classList.toggle("show", game === "2048");
  scoreEl.textContent = "0";
  bestEl.textContent = gameState.bestByGame[game] || 0;
  touchButtons.forEach((button) => {
    button.classList.toggle("hidden", game !== "snake");
  });

  if (game === "snake") {
    titleEl.textContent = "Snake";
    copyEl.textContent = "Eat the dots, avoid the walls, and try not to get stuck.";
    startSnake(true);
  } else if (game === "tetris") {
    titleEl.textContent = "Tetris";
    copyEl.textContent = "Stack carefully, clear rows, and keep the board low.";
    startTetris();
  } else {
    if (game === "2048") {
      titleEl.textContent = "2048";
      copyEl.textContent = "Slide matching tiles together until you reach 2048.";
      start2048();
    } else if (game === "pong") {
      titleEl.textContent = "Pong";
      copyEl.textContent = "Keep the ball in play and beat the little classroom robot.";
      startPong();
    } else if (game === "breakout") {
      titleEl.textContent = "Breakout";
      copyEl.textContent = "Bounce the ball, break the blocks, and keep the rally alive.";
      startBreakout();
    } else if (game === "connect4") {
      titleEl.textContent = "Connect Four";
      copyEl.textContent = "Drop tokens into a column and connect four before the other side does.";
      startConnect4();
    } else {
      titleEl.textContent = "Minesweeper";
      copyEl.textContent = "Reveal safe squares and mark the bombs.";
      startMinesweeper();
    }
  }
}

tabs.forEach((tab) => {
  tab.addEventListener("click", () => setTab(tab.dataset.game));
});

touchButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const action = button.dataset.touch;
    if (action === "up") handleSnakeInput("ArrowUp");
    if (action === "down") handleSnakeInput("ArrowDown");
    if (action === "left") handleSnakeInput("ArrowLeft");
    if (action === "right") handleSnakeInput("ArrowRight");
    if (action === "drop") snake.running = !snake.running;
  });
});

function drawRoundedRect(context, x, y, width, height, radius, fillStyle) {
  context.fillStyle = fillStyle;
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
  context.fill();
}

function capitalize(value) {
  return value === "2048" ? "2048" : value.charAt(0).toUpperCase() + value.slice(1);
}

function startSnake(reset = false) {
  clearInterval(snake.loop);
  if (reset) {
    snake.direction = { x: 1, y: 0 };
    snake.nextDirection = { x: 1, y: 0 };
    snake.body = [
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 },
    ];
    snake.running = true;
    snake.over = false;
    snake.food = spawnSnakeFood();
    updateHUD(0);
  }

  snake.loop = setInterval(() => {
    if (!snake.running || gameState.active !== "snake") return;

    snake.direction = snake.nextDirection;
    const head = {
      x: snake.body[0].x + snake.direction.x,
      y: snake.body[0].y + snake.direction.y,
    };

    if (
      head.x < 0 ||
      head.y < 0 ||
      head.x >= snake.grid ||
      head.y >= snake.grid ||
      snake.body.some((segment) => segment.x === head.x && segment.y === head.y)
    ) {
      snake.running = false;
      snake.over = true;
      renderSnake(true);
      return;
    }

    snake.body.unshift(head);

    if (head.x === snake.food.x && head.y === snake.food.y) {
      updateHUD(gameState.score + 1);
      snake.food = spawnSnakeFood();
    } else {
      snake.body.pop();
    }

    renderSnake();
  }, 140);

  renderSnake();
}

function stopSnake() {
  clearInterval(snake.loop);
  snake.loop = null;
}

function spawnSnakeFood() {
  let food;
  do {
    food = {
      x: randomInt(snake.grid),
      y: randomInt(snake.grid),
    };
  } while (snake.body.some((segment) => segment.x === food.x && segment.y === food.y));
  return food;
}

function handleSnakeInput(key) {
  const map = {
    ArrowUp: { x: 0, y: -1 },
    w: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
    s: { x: 0, y: 1 },
    ArrowLeft: { x: -1, y: 0 },
    a: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
    d: { x: 1, y: 0 },
  };

  const next = map[key];
  if (!next) return;
  if (snake.direction.x === -next.x && snake.direction.y === -next.y) return;
  snake.nextDirection = next;
}

function renderSnake(frozen = false) {
  const size = snake.grid;
  const cell = canvas.width / size;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const alternate = (x + y) % 2 === 0;
      ctx.fillStyle = alternate ? "#f6edd6" : "#efe2be";
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }

  drawRoundedRect(
    ctx,
    snake.food.x * cell + 4,
    snake.food.y * cell + 4,
    cell - 8,
    cell - 8,
    8,
    "#c97749",
  );

  snake.body.forEach((segment, index) => {
    const fill = index === 0 ? "#5c7f52" : "#7e9b67";
    drawRoundedRect(
      ctx,
      segment.x * cell + 2,
      segment.y * cell + 2,
      cell - 4,
      cell - 4,
      8,
      fill,
    );
  });

  if (frozen) {
    ctx.fillStyle = "rgba(255, 251, 240, 0.72)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#2d261d";
    ctx.font = "700 28px Trebuchet MS";
    ctx.textAlign = "center";
    ctx.fillText("Game over", canvas.width / 2, canvas.height / 2 - 8);
    ctx.font = "500 16px Trebuchet MS";
    ctx.fillText("Click Snake to restart", canvas.width / 2, canvas.height / 2 + 22);
  }
}

function createTetrisBoard() {
  return Array.from({ length: 20 }, () => Array(10).fill(0));
}

function updateTetrisMetrics() {
  tetris.cell = Math.min(canvas.width / BOARD_SIZE, canvas.height / 20);
  tetris.offsetX = (canvas.width - BOARD_SIZE * tetris.cell) / 2;
  tetris.offsetY = 0;
}

function randomTetromino() {
  const keys = Object.keys(tetrominoes);
  const shape = keys[randomInt(keys.length)];
  return {
    shape,
    rotation: 0,
    matrix: tetrominoes[shape],
    x: 3,
    y: 0,
  };
}

function currentMatrix(piece) {
  return piece.matrix[piece.rotation % piece.matrix.length];
}

function collide(board, piece, offsetX = 0, offsetY = 0, rotation = piece.rotation) {
  const matrix = piece.matrix[rotation % piece.matrix.length];
  for (let y = 0; y < matrix.length; y += 1) {
    for (let x = 0; x < matrix[y].length; x += 1) {
      if (!matrix[y][x]) continue;
      const px = piece.x + x + offsetX;
      const py = piece.y + y + offsetY;
      if (px < 0 || px >= BOARD_SIZE || py >= board.length) return true;
      if (py >= 0 && board[py][px]) return true;
    }
  }
  return false;
}

function mergePiece(board, piece) {
  const matrix = currentMatrix(piece);
  for (let y = 0; y < matrix.length; y += 1) {
    for (let x = 0; x < matrix[y].length; x += 1) {
      if (!matrix[y][x]) continue;
      const py = piece.y + y;
      const px = piece.x + x;
      if (py >= 0) board[py][px] = piece.shape;
    }
  }
}

function clearLines(board) {
  let cleared = 0;
  for (let y = board.length - 1; y >= 0; y -= 1) {
    if (board[y].every(Boolean)) {
      board.splice(y, 1);
      board.unshift(Array(BOARD_SIZE).fill(0));
      cleared += 1;
      y += 1;
    }
  }
  return cleared;
}

function startTetris() {
  clearInterval(tetris.timer);
  tetris.dropMs = 650;
  tetris.board = createTetrisBoard();
  updateTetrisMetrics();
  tetris.current = randomTetromino();
  tetris.score = 0;
  tetris.over = false;
  updateHUD(0);
  renderTetris();

  tetris.timer = setInterval(() => {
    if (gameState.active !== "tetris" || tetris.over) return;
    stepTetris();
  }, tetris.dropMs);
}

function lockTetrisPiece() {
  mergePiece(tetris.board, tetris.current);
  const cleared = clearLines(tetris.board);
  if (cleared) {
    tetris.score += [0, 100, 300, 500, 800][cleared] || cleared * 300;
    updateHUD(tetris.score);
    if (tetris.dropMs > 220) {
      tetris.dropMs = clamp(650 - Math.floor(tetris.score / 5), 220, 650);
      clearInterval(tetris.timer);
      tetris.timer = setInterval(() => {
        if (gameState.active === "tetris" && !tetris.over) stepTetris();
      }, tetris.dropMs);
    }
  }

  tetris.current = randomTetromino();
  if (collide(tetris.board, tetris.current)) {
    tetris.over = true;
    clearInterval(tetris.timer);
  }
}

function stepTetris() {
  if (tetris.over || gameState.active !== "tetris") return;
  if (!collide(tetris.board, tetris.current, 0, 1)) {
    tetris.current.y += 1;
  } else {
    lockTetrisPiece();
  }

  renderTetris();
}

function stopTetris() {
  clearInterval(tetris.timer);
  tetris.timer = null;
}

function moveTetris(dx, dy) {
  if (tetris.over || gameState.active !== "tetris") return;
  if (!collide(tetris.board, tetris.current, dx, dy)) {
    tetris.current.x += dx;
    tetris.current.y += dy;
    renderTetris();
  } else if (dy === 1) {
    lockTetrisPiece();
    renderTetris();
  }
}

function rotateTetris(direction = 1) {
  if (tetris.over || gameState.active !== "tetris") return;
  const len = tetris.current.matrix.length;
  const nextRotation = (tetris.current.rotation + direction + len) % len;
  if (!collide(tetris.board, tetris.current, 0, 0, nextRotation)) {
    tetris.current.rotation = nextRotation;
    renderTetris();
  }
}

function hardDropTetris() {
  if (tetris.over || gameState.active !== "tetris") return;
  while (!collide(tetris.board, tetris.current, 0, 1)) {
    tetris.current.y += 1;
  }
  lockTetrisPiece();
  renderTetris();
}

function colorForShape(shape) {
  const colors = {
    I: "#7f9fbc",
    O: "#d4b14c",
    T: "#8a6db1",
    L: "#d07d47",
    J: "#5f80a4",
    S: "#6d9a65",
    Z: "#c56257",
  };
  return colors[shape] || "#7c8b6c";
}

function renderTetris() {
  const cell = tetris.cell;
  const offsetX = tetris.offsetX;
  const offsetY = tetris.offsetY;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawRoundedRect(ctx, offsetX - 8, offsetY - 8, BOARD_SIZE * cell + 16, 20 * cell + 16, 18, "#efe3c8");

  for (let y = 0; y < tetris.board.length; y += 1) {
    for (let x = 0; x < BOARD_SIZE; x += 1) {
      const value = tetris.board[y][x];
      if (value) {
        drawRoundedRect(
          ctx,
          offsetX + x * cell + 2,
          offsetY + y * cell + 2,
          cell - 4,
          cell - 4,
          6,
          colorForShape(value),
        );
      } else {
        ctx.strokeStyle = "rgba(45, 38, 29, 0.05)";
        ctx.strokeRect(offsetX + x * cell, offsetY + y * cell, cell, cell);
      }
    }
  }

  if (tetris.current) {
    const matrix = currentMatrix(tetris.current);
    matrix.forEach((row, y) => {
      row.forEach((filled, x) => {
        if (!filled) return;
        const px = tetris.current.x + x;
        const py = tetris.current.y + y;
        if (py >= 0) {
          drawRoundedRect(
            ctx,
            offsetX + px * cell + 2,
            offsetY + py * cell + 2,
            cell - 4,
            cell - 4,
            6,
            colorForShape(tetris.current.shape),
          );
        }
      });
    });
  }

  if (tetris.over) {
    ctx.fillStyle = "rgba(255, 251, 240, 0.74)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#2d261d";
    ctx.font = "700 28px Trebuchet MS";
    ctx.textAlign = "center";
    ctx.fillText("Board full", canvas.width / 2, canvas.height / 2 - 8);
    ctx.font = "500 16px Trebuchet MS";
    ctx.fillText("Click Tetris to start again", canvas.width / 2, canvas.height / 2 + 22);
  }
}

function start2048() {
  game2048.board = Array.from({ length: 4 }, () => Array(4).fill(0));
  game2048.score = 0;
  game2048.best = gameState.bestByGame["2048"] || 0;
  game2048.over = false;
  game2048.won = false;
  spawn2048Tile();
  spawn2048Tile();
  update2048Score();
  render2048();
}

function startPong() {
  clearInterval(pong.loop);
  pong.running = true;
  pong.playerY = 150;
  pong.aiY = 150;
  pong.ball = { x: 200, y: 200, vx: 4, vy: 2.5, radius: 8 };
  pong.score = 0;
  pong.over = false;
  updateHUD(0);
  renderPong();

  pong.loop = setInterval(() => {
    if (gameState.active !== "pong") return;
    stepPong();
  }, 1000 / 60);
}

function stopPong() {
  clearInterval(pong.loop);
  pong.loop = null;
}

function stepPong() {
  if (pong.over || !pong.running) {
    renderPong();
    return;
  }

  const height = canvas.height;
  const width = canvas.width;
  const paddleHeight = 84;
  const paddleWidth = 12;

  pong.aiY += (pong.ball.y - (pong.aiY + paddleHeight / 2)) * 0.045;
  pong.aiY = clamp(pong.aiY, 12, height - paddleHeight - 12);

  pong.ball.x += pong.ball.vx;
  pong.ball.y += pong.ball.vy;

  if (pong.ball.y - pong.ball.radius <= 12 || pong.ball.y + pong.ball.radius >= height - 12) {
    pong.ball.vy *= -1;
    pong.ball.y = clamp(pong.ball.y, 12 + pong.ball.radius, height - 12 - pong.ball.radius);
  }

  if (
    pong.ball.x - pong.ball.radius <= 24 &&
    pong.ball.y >= pong.playerY &&
    pong.ball.y <= pong.playerY + paddleHeight
  ) {
    pong.ball.vx = Math.abs(pong.ball.vx) * 1.05;
    const hitPos = (pong.ball.y - (pong.playerY + paddleHeight / 2)) / (paddleHeight / 2);
    pong.ball.vy += hitPos * 1.5;
    pong.ball.x = 24 + pong.ball.radius;
    pong.score += 1;
    updateHUD(pong.score);
  }

  if (
    pong.ball.x + pong.ball.radius >= width - 24 - paddleWidth &&
    pong.ball.y >= pong.aiY &&
    pong.ball.y <= pong.aiY + paddleHeight
  ) {
    pong.ball.vx = -Math.abs(pong.ball.vx);
    pong.ball.x = width - 24 - paddleWidth - pong.ball.radius;
  }

  if (pong.ball.x < -20) {
    pong.over = true;
  }

  if (pong.ball.x > width + 20) {
    pong.ball.vx = -Math.abs(pong.ball.vx);
    pong.ball.x = width / 2;
    pong.ball.y = height / 2;
  }

  renderPong();
}

function movePongPaddle(direction) {
  if (gameState.active !== "pong" || !pong.running) return;
  pong.playerY = clamp(pong.playerY + direction * 28, 12, canvas.height - 96);
  renderPong();
}

function movePongPaddleTo(clientY) {
  if (gameState.active !== "pong" || !pong.running) return;
  const rect = canvas.getBoundingClientRect();
  const scaledY = (clientY - rect.top) * (canvas.height / rect.height);
  pong.playerY = clamp(scaledY - 42, 12, canvas.height - 96);
  renderPong();
}

function servePong() {
  if (gameState.active !== "pong") return;
  if (pong.over) {
    startPong();
  } else {
    pong.running = !pong.running;
  }
}

function renderPong() {
  const width = canvas.width;
  const height = canvas.height;
  ctx.clearRect(0, 0, width, height);

  ctx.fillStyle = "#f4ebd5";
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "rgba(45, 38, 29, 0.12)";
  for (let y = 12; y < height; y += 24) {
    ctx.fillRect(width / 2 - 2, y, 4, 12);
  }

  drawRoundedRect(ctx, 16, pong.playerY, 12, 84, 6, "#5c7f52");
  drawRoundedRect(ctx, width - 28, pong.aiY, 12, 84, 6, "#c57f4f");

  ctx.beginPath();
  ctx.fillStyle = "#2d261d";
  ctx.arc(pong.ball.x, pong.ball.y, pong.ball.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
  ctx.font = "700 18px Trebuchet MS";
  ctx.textAlign = "center";
  ctx.fillText("Pong", width / 2, 28);
  ctx.font = "600 14px Trebuchet MS";
  ctx.fillText(`Score ${pong.score}`, width / 2, 48);

  if (pong.over) {
    ctx.fillStyle = "rgba(255, 251, 240, 0.78)";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#2d261d";
    ctx.font = "700 28px Trebuchet MS";
    ctx.fillText("Round over", width / 2, height / 2 - 10);
    ctx.font = "500 16px Trebuchet MS";
    ctx.fillText("Press Space to restart", width / 2, height / 2 + 20);
  }
}

function createBreakoutBricks() {
  const rows = 5;
  const cols = 8;
  const brickWidth = 41;
  const brickHeight = 16;
  const gap = 6;
  const totalWidth = cols * brickWidth + (cols - 1) * gap;
  const startX = (canvas.width - totalWidth) / 2;
  const colors = ["#8aa7c6", "#6f8f57", "#d6b27d", "#c57f4f", "#8d6aa6"];
  const bricks = [];

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      bricks.push({
        x: startX + col * (brickWidth + gap),
        y: 70 + row * (brickHeight + gap),
        width: brickWidth,
        height: brickHeight,
        alive: true,
        color: colors[row % colors.length],
      });
    }
  }

  return bricks;
}

function startBreakout() {
  clearInterval(breakout.loop);
  breakout.running = true;
  breakout.paddleX = 160;
  breakout.paddleWidth = 84;
  breakout.ball = { x: 200, y: 275, vx: 2.1, vy: -2.6, radius: 7 };
  breakout.lives = 3;
  breakout.bricks = createBreakoutBricks();
  breakout.score = 0;
  breakout.over = false;
  updateHUD(0);
  renderBreakout();

  breakout.loop = setInterval(() => {
    if (gameState.active !== "breakout") return;
    stepBreakout();
  }, 1000 / 60);
}

function stopBreakout() {
  clearInterval(breakout.loop);
  breakout.loop = null;
}

function moveBreakoutPaddleTo(clientX) {
  if (gameState.active !== "breakout" || !breakout.running) return;
  const rect = canvas.getBoundingClientRect();
  const scaledX = (clientX - rect.left) * (canvas.width / rect.width);
  breakout.paddleX = clamp(scaledX - breakout.paddleWidth / 2, 12, canvas.width - breakout.paddleWidth - 12);
  renderBreakout();
}

function moveBreakoutPaddle(direction) {
  if (gameState.active !== "breakout" || !breakout.running) return;
  breakout.paddleX = clamp(breakout.paddleX + direction * 18, 12, canvas.width - breakout.paddleWidth - 12);
  renderBreakout();
}

function stepBreakout() {
  if (breakout.over || !breakout.running) {
    renderBreakout();
    return;
  }

  breakout.ball.x += breakout.ball.vx;
  breakout.ball.y += breakout.ball.vy;

  if (breakout.ball.x - breakout.ball.radius <= 12 || breakout.ball.x + breakout.ball.radius >= canvas.width - 12) {
    breakout.ball.vx *= -1;
    breakout.ball.x = clamp(
      breakout.ball.x,
      12 + breakout.ball.radius,
      canvas.width - 12 - breakout.ball.radius,
    );
  }

  if (breakout.ball.y - breakout.ball.radius <= 12) {
    breakout.ball.vy *= -1;
    breakout.ball.y = 12 + breakout.ball.radius;
  }

  const paddleTop = 352;
  if (
    breakout.ball.vy > 0 &&
    breakout.ball.y + breakout.ball.radius >= paddleTop &&
    breakout.ball.y + breakout.ball.radius <= paddleTop + 14 &&
    breakout.ball.x >= breakout.paddleX &&
    breakout.ball.x <= breakout.paddleX + breakout.paddleWidth
  ) {
    const hit = (breakout.ball.x - (breakout.paddleX + breakout.paddleWidth / 2)) / (breakout.paddleWidth / 2);
    breakout.ball.vy = -Math.abs(breakout.ball.vy);
    breakout.ball.vx += hit * 0.9;
    breakout.ball.y = paddleTop - breakout.ball.radius;
  }

  for (const brick of breakout.bricks) {
    if (!brick.alive) continue;
    const left = brick.x;
    const right = brick.x + brick.width;
    const top = brick.y;
    const bottom = brick.y + brick.height;
    const closestX = clamp(breakout.ball.x, left, right);
    const closestY = clamp(breakout.ball.y, top, bottom);
    const dx = breakout.ball.x - closestX;
    const dy = breakout.ball.y - closestY;
    if (dx * dx + dy * dy <= breakout.ball.radius * breakout.ball.radius) {
      brick.alive = false;
      breakout.score += 1;
      updateHUD(breakout.score);
      breakout.ball.vy *= -1;
      break;
    }
  }

  if (breakout.ball.y - breakout.ball.radius > canvas.height) {
    breakout.lives -= 1;
    if (breakout.lives <= 0) {
      breakout.over = true;
      clearInterval(breakout.loop);
    } else {
      breakout.ball = {
        x: canvas.width / 2,
        y: 275,
        vx: Math.random() < 0.5 ? -2.1 : 2.1,
        vy: -2.6,
        radius: 7,
      };
      breakout.paddleX = 160;
    }
  }

  renderBreakout();
}

function renderBreakout() {
  const width = canvas.width;
  const height = canvas.height;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#f4ebd5";
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "rgba(45, 38, 29, 0.12)";
  for (let y = 12; y < height; y += 24) {
    ctx.fillRect(width / 2 - 2, y, 4, 12);
  }

  breakout.bricks.forEach((brick) => {
    if (!brick.alive) return;
    drawRoundedRect(ctx, brick.x, brick.y, brick.width, brick.height, 6, brick.color);
  });

  drawRoundedRect(ctx, breakout.paddleX, 360, breakout.paddleWidth, 12, 6, "#5c7f52");

  ctx.beginPath();
  ctx.fillStyle = "#2d261d";
  ctx.arc(breakout.ball.x, breakout.ball.y, breakout.ball.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
  ctx.font = "700 18px Trebuchet MS";
  ctx.textAlign = "center";
  ctx.fillText("Breakout", width / 2, 28);
  ctx.font = "600 14px Trebuchet MS";
  ctx.fillText(`Score ${breakout.score}  |  Lives ${breakout.lives}`, width / 2, 48);

  if (breakout.over) {
    ctx.fillStyle = "rgba(255, 251, 240, 0.78)";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#2d261d";
    ctx.font = "700 28px Trebuchet MS";
    ctx.fillText("Round over", width / 2, height / 2 - 10);
    ctx.font = "500 16px Trebuchet MS";
    ctx.fillText("Click to restart", width / 2, height / 2 + 20);
  }
}

function createConnect4Board() {
  return Array.from({ length: 6 }, () => Array(7).fill(0));
}

function startConnect4() {
  clearTimeout(connect4.aiTimer);
  connect4.board = createConnect4Board();
  connect4.currentPlayer = 1;
  connect4.over = false;
  connect4.winner = 0;
  connect4.score = 0;
  updateHUD(0);
  renderConnect4();
}

function stopConnect4() {
  clearTimeout(connect4.aiTimer);
  connect4.aiTimer = null;
}

function availableConnect4Columns(board = connect4.board) {
  return board[0].map((_, column) => column).filter((column) => board[0][column] === 0);
}

function dropConnect4Token(column, player) {
  for (let row = connect4.board.length - 1; row >= 0; row -= 1) {
    if (connect4.board[row][column] === 0) {
      connect4.board[row][column] = player;
      return row;
    }
  }
  return -1;
}

function checkConnect4Winner(board, player) {
  const height = board.length;
  const width = board[0].length;
  const directions = [
    [1, 0],
    [0, 1],
    [1, 1],
    [1, -1],
  ];

  for (let row = 0; row < height; row += 1) {
    for (let column = 0; column < width; column += 1) {
      if (board[row][column] !== player) continue;
      for (const [dx, dy] of directions) {
        let count = 1;
        for (let step = 1; step < 4; step += 1) {
          const nextRow = row + dy * step;
          const nextCol = column + dx * step;
          if (nextRow < 0 || nextRow >= height || nextCol < 0 || nextCol >= width) break;
          if (board[nextRow][nextCol] !== player) break;
          count += 1;
        }
        if (count >= 4) return true;
      }
    }
  }

  return false;
}

function finishConnect4(winner) {
  connect4.over = true;
  connect4.winner = winner;
  clearTimeout(connect4.aiTimer);
  connect4.aiTimer = null;
  renderConnect4();
}

function aiMoveConnect4() {
  if (connect4.over || gameState.active !== "connect4") return;
  const columns = availableConnect4Columns();
  if (!columns.length) {
    finishConnect4(0);
    return;
  }

  const preferred = [3, 2, 4, 1, 5, 0, 6].filter((column) => columns.includes(column));
  const column = preferred[0] ?? columns[randomInt(columns.length)];
  dropConnect4Token(column, 2);

  if (checkConnect4Winner(connect4.board, 2)) {
    finishConnect4(2);
    return;
  }

  connect4.currentPlayer = 1;
  connect4.score += 1;
  updateHUD(connect4.score);
  renderConnect4();
}

function playConnect4Column(column) {
  if (gameState.active !== "connect4" || connect4.over) return;
  if (connect4.currentPlayer !== 1) return;
  if (connect4.board[0][column] !== 0) return;

  dropConnect4Token(column, 1);
  connect4.score += 1;
  updateHUD(connect4.score);

  if (checkConnect4Winner(connect4.board, 1)) {
    finishConnect4(1);
    return;
  }

  if (availableConnect4Columns().length === 0) {
    finishConnect4(0);
    return;
  }

  connect4.currentPlayer = 2;
  renderConnect4();
  connect4.aiTimer = setTimeout(aiMoveConnect4, 300);
}

function renderConnect4() {
  const width = canvas.width;
  const height = canvas.height;
  const cell = Math.min(44, Math.floor((width - 80) / 7), Math.floor((height - 120) / 6));
  const boardWidth = cell * 7;
  const boardHeight = cell * 6;
  const offsetX = (width - boardWidth) / 2;
  const offsetY = 38;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#f4ebd5";
  ctx.fillRect(0, 0, width, height);

  drawRoundedRect(ctx, offsetX - 10, offsetY - 10, boardWidth + 20, boardHeight + 20, 24, "#5d7f9f");

  for (let row = 0; row < 6; row += 1) {
    for (let column = 0; column < 7; column += 1) {
      const cx = offsetX + column * cell + cell / 2;
      const cy = offsetY + row * cell + cell / 2;
      ctx.beginPath();
      ctx.fillStyle = "#f4ebd5";
      ctx.arc(cx, cy, 17, 0, Math.PI * 2);
      ctx.fill();
      const token = connect4.board[row][column];
      if (token) {
        ctx.beginPath();
        ctx.fillStyle = token === 1 ? "#c57f4f" : "#5c7f52";
        ctx.arc(cx, cy, 17, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  if (connect4.over) {
    ctx.fillStyle = "rgba(255, 251, 240, 0.78)";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#2d261d";
    ctx.font = "700 28px Trebuchet MS";
    ctx.fillText(connect4.winner === 1 ? "You win" : connect4.winner === 2 ? "Robot wins" : "Tie game", width / 2, height / 2 - 10);
    ctx.font = "500 16px Trebuchet MS";
    ctx.fillText("Click a column to restart", width / 2, height / 2 + 20);
  }
}

function createMinesweeper() {
  minesweeper.board = Array.from({ length: minesweeper.height }, () => Array(minesweeper.width).fill(0));
  minesweeper.revealed = Array.from({ length: minesweeper.height }, () => Array(minesweeper.width).fill(false));
  minesweeper.flagged = Array.from({ length: minesweeper.height }, () => Array(minesweeper.width).fill(false));
  minesweeper.over = false;
  minesweeper.won = false;
  minesweeper.score = 0;
  minesweeper.bombsPlaced = false;
}

function startMinesweeper() {
  clearTimeout(minesweeper.timer);
  createMinesweeper();
  updateHUD(0);
  renderMinesweeper();
}

function stopMinesweeper() {
  clearTimeout(minesweeper.timer);
  minesweeper.timer = null;
}

function placeMinesweeperBombs(safeX, safeY) {
  const positions = [];
  for (let y = 0; y < minesweeper.height; y += 1) {
    for (let x = 0; x < minesweeper.width; x += 1) {
      const tooClose = Math.abs(x - safeX) <= 1 && Math.abs(y - safeY) <= 1;
      if (!tooClose) positions.push([x, y]);
    }
  }

  for (let i = positions.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }

  positions.slice(0, minesweeper.bombs).forEach(([x, y]) => {
    minesweeper.board[y][x] = -1;
  });

  for (let y = 0; y < minesweeper.height; y += 1) {
    for (let x = 0; x < minesweeper.width; x += 1) {
      if (minesweeper.board[y][x] === -1) continue;
      let count = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (!dx && !dy) continue;
          const ny = y + dy;
          const nx = x + dx;
          if (ny >= 0 && ny < minesweeper.height && nx >= 0 && nx < minesweeper.width && minesweeper.board[ny][nx] === -1) {
            count += 1;
          }
        }
      }
      minesweeper.board[y][x] = count;
    }
  }

  minesweeper.bombsPlaced = true;
}

function revealMinesweeperCell(x, y) {
  if (x < 0 || x >= minesweeper.width || y < 0 || y >= minesweeper.height) return;
  if (minesweeper.revealed[y][x] || minesweeper.flagged[y][x] || minesweeper.over) return;

  if (!minesweeper.bombsPlaced) {
    placeMinesweeperBombs(x, y);
  }

  if (minesweeper.board[y][x] === -1) {
    minesweeper.over = true;
    minesweeper.revealed[y][x] = true;
    renderMinesweeper();
    return;
  }

  const queue = [[x, y]];
  while (queue.length) {
    const [cx, cy] = queue.pop();
    if (cx < 0 || cx >= minesweeper.width || cy < 0 || cy >= minesweeper.height) continue;
    if (minesweeper.revealed[cy][cx] || minesweeper.flagged[cy][cx]) continue;
    minesweeper.revealed[cy][cx] = true;
    minesweeper.score += 1;
    if (minesweeper.board[cy][cx] === 0) {
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (!dx && !dy) continue;
          queue.push([cx + dx, cy + dy]);
        }
      }
    }
  }

  updateHUD(minesweeper.score);
  checkMinesweeperWin();
  renderMinesweeper();
}

function toggleMinesweeperFlag(x, y) {
  if (!minesweeper.bombsPlaced || minesweeper.revealed[y][x] || minesweeper.over) return;
  minesweeper.flagged[y][x] = !minesweeper.flagged[y][x];
  renderMinesweeper();
}

function checkMinesweeperWin() {
  let revealedSafe = 0;
  for (let y = 0; y < minesweeper.height; y += 1) {
    for (let x = 0; x < minesweeper.width; x += 1) {
      if (minesweeper.board[y][x] !== -1 && minesweeper.revealed[y][x]) {
        revealedSafe += 1;
      }
    }
  }

  if (revealedSafe === minesweeper.width * minesweeper.height - minesweeper.bombs) {
    minesweeper.won = true;
    minesweeper.over = true;
  }
}

function renderMinesweeper() {
  const width = canvas.width;
  const height = canvas.height;
  const cell = Math.min(38, Math.floor((width - 64) / minesweeper.width), Math.floor((height - 120) / minesweeper.height));
  const boardWidth = minesweeper.width * cell;
  const boardHeight = minesweeper.height * cell;
  const offsetX = (width - boardWidth) / 2;
  const offsetY = 36;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#f4ebd5";
  ctx.fillRect(0, 0, width, height);

  drawRoundedRect(ctx, offsetX - 8, offsetY - 8, boardWidth + 16, boardHeight + 16, 18, "#7f9a67");

  const numberColors = ["#2d261d", "#5d7f9f", "#6f8f57", "#c57f4f", "#8d6aa6", "#9a543f", "#4d6d8a", "#3f4f52"];

  for (let y = 0; y < minesweeper.height; y += 1) {
    for (let x = 0; x < minesweeper.width; x += 1) {
      const cx = offsetX + x * cell;
      const cy = offsetY + y * cell;
      const revealed = minesweeper.revealed[y][x];
      const showCell = revealed || minesweeper.over;
      drawRoundedRect(ctx, cx + 2, cy + 2, cell - 4, cell - 4, 8, showCell ? "#f8f1e2" : "#d8c39a");

      if (minesweeper.flagged[y][x] && !showCell) {
        ctx.fillStyle = "#c57f4f";
        ctx.font = "700 22px Trebuchet MS";
        ctx.textAlign = "center";
        ctx.fillText("!", cx + cell / 2, cy + 28);
      } else if (showCell) {
        const value = minesweeper.board[y][x];
        if (value === -1) {
          ctx.fillStyle = minesweeper.over ? "#8c2f2a" : "#2d261d";
          ctx.beginPath();
          ctx.arc(cx + cell / 2, cy + cell / 2, 10, 0, Math.PI * 2);
          ctx.fill();
        } else if (value > 0) {
          ctx.fillStyle = numberColors[value] || "#2d261d";
          ctx.font = "700 20px Trebuchet MS";
          ctx.textAlign = "center";
          ctx.fillText(String(value), cx + cell / 2, cy + 29);
        }
      }
    }
  }

  if (minesweeper.over) {
    ctx.fillStyle = "rgba(255, 251, 240, 0.78)";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#2d261d";
    ctx.font = "700 28px Trebuchet MS";
    ctx.fillText(minesweeper.won ? "You win" : "Boom", width / 2, height / 2 - 10);
    ctx.font = "500 16px Trebuchet MS";
    ctx.fillText("Click to restart", width / 2, height / 2 + 20);
  }
}

canvas.addEventListener("pointermove", (event) => {
  if (gameState.active === "pong") {
    if (event.pointerType === "mouse" || event.pointerType === "touch") {
      movePongPaddleTo(event.clientY);
    }
  } else if (gameState.active === "breakout") {
    if (event.pointerType === "mouse" || event.pointerType === "touch") {
      moveBreakoutPaddleTo(event.clientX);
    }
  }
});

canvas.addEventListener("pointerdown", (event) => {
  if (gameState.active === "snake") {
    if (!snake.over) return;
    startSnake(true);
  } else if (gameState.active === "tetris") {
    if (tetris.over) startTetris();
  } else if (gameState.active === "2048") {
    if (game2048.over) start2048();
  } else if (gameState.active === "pong") {
    movePongPaddleTo(event.clientY);
    if (pong.over) startPong();
  } else if (gameState.active === "breakout") {
    moveBreakoutPaddleTo(event.clientX);
    if (breakout.over) startBreakout();
  } else if (gameState.active === "connect4") {
    if (connect4.over) {
      startConnect4();
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (canvas.width / rect.width);
    const cell = Math.min(44, Math.floor((canvas.width - 80) / 7), Math.floor((canvas.height - 120) / 6));
    const offsetX = (canvas.width - cell * 7) / 2;
    const column = Math.floor((x - offsetX) / cell);
    if (column >= 0 && column < 7) {
      playConnect4Column(column);
    }
  } else if (gameState.active === "minesweeper") {
    if (minesweeper.over) {
      startMinesweeper();
      return;
    }
    if (event.button === 2) {
      const rect = canvas.getBoundingClientRect();
      const x = (event.clientX - rect.left) * (canvas.width / rect.width);
      const y = (event.clientY - rect.top) * (canvas.height / rect.height);
      const cell = Math.min(38, Math.floor((canvas.width - 64) / minesweeper.width), Math.floor((canvas.height - 120) / minesweeper.height));
      const offsetX = (canvas.width - minesweeper.width * cell) / 2;
      const offsetY = 36;
      const column = Math.floor((x - offsetX) / cell);
      const row = Math.floor((y - offsetY) / cell);
      if (column >= 0 && column < minesweeper.width && row >= 0 && row < minesweeper.height) {
        toggleMinesweeperFlag(column, row);
      }
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (canvas.width / rect.width);
    const y = (event.clientY - rect.top) * (canvas.height / rect.height);
    const cell = Math.min(38, Math.floor((canvas.width - 64) / minesweeper.width), Math.floor((canvas.height - 120) / minesweeper.height));
    const offsetX = (canvas.width - minesweeper.width * cell) / 2;
    const offsetY = 36;
    const column = Math.floor((x - offsetX) / cell);
    const row = Math.floor((y - offsetY) / cell);
    if (column >= 0 && column < minesweeper.width && row >= 0 && row < minesweeper.height) {
      revealMinesweeperCell(column, row);
    }
  }
});

canvas.addEventListener("contextmenu", (event) => {
  if (gameState.active === "minesweeper") {
    event.preventDefault();
  }
});

function update2048Score() {
  updateHUD(game2048.score);
  if (game2048.score > game2048.best) {
    game2048.best = game2048.score;
    setBestStorage("studyHallArcadeBest2048", game2048.best);
  }
  bestEl.textContent = game2048.best;
}

function spawn2048Tile() {
  const empty = [];
  game2048.board.forEach((row, y) => {
    row.forEach((value, x) => {
      if (!value) empty.push({ x, y });
    });
  });

  if (!empty.length) return false;
  const spot = empty[randomInt(empty.length)];
  game2048.board[spot.y][spot.x] = Math.random() < 0.9 ? 2 : 4;
  return true;
}

function moveRow(row) {
  const filtered = row.filter(Boolean);
  const merged = [];

  for (let i = 0; i < filtered.length; i += 1) {
    if (filtered[i] === filtered[i + 1]) {
      const value = filtered[i] * 2;
      merged.push(value);
      game2048.score += value;
      i += 1;
    } else {
      merged.push(filtered[i]);
    }
  }

  while (merged.length < 4) merged.push(0);
  return merged;
}

function transpose(matrix) {
  return matrix[0].map((_, x) => matrix.map((row) => row[x]));
}

function reverseRows(matrix) {
  return matrix.map((row) => [...row].reverse());
}

function boardsEqual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function canMove2048(board) {
  for (let y = 0; y < 4; y += 1) {
    for (let x = 0; x < 4; x += 1) {
      if (!board[y][x]) return true;
      const value = board[y][x];
      if (x < 3 && board[y][x + 1] === value) return true;
      if (y < 3 && board[y + 1][x] === value) return true;
    }
  }
  return false;
}

function move2048(direction) {
  if (game2048.over) return;
  const original = JSON.parse(JSON.stringify(game2048.board));
  let board = JSON.parse(JSON.stringify(game2048.board));

  if (direction === "left") {
    board = board.map((row) => moveRow(row));
  } else if (direction === "right") {
    board = reverseRows(board).map((row) => moveRow(row));
    board = reverseRows(board);
  } else if (direction === "up") {
    board = transpose(board).map((row) => moveRow(row));
    board = transpose(board);
  } else if (direction === "down") {
    board = transpose(board).map((row) => moveRow([...row].reverse()).reverse());
    board = transpose(board);
  }

  if (!boardsEqual(original, board)) {
    game2048.board = board;
    spawn2048Tile();
    update2048Score();
    game2048.over = !canMove2048(game2048.board);
    render2048();
  } else if (!canMove2048(game2048.board)) {
    game2048.over = true;
    render2048();
  }
}

function render2048() {
  grid2048.innerHTML = "";
  game2048.board.flat().forEach((value) => {
    const tile = document.createElement("div");
    tile.className = "tile";
    tile.dataset.value = value || 0;
    tile.textContent = value || "";
    grid2048.appendChild(tile);
  });

  if (game2048.over) {
    const overlay = document.createElement("div");
    overlay.className = "tile";
    overlay.style.position = "absolute";
    overlay.style.inset = "12px";
    overlay.style.display = "grid";
    overlay.style.placeItems = "center";
    overlay.style.background = "rgba(255, 251, 240, 0.78)";
    overlay.style.color = "#2d261d";
    overlay.style.fontSize = "1.1rem";
    overlay.style.textAlign = "center";
    overlay.style.pointerEvents = "none";
    overlay.textContent = "No moves left. Click to restart.";
    grid2048.appendChild(overlay);
  }
}

document.addEventListener("keydown", (event) => {
  if (event.repeat) return;

  if (gameState.active === "snake") {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(event.key)) {
      event.preventDefault();
    }
    handleSnakeInput(event.key);
    if (event.key === " ") snake.running = !snake.running;
  }

  if (gameState.active === "tetris") {
    if (
      ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key) ||
      ["w", "a", "s", "d", "x", "z"].includes(event.key.toLowerCase()) ||
      event.key === " " ||
      event.key === "Enter"
    ) {
      event.preventDefault();
    }
    const key = event.key.toLowerCase();
    if (event.key === "ArrowLeft" || key === "a") moveTetris(-1, 0);
    if (event.key === "ArrowRight" || key === "d") moveTetris(1, 0);
    if (event.key === "ArrowDown" || key === "s") hardDropTetris();
    if (event.key === "ArrowUp" || key === "w" || key === "x") rotateTetris(1);
    if (key === "z") rotateTetris(-1);
    if (event.key === " ") rotateTetris(1);
    if (event.key === "Enter") hardDropTetris();
  }

  if (gameState.active === "2048") {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "w", "a", "s", "d"].includes(event.key.toLowerCase()) || ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) {
      event.preventDefault();
    }
    const key = event.key.toLowerCase();
    if (event.key === "ArrowLeft" || key === "a") move2048("left");
    if (event.key === "ArrowRight" || key === "d") move2048("right");
    if (event.key === "ArrowUp" || key === "w") move2048("up");
    if (event.key === "ArrowDown" || key === "s") move2048("down");
  }

  if (gameState.active === "pong") {
    if (["ArrowUp", "ArrowDown", " "].includes(event.key)) {
      event.preventDefault();
    }
    if (event.key === "ArrowUp" || event.key.toLowerCase() === "w") movePongPaddle(-1);
    if (event.key === "ArrowDown" || event.key.toLowerCase() === "s") movePongPaddle(1);
    if (event.key === " ") servePong();
  }

  if (gameState.active === "breakout") {
    if (["ArrowLeft", "ArrowRight", " "].includes(event.key)) {
      event.preventDefault();
    }
    if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") moveBreakoutPaddle(-1);
    if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") moveBreakoutPaddle(1);
    if (event.key === " ") {
      breakout.running = !breakout.running;
      renderBreakout();
    }
  }

  if (gameState.active === "connect4") {
    const key = event.key.toLowerCase();
    if (["1", "2", "3", "4", "5", "6", "7"].includes(key)) {
      event.preventDefault();
      playConnect4Column(Number(key) - 1);
    }
    if (event.key === " ") {
      event.preventDefault();
      if (connect4.over) startConnect4();
    }
  }

  if (gameState.active === "minesweeper") {
    const key = event.key.toLowerCase();
    if (key === "r" && minesweeper.over) {
      event.preventDefault();
      startMinesweeper();
    }
  }
});

window.addEventListener("blur", () => {
  snake.running = false;
  pong.running = false;
  breakout.running = false;
});

window.addEventListener("focus", () => {
  if (gameState.active === "snake") snake.running = true;
  if (gameState.active === "pong") pong.running = true;
  if (gameState.active === "breakout") breakout.running = true;
});

setTab("snake");
