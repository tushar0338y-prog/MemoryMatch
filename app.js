const SYMBOLS = [
    "🍎","🍌","🍇","🍓","🍒","🍑","🥭","🍍",
    "🍕","🍔","🌮","🍣","🍜","🍩","🍪","🎂",
    "⚽","🏀","🏈","🎾","🏐","🎱","🏓","🥊",
    "🚀","✈️","🚗","🚌","🚲","⛵","🚂","🏔️",
    "🐶","🐱","🐭","🐰","🦊","🐻","🐼","🐨",
    "🌞","🌙","⭐","🌈","⚡","🔥","💧","🌸"
];

const MODES = {
    easy:   { cols: 4, rows: 3, time: 0  },
    medium: { cols: 4, rows: 4, time: 90 },
    hard:   { cols: 6, rows: 4, time: 75 }
};

const startScreen = document.getElementById("startScreen");
const gameScreen = document.getElementById("gameScreen");
const resultScreen = document.getElementById("resultScreen");
const board = document.getElementById("board");
const hintBtn = document.getElementById("hintBtn");

let mode = "hard";
let deck = [];
let firstCard = null;
let secondCard = null;
let lockBoard = false;
let matchedPairs = 0;
let moves = 0;
let attempts = 0;
let hintsLeft = 3;
let secondsElapsed = 0;
let timerId = null;
let timeLimit = 0;

function showScreen(el) {
    [startScreen, gameScreen, resultScreen].forEach(s => s.classList.remove("active"));
    el.classList.add("active");
}

function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

function buildDeck() {
    const cfg = MODES[mode];
    const pairCount = (cfg.cols * cfg.rows) / 2;
    const picked = shuffle(SYMBOLS).slice(0, pairCount);
    const cards = [];
    picked.forEach((sym, i) => {
        cards.push({ id: i, symbol: sym, matched: false });
        cards.push({ id: i, symbol: sym, matched: false });
    });
    return shuffle(cards);
}

function renderBoard() {
    const cfg = MODES[mode];
    board.style.setProperty("--cols", cfg.cols);
    board.innerHTML = "";
    deck.forEach((card, i) => {
        const el = document.createElement("button");
        el.className = "card";
        el.dataset.index = i;
        el.setAttribute("aria-label", "Hidden card");
        el.innerHTML = `
            <div class="card-inner">
                <div class="card-face card-back"></div>
                <div class="card-face card-front">${card.symbol}</div>
            </div>
        `;
        el.addEventListener("click", () => flipCard(el, i));
        board.appendChild(el);
    });
}

function flipCard(el, index) {
    if (lockBoard) return;
    const card = deck[index];
    if (card.matched || el.classList.contains("flipped")) return;

    el.classList.add("flipped");
    el.setAttribute("aria-label", card.symbol);

    if (!firstCard) {
        firstCard = { el, index, card };
        return;
    }

    secondCard = { el, index, card };
    moves++;
    attempts++;
    updateHud();

    const a = firstCard;
    const b = secondCard;
    lockBoard = true;

    if (a.card.id === b.card.id) {
        setTimeout(() => {
            a.card.matched = true;
            b.card.matched = true;
            a.el.classList.add("matched");
            b.el.classList.add("matched");
            a.el.setAttribute("aria-label", a.card.symbol + " matched");
            b.el.setAttribute("aria-label", b.card.symbol + " matched");
            matchedPairs++;
            updateHud();
            playTone(660, 0.12);
            firstCard = null;
            secondCard = null;
            lockBoard = false;
            if (matchedPairs === deck.length / 2) {
                setTimeout(() => endGame(true), 550);
            }
        }, 380);
    } else {
        playTone(200, 0.14);
        setTimeout(() => {
            a.el.classList.remove("flipped");
            b.el.classList.remove("flipped");
            a.el.setAttribute("aria-label", "Hidden card");
            b.el.setAttribute("aria-label", "Hidden card");
            firstCard = null;
            secondCard = null;
            lockBoard = false;
        }, 780);
    }
}

