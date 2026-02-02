<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Приключение Любимой</title>
<!-- Подключаем красивый пиксельный шрифт -->
<link href="https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap" rel="stylesheet">
<style>
body {
    margin: 0;
    padding: 0;
    background-color: #202028;
    display: flex;
    justify-content: center;
    align-items: center;
    height: 100vh;
    font-family: 'Press Start 2P', cursive;
    overflow: hidden;
}

#game-container {
position: relative;
width: 800px;
height: 450px;
box-shadow: 0 0 20px rgba(0,0,0,0.5);
}

canvas {
    background: linear-gradient(to bottom, #87CEEB, #E0F7FA);
    display: block;
    width: 100%;
    height: 100%;
}

/* UI Элементы */
.ui-screen {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    text-align: center;
    z-index: 10;
}

#menu-screen {
background: rgba(0, 0, 0, 0.6);
color: white;
}

#win-screen {
background: rgba(255, 192, 203, 0.9); /* Розовый фон победы */
color: #d32f2f;
display: none;
}

button {
    margin-top: 20px;
    padding: 15px 30px;
    font-family: 'Press Start 2P', cursive;
    font-size: 16px;
    background: #ff4081;
    color: white;
    border: 4px solid white;
    cursor: pointer;
    transition: transform 0.1s;
}

button:hover {
    transform: scale(1.1);
}

/* Облачко с текстом */
#speech-bubble {
position: absolute;
background: white;
border: 2px solid black;
padding: 10px;
border-radius: 10px;
font-size: 10px;
color: black;
display: none; /* Скрыто по умолчанию */
pointer-events: none;
}
/* Хвостик облачка */
#speech-bubble:after {
content: '';
position: absolute;
bottom: -10px;
left: 50%;
border-width: 10px 10px 0;
border-style: solid;
border-color: white transparent;
display: block;
width: 0;
margin-left: -10px;
}

