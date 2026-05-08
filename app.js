const evenOddStreakEl = document.getElementById("even-odd-streak");
const highLowStreakEl = document.getElementById("high-low-streak");
const DERIV_WS_URL = "wss://ws.derivws.com/websockets/v3?app_id=1089";
let ws = null;
let ticksHistory = [];
const connectBtn = document.getElementById("connection-btn");
const indexSelect = document.getElementById("index-select");
const tickCountInput = document.getElementById("tick-count");
const lastPriceEl = document.getElementById("last-price");
const lastDigitEl = document.getElementById("last-digit");
const evenBar = document.getElementById("even-bar");
const oddBar = document.getElementById("odd-bar");
const digitBarsContainer = document.getElementById("digit-bars-container");

function setupDigitBars() {
    digitBarsContainer.innerHTML = '';
    for (let i = 0; i <= 9; i++) {
        digitBarsContainer.innerHTML += `
            <div class="digit-row">
                <span class="digit-label">${i}</span>
                <div class="bar-bg">
                    <div class="bar-fill" id="bar-${i}"></div>
                </div>
                <span class="digit-percentage" id="percent-${i}">0%</span>
            </div>
        `;
    }
}

function getLastDigit(price) {
    const priceStr = price.toString();
    return parseInt(priceStr.charAt(priceStr.length - 1));
}

connectBtn.addEventListener("click", () => {
    if (ws && ws.readyState === WebSocket.OPEN) {
        disconnectFromDeriv();
    } else {
        connectToDeriv();
    }
});

function connectToDeriv() {
    ticksHistory = [];
    ws = new WebSocket(DERIV_WS_URL);

    connectBtn.textContent = "Connecting...";
    connectBtn.disabled = true;

    ws.onopen = () => {
        connectBtn.textContent = "Disconnect";
        connectBtn.className = "btn disconnect";
        connectBtn.disabled = false;

        const activeSymbol = indexSelect.value;
        ws.send(JSON.stringify({
            ticks: activeSymbol
        }));
    };

    ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.tick) {
            processTick(data.tick);
        }
    };

    ws.onclose = () => {
        resetUI();
    };

    ws.onerror = (error) => {
        console.error("WS Error: ", error);
        disconnectFromDeriv();
    };
}

function disconnectFromDeriv() {
    if (ws) {
        ws.close();
    }
}

function processTick(tick) {
    const price = tick.quote;
    const lastDigit = getLastDigit(price);
    const maxTicks = parseInt(tickCountInput.value) || 100;

    lastPriceEl.textContent = price.toFixed(tick.pip_size);
    lastDigitEl.textContent = lastDigit;

    ticksHistory.push(lastDigit);
    if (ticksHistory.length > maxTicks) {
        ticksHistory.shift();
    }

    calculateMetrics();    // Calculate Consecutive Streaks
    if (ticksHistory.length > 0) {
        let currentEvenOdd = "";
        let streakCount = 0;

        // Loop through history backwards to find current streak
        for (let i = ticksHistory.length - 1; i >= 0; i--) {
            const digit = ticksHistory[i];
            const isEven = digit % 2 === 0;
            const type = isEven ? "Even" : "Odd";

            if (i === ticksHistory.length - 1) {
                currentEvenOdd = type;
                streakCount = 1;
            } else if (type === currentEvenOdd) {
                streakCount++;
            } else {
                break; // Streak broken
            }
        }

        // Update UI Badge
        evenOddStreakEl.textContent = `${currentEvenOdd} Streak: ${streakCount}`;
        
        // Change colors dynamically if streak is 4 or more
        evenOddStreakEl.className = "streak-badge"; // Reset first
        if (streakCount >= 4) {
            if (currentEvenOdd === "Even") {
                evenOddStreakEl.classList.add("streak-hot-even");
            } else {
                evenOddStreakEl.classList.add("streak-hot-odd");
            }
        }
    }

}

function calculateMetrics() {
    const total = ticksHistory.length;
    if (total === 0) return;

    let digitCounts = Array(10).fill(0);
    let evenCount = 0;

    ticksHistory.forEach(digit => {
        digitCounts[digit]++;
        if (digit % 2 === 0) evenCount++;
    });

    const evenPct = Math.round((evenCount / total) * 100);
    const oddPct = 100 - evenPct;

    evenBar.style.width = `${evenPct}%`;
    evenBar.textContent = `Even: ${evenPct}%`;
    oddBar.style.width = `${oddPct}%`;
    oddBar.textContent = `Odd: ${oddPct}%`;

    for (let i = 0; i <= 9; i++) {
        const pct = Math.round((digitCounts[i] / total) * 100);
        const fillBar = document.getElementById(`bar-${i}`);
        const percentText = document.getElementById(`percent-${i}`);
        
        fillBar.style.width = `${pct}%`;
        percentText.textContent = `${pct}%`;
    }
}

function resetUI() {
    connectBtn.textContent = "Connect Live Stream";
    connectBtn.className = "btn connect";
    connectBtn.disabled = false;
    lastPriceEl.textContent = "0.00";
    lastDigitEl.textContent = "0";
    setupDigitBars();
}

setupDigitBars();
evenOddStreakEl.textContent = "Even/Odd Streak: None";
evenOddStreakEl.className = "streak-badge";