function updateHud() {
    document.getElementById("movesDisplay").textContent = moves;
    document.getElementById("pairsDisplay").textContent = matchedPairs + "/" + (deck.length / 2);
    const acc = attempts === 0 ? 100 : Math.round((matchedPairs / attempts) * 100);
    const accEl = document.getElementById("accDisplay");
    accEl.textContent = acc + "%";
    accEl.className = "hud-value" + (acc < 50 ? " danger" : acc < 75 ? " warning" : "");
}

function fmtTime(s) {
    const m = Math.floor(s / 60);
    const r = s % 60;
    return String(m).padStart(2, "0") + ":" + String(r).padStart(2, "0");
}

function startTimer() {
    clearInterval(timerId);
    if (timeLimit === 0) {
        timerId = setInterval(() => {
            secondsElapsed++;
            updateTimeDisplay();
        }, 1000);
        return;
    }
    secondsElapsed = 0;
    timerId = setInterval(() => {
        secondsElapsed++;
        updateTimeDisplay();
        const remaining = timeLimit - secondsElapsed;
        if (remaining <= 10 && remaining > 0) {
            document.getElementById("timerFill").className = "timer-fill danger";
        } else if (remaining <= 25) {
            document.getElementById("timerFill").className = "timer-fill warning";
        }
        if (remaining <= 0) {
            clearInterval(timerId);
            endGame(false);
        }
    }, 1000);
}

function updateTimeDisplay() {
    document.getElementById("timeDisplay").textContent = fmtTime(secondsElapsed);
    if (timeLimit > 0) {
        const pct = Math.max(0, ((timeLimit - secondsElapsed) / timeLimit) * 100);
        const fill = document.getElementById("timerFill");
        fill.style.width = pct + "%";
        if (secondsElapsed > timeLimit - 10) fill.className = "timer-fill danger";
        else if (secondsElapsed > timeLimit - 25) fill.className = "timer-fill warning";
    } else {
        document.getElementById("timerFill").style.width = "100%";
    }
}

function startGame() {
    const cfg = MODES[mode];
    timeLimit = cfg.time;
    deck = buildDeck();
    firstCard = null;
    secondCard = null;
    lockBoard = false;
    matchedPairs = 0;
    moves = 0;
    attempts = 0;
    hintsLeft = 3;
    secondsElapsed = 0;

    hintBtn.disabled = false;
    hintBtn.innerHTML = '<i class="fas fa-lightbulb"></i> Hint (3)';
    document.getElementById("timerFill").className = "timer-fill";
    document.getElementById("timerFill").style.width = "100%";

    renderBoard();
    updateHud();
    updateTimeDisplay();
    startTimer();
    showScreen(gameScreen);
}

function useHint() {
    if (hintsLeft <= 0 || lockBoard) return;
    const unmatched = deck.map((c, i) => ({ c, i })).filter(x => !x.c.matched);
    if (unmatched.length < 2) return;

    const byId = {};
    unmatched.forEach(x => {
        if (!byId[x.c.id]) byId[x.c.id] = [];
        byId[x.c.id].push(x.i);
    });

    const pair = Object.values(byId).find(p => p.length >= 2);
    if (!pair) return;

    hintsLeft--;
    hintBtn.innerHTML = '<i class="fas fa-lightbulb"></i> Hint (' + hintsLeft + ")";
    if (hintsLeft === 0) hintBtn.disabled = true;

    pair.forEach(i => {
        const el = board.children[i];
        el.classList.add("hint", "flipped");
        el.setAttribute("aria-label", deck[i].symbol);
    });

    playTone(880, 0.1);
    setTimeout(() => {
        pair.forEach(i => {
            const el = board.children[i];
            el.classList.remove("hint");
            el.classList.remove("flipped");
            el.setAttribute("aria-label", "Hidden card");
        });
    }, 1300);
}

