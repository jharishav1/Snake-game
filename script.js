const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const highScoreEl = document.getElementById("highScore");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayText = document.getElementById("overlayText");
const restartBtn = document.getElementById("restartBtn");
const difficultySelect = document.getElementById("difficulty");

const gridSize = 20;
const tileCount = canvas.width / gridSize;

let snake;
let direction;
let foods;
let score;
let highScore = localStorage.getItem("snakeHighScore") || 0;

let gameStarted = false;
let gamePaused = false;
let gameOver = false;

let gameSpeed = 90;
let gameLoop;

highScoreEl.textContent = highScore;

function initGame() {

    snake = [
        {x:10,y:10}
    ];

    direction = {x:1,y:0};

    foods = [];

    score = 0;
    scoreEl.textContent = score;

    gameOver = false;

    gameSpeed = Number(difficultySelect.value);

    spawnFood();

    overlay.classList.add("hidden");
}

function spawnFood() {

    while(foods.length < foodCount()) {

        const food = {
            x: Math.floor(Math.random()*tileCount),
            y: Math.floor(Math.random()*tileCount)
        };

        foods.push(food);
    }
}

function foodCount() {

    if(score > 25) return 4;
    if(score > 15) return 3;
    if(score > 5) return 2;

    return 1;
}

function startGame() {

    clearInterval(gameLoop);

    initGame();

    gameStarted = true;

    gameLoop = setInterval(update, gameSpeed);
}

function update() {

    if(gamePaused || gameOver) return;

    const head = {
        x: snake[0].x + direction.x,
        y: snake[0].y + direction.y
    };

    // wall collision
    if(
        head.x < 0 ||
        head.y < 0 ||
        head.x >= tileCount ||
        head.y >= tileCount
    ){
        endGame();
        return;
    }

    // self collision
    for(let part of snake){

        if(head.x === part.x && head.y === part.y){
            endGame();
            return;
        }
    }

    snake.unshift(head);

    let ateFood = false;

    foods = foods.filter(food => {

        if(food.x === head.x && food.y === head.y){

            ateFood = true;

            score++;

            scoreEl.textContent = score;

            playEatSound();

            return false;
        }

        return true;
    });

    if(ateFood){

        if(score > highScore){

            highScore = score;

            localStorage.setItem(
                "snakeHighScore",
                highScore
            );

            highScoreEl.textContent = highScore;
        }

        spawnFood();

        // speed increase
        clearInterval(gameLoop);

        gameSpeed = Math.max(40, gameSpeed - 2);

        gameLoop = setInterval(update, gameSpeed);
    }
    else{
        snake.pop();
    }

    draw();
}

function draw() {

    ctx.fillStyle = "#111";
    ctx.fillRect(0,0,canvas.width,canvas.height);

    drawGrid();

    // foods
    foods.forEach(food => {

        ctx.fillStyle = "#ff3355";

        ctx.shadowBlur = 20;
        ctx.shadowColor = "#ff3355";

        ctx.fillRect(
            food.x * gridSize,
            food.y * gridSize,
            gridSize,
            gridSize
        );
    });

    snake.forEach((part,index)=>{

        if(index===0){

            ctx.fillStyle = "#00ff88";
        }
        else{

            ctx.fillStyle = "#00cc66";
        }

        ctx.shadowBlur = 15;
        ctx.shadowColor = "#00ff88";

        ctx.fillRect(
            part.x*gridSize,
            part.y*gridSize,
            gridSize-2,
            gridSize-2
        );
    });

    ctx.shadowBlur = 0;
}

function drawGrid() {

    ctx.strokeStyle = "#1d1d1d";

    for(let i=0;i<tileCount;i++){

        ctx.beginPath();
        ctx.moveTo(i*gridSize,0);
        ctx.lineTo(i*gridSize,canvas.height);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0,i*gridSize);
        ctx.lineTo(canvas.width,i*gridSize);
        ctx.stroke();
    }
}

function endGame() {

    gameOver = true;

    playGameOverSound();

    overlay.classList.remove("hidden");

    overlayTitle.textContent = "GAME OVER";

    overlayText.textContent =
        `Final Score: ${score}`;

    clearInterval(gameLoop);
}

document.addEventListener("keydown", e => {

    const key = e.key;

    if(
        !gameStarted &&
        (
            key===" " ||
            key==="ArrowUp" ||
            key==="ArrowDown" ||
            key==="ArrowLeft" ||
            key==="ArrowRight"
        )
    ){
        startGame();
        return;
    }

    switch(key){

        case "ArrowUp":
            if(direction.y !== 1)
                direction = {x:0,y:-1};
            break;

        case "ArrowDown":
            if(direction.y !== -1)
                direction = {x:0,y:1};
            break;

        case "ArrowLeft":
            if(direction.x !== 1)
                direction = {x:-1,y:0};
            break;

        case "ArrowRight":
            if(direction.x !== -1)
                direction = {x:1,y:0};
            break;

        case "p":
        case "P":
        case "Escape":
            togglePause();
            break;

        case " ":
            if(gameOver)
                startGame();
            break;
    }
});

function togglePause(){

    if(!gameStarted || gameOver) return;

    gamePaused = !gamePaused;

    if(gamePaused){

        overlay.classList.remove("hidden");

        overlayTitle.textContent = "PAUSED";

        overlayText.textContent =
            "Press P or ESC to Resume";
    }
    else{

        overlay.classList.add("hidden");
    }
}

restartBtn.addEventListener("click", startGame);

// SOUND EFFECTS
const audioCtx =
new(window.AudioContext ||
window.webkitAudioContext)();

function beep(freq,duration){

    const osc =
    audioCtx.createOscillator();

    const gain =
    audioCtx.createGain();

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.frequency.value = freq;

    osc.start();

    gain.gain.setValueAtTime(
        0.1,
        audioCtx.currentTime
    );

    gain.gain.exponentialRampToValueAtTime(
        0.001,
        audioCtx.currentTime +
        duration
    );

    osc.stop(
        audioCtx.currentTime +
        duration
    );
}

function playEatSound(){
    beep(700,0.08);
}

function playGameOverSound(){
    beep(200,0.4);
}

// MOBILE CONTROLS
document
.querySelectorAll("[data-dir]")
.forEach(btn=>{

    btn.addEventListener("click",()=>{

        const dir =
        btn.dataset.dir;

        if(dir==="up" && direction.y!==1)
            direction={x:0,y:-1};

        if(dir==="down" && direction.y!==-1)
            direction={x:0,y:1};

        if(dir==="left" && direction.x!==1)
            direction={x:-1,y:0};

        if(dir==="right" && direction.x!==-1)
            direction={x:1,y:0};
    });
});