h1 { font-size: 24px; line-height: 1.5; text-shadow: 2px 2px #000; }
p { font-size: 12px; line-height: 1.5; }
</style>
</head>
<body>

<div id="game-container">
<canvas id="gameCanvas" width="800" height="450"></canvas>

<!-- Главное Меню -->
<div id="menu-screen" class="ui-screen">
<h1>Приключение<br>Самой Лучшей</h1>
<p>Управление: Стрелочки или WASD + Пробел</p>
<button onclick="startGame()">НАЧАТЬ</button>
</div>

<!-- Экран Победы -->
<div id="win-screen" class="ui-screen">
<h1>ТЫ УМНИЦА! ❤️</h1>
<p>Самая лучшая жена во всем мире!</p>
<p>Я тебя очень люблю!</p>
<button onclick="location.reload()">ЕЩЕ РАЗ</button>
</div>

<!-- Облачко речи -->
<div id="speech-bubble">Где я?!</div>
</div>

<script>
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const bubble = document.getElementById('speech-bubble');

// --- НАСТРОЙКИ ---
const GRAVITY = 0.6;
const JUMP_FORCE = -12; // Сила прыжка
const SPEED = 4;

// Состояния игры
const STATE = {
    MENU: 0,
    INTRO_FALL: 1, // Падение с неба
    PLAYING: 2,
    WIN: 3
};
let currentState = STATE.MENU;

// --- ЗАГРУЗКА КАРТИНОК ---
// ВАЖНО: Убедитесь, что файлы называются именно так и лежат рядом с html
const spritesheet = new Image();
spritesheet.src = 'spritesheet.png'; // Ваш спрайт-лист (3 ряда: покой, бег, прыжок)

const platformImg = new Image();
platformImg.src = 'platform.png'; // Текстура земли

// --- ИГРОК ---
const player = {
    x: 100,
    y: -100, // Начинаем высоко в небе
    w: 48, // Размер отображения (можно менять)
    h: 48,
    vx: 0,
    vy: 0,
    grounded: false,
    facingRight: true,
    // Анимация
    frameX: 0,
    frameY: 0, // 0-idle, 1-run, 2-jump
    gameFrame: 0,
    staggerFrames: 7, // Скорость анимации (чем больше, тем медленнее)

    // Размеры кадра в спрайт-листе (подгоните под ваш файл, если другой)
    spriteW: 32,
    spriteH: 32
};

// --- УРОВЕНЬ ---
// Просто массив платформ
const platforms = [
    {x: 0, y: 400, w: 1000, h: 50}, // Старт
{x: 300, y: 320, w: 100, h: 32},
{x: 500, y: 250, w: 100, h: 32},
{x: 750, y: 300, w: 150, h: 32},
{x: 1000, y: 350, w: 100, h: 32},
{x: 1250, y: 250, w: 100, h: 32},
{x: 1450, y: 180, w: 200, h: 32}, // Пред-финиш
{x: 1800, y: 400, w: 500, h: 50}  // Финишная земля
];
const finishX = 2000;

// Камера (смещение мира)
let cameraX = 0;

// Управление
const keys = { right: false, left: false, up: false };

document.addEventListener('keydown', (e) => {
    if(e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
    if(e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
    if(e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') keys.up = true;
});
document.addEventListener('keyup', (e) => {
    if(e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
    if(e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
    if(e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') keys.up = false;
});

// --- ФУНКЦИИ ---

function startGame() {
    document.getElementById('menu-screen').style.display = 'none';
    currentState = STATE.INTRO_FALL;
    player.y = -100; // Сброс позиции вверх
    player.vy = 0;
}

function winGame() {
    currentState = STATE.WIN;
    document.getElementById('win-screen').style.display = 'flex';
}

function update() {
    if (currentState === STATE.MENU || currentState === STATE.WIN) return;

    // 1. Физика
    player.vy += GRAVITY;
    player.y += player.vy;

    // Логика состояний
    if (currentState === STATE.INTRO_FALL) {
        // Во время заставки игрок не может двигаться
        player.vx = 0;
        // Проверка приземления для интро
        platforms.forEach(p => {
            if (player.y + player.h > p.y && player.y + player.h < p.y + player.vy + 20 &&
                player.x + player.w > p.x && player.x < p.x + p.w) {
                player.y = p.y - player.h;
            player.vy = 0;
            player.grounded = true;

            // Сцена "Где я?"
            showBubble("Где я?...", 2000, () => {
                currentState = STATE.PLAYING; // Начинаем игру
            });
                }
        });
    }
    else if (currentState === STATE.PLAYING) {
        // Обычное управление
        player.vx = 0;
        if (keys.right) { player.vx = SPEED; player.facingRight = true; }
        if (keys.left) { player.vx = -SPEED; player.facingRight = false; }

        if (keys.up && player.grounded) {
            player.vy = JUMP_FORCE;
            player.grounded = false;
        }

        player.x += player.vx;

        // Коллизии с платформами
        player.grounded = false;
        platforms.forEach(p => {
            // Простая проверка "ноги выше платформы"
            if (player.y + player.h <= p.y + player.vy + GRAVITY + 5 &&
                player.y + player.h + player.vy >= p.y &&
                player.x + player.w > p.x + 10 && player.x < p.x + p.w - 10) {

                player.y = p.y - player.h;
            player.vy = 0;
            player.grounded = true;
                }
        });

        // Проверка падения в пропасть
        if (player.y > canvas.height) {
            // Респаун в начале
            player.x = 100;
            player.y = 200;
            player.vy = 0;
            cameraX = 0;
        }

        // Проверка финиша
        if (player.x > finishX) {
            winGame();
        }
    }

    // Анимация спрайтов
    player.gameFrame++;
    if (player.gameFrame % player.staggerFrames === 0) {
        if (currentState === STATE.INTRO_FALL && !player.grounded) {
            player.frameY = 2; // Прыжок/Падение
            // Циклим кадры падения (например 2 кадра)
            player.frameX = (player.frameX + 1) % 2;
        } else if (Math.abs(player.vx) > 0 && player.grounded) {
            player.frameY = 1; // Бег (2 ряд)
            player.frameX = (player.frameX + 1) % 6; // 6 кадров бега
        } else if (!player.grounded) {
            player.frameY = 2; // Прыжок (3 ряд)
            player.frameX = 0;
        } else {
            player.frameY = 0; // Покой (1 ряд)
            player.frameX = (player.frameX + 1) % 4; // 4 кадра покоя
        }
    }

    // Камера следует за игроком
    // Целевая позиция камеры
    let targetCamX = player.x - 200;
    if (targetCamX < 0) targetCamX = 0;
    // Плавное движение камеры
    cameraX += (targetCamX - cameraX) * 0.1;

    // Обновление позиции облачка
    updateBubblePosition();
}

function draw() {
    // Очистка
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(-cameraX, 0); // Сдвигаем мир

    // Рисуем платформы
    platforms.forEach(p => {
        // Рисуем паттерн или цвет
        if (platformImg.complete && platformImg.naturalWidth !== 0) {
            // Создаем паттерн
            const ptrn = ctx.createPattern(platformImg, 'repeat');
            ctx.fillStyle = ptrn;
            // Смещаем паттерн, чтобы он двигался с платформой правильно
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.fillRect(0, 0, p.w, p.h);
            ctx.restore();
        } else {
            ctx.fillStyle = '#4CAF50';
            ctx.fillRect(p.x, p.y, p.w, p.h);
        }
    });

    // Рисуем Финишный флаг
    ctx.fillStyle = '#FFD700';
    ctx.fillRect(finishX, 200, 10, 200);
    ctx.font = '20px Arial';
    ctx.fillText("ФИНИШ", finishX - 30, 190);

    // Рисуем игрока
    if (spritesheet.complete) {
        // Отрисовка спрайта
        // ctx.drawImage(image, sx, sy, sw, sh, dx, dy, dw, dh)

        // Если смотрит влево, надо отзеркалить
        if (!player.facingRight) {
            ctx.save();
            ctx.translate(player.x + player.w, player.y);
            ctx.scale(-1, 1);
            ctx.drawImage(spritesheet,
                          player.frameX * player.spriteW, player.frameY * player.spriteH, player.spriteW, player.spriteH,
                          0, 0, player.w, player.h); // Рисуем в 0,0 так как сделали translate
            ctx.restore();
        } else {
            ctx.drawImage(spritesheet,
                          player.frameX * player.spriteW, player.frameY * player.spriteH, player.spriteW, player.spriteH,
                          player.x, player.y, player.w, player.h);
        }

    } else {
        // Заглушка красный квадрат
        ctx.fillStyle = 'red';
        ctx.fillRect(player.x, player.y, player.w, player.h);
    }

    ctx.restore(); // Возвращаем контекст на место (для UI)

    requestAnimationFrame(gameLoop);
}

function gameLoop() {
    update();
    draw();
}

// --- Логика облачка речи ---
function showBubble(text, duration, callback) {
    bubble.textContent = text;
    bubble.style.display = 'block';
    updateBubblePosition();

    setTimeout(() => {
        bubble.style.display = 'none';
        if (callback) callback();
    }, duration);
}

function updateBubblePosition() {
    if (bubble.style.display === 'block') {
        // Вычисляем позицию на экране относительно Canvas
        // Учитываем смещение камеры!
        const screenX = player.x - cameraX + (player.w / 2);
        const screenY = player.y - 20; // Чуть выше головы

        // Позиционируем div над canvas
        const rect = canvas.getBoundingClientRect();
        bubble.style.left = (rect.left + screenX - (bubble.offsetWidth / 2)) + 'px';
        bubble.style.top = (rect.top + screenY - bubble.offsetHeight) + 'px';
    }
}

// Запуск
gameLoop();

</script>
</body>
</html>
