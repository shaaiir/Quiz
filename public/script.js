const socket = io();

let chart, timerInterval, timeLeft = 20;
let selectedSticker = null;

const canvas = document.getElementById("lobbyCanvas");
const ctx = canvas.getContext("2d");
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;
let lobbyStickers = [];
let fireParticles = [];
let barAnimationActive = false;

window.addEventListener("resize", () => {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
});

function animate() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Stickers
  lobbyStickers.forEach(s => {
    s.x += s.vx;
    s.y += s.vy;
    if (s.x < 0 || s.x > canvas.width - 100) s.vx *= -1;
    if (s.y < 0 || s.y > canvas.height - 100) s.vy *= -1;
    ctx.drawImage(s.img, s.x, s.y, 100, 100);
  });

  // Fire particles
  fireParticles.forEach(p => {
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    p.x += p.vx;
    p.y += p.vy;
    p.alpha -= 0.02;
  });
  fireParticles = fireParticles.filter(p => p.alpha > 0);

  requestAnimationFrame(animate);
}
animate();

document.querySelectorAll('.sticker-img').forEach(img => {
  img.onclick = () => {
    document.querySelectorAll('.sticker-img').forEach(i => i.classList.remove('selected'));
    img.classList.add('selected');
    selectedSticker = img.getAttribute('data-sticker');
  };
});

document.getElementById("joinBtn").onclick = () => {
  const username = document.getElementById("username").value.trim();
  if (!username) return alert("Please enter a username");
  if (!selectedSticker) return alert("Please select a sticker");
  socket.emit("register", { username, sticker: selectedSticker });
  document.getElementById("register").style.display = "none";
  document.getElementById("quiz").style.display = "block";
};

socket.on("lobbyUpdate", users => {
  lobbyStickers = users.map(u => {
    const img = new Image();
    img.src = `images/stickers/${u.sticker}`;
    return {
      username: u.username,
      img: img,
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 2,
      vy: (Math.random() - 0.5) * 2
    };
  });
});

socket.on("hideLobby", () => {
  lobbyStickers = [];
});

socket.on("newQuestion", q => {
  document.getElementById("questionPanel").style.display = "block";
  document.getElementById("racePopup").style.display = "none";

  document.getElementById("question").innerText = q.text;
  const optDiv = document.getElementById("options");
  optDiv.innerHTML = "";

  q.options.forEach(opt => {
    const btn = document.createElement("button");
    btn.innerText = opt;
    btn.onclick = () => {
      socket.emit("answer", opt);
      disableOptions();
      btn.classList.add("selected-option");
    };
    optDiv.appendChild(btn);
  });

  startTimer();
});

socket.on("leaderboard", data => {
  showRacePopup(data);
});

function startTimer() {
  timeLeft = 20;
  document.getElementById("timer").innerText = `Time: ${timeLeft}s`;
  clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    timeLeft--;
    document.getElementById("timer").innerText = `Time: ${timeLeft}s`;
    if (timeLeft <= 0) clearInterval(timerInterval);
  }, 1000);
}

function disableOptions() {
  document.querySelectorAll("#options button").forEach(btn => {
    btn.disabled = true;
    if (!btn.classList.contains("selected-option")) {
      btn.classList.add("disabled-option");
    }
  });
}

function showRacePopup(data) {
  document.getElementById("questionPanel").style.display = "none";
  document.getElementById("racePopup").style.display = "flex";

  const topPlayers = data.sort((a, b) => b.totalScore - a.totalScore).slice(0, 10);
  const ctxChart = document.getElementById("raceChart").getContext("2d");
  if (chart) chart.destroy();

  const bgColors = generateUniqueColors(topPlayers.length);

  chart = new Chart(ctxChart, {
    type: 'bar',
    data: {
      labels: topPlayers.map((u, i) => {
        if (i === 0) return "1 1st";
        if (i === 1) return "2 2nd";
        if (i === 2) return "3 3rd";
        if (i === 3) return "4 4th";
        if (i === 4) return "5 5th";
        if (i === 5) return "6 6th";
        if (i === 6) return "7 7th";
        if (i === 7) return "8 8th";
        if (i === 8) return "9 9th";
        if (i === 9) return "10 10th";
        return `${i + 1}th`;
      }),
      datasets: [{
        data: topPlayers.map(u => u.totalScore),
        backgroundColor: bgColors,
        borderRadius: 10,
        barThickness: 50
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: 'y',
      animation: {
        duration: 4000,
        easing: 'easeOutCubic',
        onStart: () => { barAnimationActive = true; },
        onProgress: (animation) => {
          const chartInstance = animation.chart;
          const ctx = chartInstance.ctx;

          chartInstance.data.datasets[0].data.forEach((val, i) => {
            const meta = chartInstance.getDatasetMeta(0).data[i];
            if (!meta) return;
            const player = topPlayers[i];
            ctx.fillStyle = "#000";
            ctx.font = "20px Segoe UI";
            ctx.textBaseline = "middle";
            ctx.fillText(`${player.username}: ${player.totalScore}`, meta.x + 10, meta.y + meta.height / 2);

            const edgeX = meta.x + 5;
            const centerY = meta.y + meta.height / 2;
            for (let j = 0; j < 3; j++) {
              fireParticles.push({
                x: edgeX,
                y: centerY + (Math.random() - 0.5) * meta.height,
                radius: 2 + Math.random() * 3,
                color: randomFireColor(),
                vx: (Math.random() - 0.5) * 0.5,
                vy: -1 - Math.random() * 1.5,
                alpha: 1
              });
            }
          });
        },
        onComplete: () => { barAnimationActive = false; }
      },
      scales: {
        x: { beginAtZero: true, ticks: { color: '#fff', font: { size: 18 } } },
        y: { ticks: { color: '#fff', font: { size: 18 } }, grid: { drawTicks: false } }
      },
      plugins: { legend: { display: false } }
    }
  });

  const summaryDiv = document.getElementById("raceSummary");
  summaryDiv.innerHTML = "";
  topPlayers.forEach(u => {
    const p = document.createElement("p");
    p.innerHTML = `<img src="images/stickers/${u.sticker}" class="sticker-img-mini"> <strong>${u.username}</strong>: +${u.roundPoints} pts this round, Total: <strong>${u.totalScore}</strong>`;
    summaryDiv.appendChild(p);
  });

  setTimeout(() => {
    document.getElementById("racePopup").style.display = "none";
    document.getElementById("questionPanel").style.display = "block";
  }, 12000);
}

function randomFireColor() {
  const colors = ["#ff6b00", "#ff9900", "#ffcc00", "#ff3300"];
  return colors[Math.floor(Math.random() * colors.length)];
}

function generateUniqueColors(count) {
  const palette = ['#00c6ff', '#0072ff', '#ff6b6b', '#feca57', '#54a0ff', '#5f27cd', '#10ac84', '#ff9f43', '#ee5253', '#48dbfb'];
  return Array.from({ length: count }, (_, i) => palette[i % palette.length]);
}