function rating() {
    const acc = attempts === 0 ? 100 : (matchedPairs / attempts) * 100;
    const par = deck.length;
    if (acc === 100 && moves <= par * 1.1) return { grade: "S", emoji: "🏆", title: "Perfect Memory!", sub: "Flawless. Nothing left to improve." };
    if (acc >= 85) return { grade: "A", emoji: "🎉", title: "Excellent!", sub: "Very few mismatches. Well done." };
    if (acc >= 65) return { grade: "B", emoji: "😄", title: "Good Job!", sub: "Solid work. Try for fewer moves next time." };
    if (acc >= 45) return { grade: "C", emoji: "🙂", title: "Decent", sub: "You got there. A second run will help." };
    return { grade: "D", emoji: "😅", title: "Tough One", sub: "The cards won this round. Try again!" };
}

function endGame(won) {
    clearInterval(timerId);
    lockBoard = true;

    const r = won ? rating() : { grade: "F", emoji: "⏰", title: "Time's Up!", sub: "You matched " + matchedPairs + " of " + (deck.length / 2) + " pairs." };

    document.getElementById("resultEmoji").textContent = r.emoji;
    document.getElementById("resultTitle").textContent = r.title;
    document.getElementById("resultSub").textContent = r.sub;
    document.getElementById("rTime").textContent = fmtTime(secondsElapsed);
    document.getElementById("rMoves").textContent = moves;
    const acc = attempts === 0 ? 100 : Math.round((matchedPairs / attempts) * 100);
    document.getElementById("rAcc").textContent = acc + "%";
    document.getElementById("rRating").textContent = r.grade;

    const badge = document.getElementById("newBest");
    badge.classList.toggle("hidden", !won || !saveBestTime());

    setTimeout(() => {
        showScreen(resultScreen);
        renderBest();
    }, won ? 500 : 0);
}

function saveBestTime() {
    if (timeLimit === 0) return false;
    const key = "memorymatch_best_" + mode;
    const prev = JSON.parse(localStorage.getItem(key) || "null");
    if (prev === null || secondsElapsed < prev) {
        localStorage.setItem(key, JSON.stringify(secondsElapsed));
        return true;
    }
    return false;
}

function renderBest() {
    const list = document.getElementById("bestList");
    let html = "";
    let any = false;
    Object.keys(MODES).forEach(m => {
        const key = "memorymatch_best_" + m;
        const val = JSON.parse(localStorage.getItem(key) || "null");
        if (val !== null) {
            any = true;
            html += '<div class="best-row"><span style="text-transform:capitalize">' + m + "</span><strong>" + fmtTime(val) + "</strong></div>";
        }
    });
    list.innerHTML = any ? html : '<div class="best-row"><span class="empty">No records yet. Play a timed mode!</span></div>';
}

let audioCtx = null;
let soundOn = true;

function playTone(freq, dur) {
    if (!soundOn) return;
    try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + dur);
    } catch (e) {
        soundOn = false;
    }
}

document.getElementById("soundToggle").addEventListener("click", e => {
    soundOn = !soundOn;
    const icon = e.currentTarget.querySelector("i");
    icon.className = soundOn ? "fas fa-volume-up" : "fas fa-volume-mute";
});

document.querySelectorAll(".diff-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        document.querySelectorAll(".diff-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        mode = btn.dataset.diff;
    });
});

document.getElementById("startBtn").addEventListener("click", startGame);
document.getElementById("againBtn").addEventListener("click", startGame);
document.getElementById("restartBtn").addEventListener("click", startGame);
document.getElementById("hintBtn").addEventListener("click", useHint);
document.getElementById("quitBtn").addEventListener("click", () => {
    clearInterval(timerId);
    showScreen(startScreen);
});
document.getElementById("menuBtn").addEventListener("click", () => showScreen(startScreen));

document.querySelectorAll(".card").forEach(() => {});

renderBest();
