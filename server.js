const express = require("express");
const http = require("http");
const socketIo = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

app.use(express.static("public"));

const ADMIN_PASSWORD = "secret123";

let users = {};
let currentQuestion = null;
let startTime = null;
let questionIndex = 0;

const questions = [
  {
    text: "1. What does the 'A' in the CIA triad represent?",
    options: ["Authorization", "Authentication", "Availability", "Access"],
    answer: "Availability"
  },
  {
    text: "2. Which part of the CIA triad ensures data hasn’t been altered?",
    options: ["Integrity", "Confidentiality", "Accessibility", "Validation"],
    answer: "Integrity"
  },
  {
    text: "3. Which is a direct violation of confidentiality?",
    options: ["Eavesdropping", "File deletion", "Overwriting logs", "Downtime"],
    answer: "Eavesdropping"
  },
  {
    text: "4. Which threat impacts **Availability** the most?",
    options: ["DDoS attack", "Phishing", "Keylogging", "Privilege Escalation"],
    answer: "DDoS attack"
  },
  {
    text: "5. In AAA, which part checks **what** a user can access?",
    options: ["Authentication", "Authorization", "Accounting", "Audit"],
    answer: "Authorization"
  },
  {
    text: "6. Which AAA principle records user activity?",
    options: ["Authorization", "Audit", "Accounting", "Access Control"],
    answer: "Accounting"
  },
  {
    text: "7. Which scenario violates least privilege?",
    options: ["Intern accessing payroll data", "Admin reading logs", "User editing profile", "Guest browsing news"],
    answer: "Intern accessing payroll data"
  },
  {
    text: "8. What type of access control model is **least privilege** based on?",
    options: ["Discretionary Access Control", "Mandatory Access Control", "Role-Based Access Control", "Identity-Based Access Control"],
    answer: "Role-Based Access Control"
  },
  {
    text: "9. Which is the safest VPN protocol among these?",
    options: ["PPTP", "L2TP/IPSec", "OpenVPN", "Telnet"],
    answer: "OpenVPN"
  },
  {
    text: "10. A VPN primarily provides which two of the CIA triad?",
    options: ["Confidentiality & Integrity", "Availability & Access", "Confidentiality & Availability", "Authentication & Authorization"],
    answer: "Confidentiality & Integrity"
  },
  {
    text: "11. Which of the following tools is most commonly used for VPN cracking?",
    options: ["Hydra", "Ettercap", "IKECrack", "Burp Suite"],
    answer: "IKECrack"
  },
  {
    text: "12. During pentesting, which phase involves **gaining initial access**?",
    options: ["Reconnaissance", "Weaponization", "Exploitation", "Post-exploitation"],
    answer: "Exploitation"
  },
  {
    text: "13. In penetration testing, what is the main goal of privilege escalation?",
    options: ["Crashing the system", "Obtaining admin access", "Gathering emails", "Scanning ports"],
    answer: "Obtaining admin access"
  },
  {
    text: "14. Which tool is commonly used for **enumeration**?",
    options: ["Nmap", "Gobuster", "Enum4linux", "Wireshark"],
    answer: "Enum4linux"
  },
  {
    text: "15. Which is an example of **active reconnaissance**?",
    options: ["Ping sweep", "Whois lookup", "Google dorking", "Social media stalking"],
    answer: "Ping sweep"
  },
  {
    text: "16. Which attack involves impersonating an IT support technician?",
    options: ["Phishing", "Pretexting", "Baiting", "Vishing"],
    answer: "Pretexting"
  },
  {
    text: "17. A USB dropped in a parking lot to trick someone into plugging it in is what type of attack?",
    options: ["Phishing", "Tailgating", "Baiting", "Dumpster diving"],
    answer: "Baiting"
  },
  {
    text: "18. What is the **most effective** way to stop tailgating?",
    options: ["Security awareness", "Mantraps", "CCTV", "ID badges"],
    answer: "Mantraps"
  },
  {
    text: "19. In networking, what layer does the IP protocol operate in?",
    options: ["Data Link", "Transport", "Network", "Application"],
    answer: "Network"
  },
  {
    text: "20. Which protocol is **connection-oriented**?",
    options: ["UDP", "TCP", "ICMP", "ARP"],
    answer: "TCP"
  },
  {
    text: "21. Which address class supports **16 million hosts**?",
    options: ["Class A", "Class B", "Class C", "Class D"],
    answer: "Class A"
  },
  {
    text: "22. What is the purpose of **NAT** in a network?",
    options: ["Change MAC addresses", "Forward DNS", "Translate private IPs to public", "Secure VLANs"],
    answer: "Translate private IPs to public"
  },
  {
    text: "23. What does VPN **tunneling** mean?",
    options: ["Encrypting only DNS traffic", "Routing through the firewall", "Encapsulating packets in another protocol", "Accessing blocked websites"],
    answer: "Encapsulating packets in another protocol"
  },
  {
    text: "24. Which attack could expose VPN credentials over an insecure Wi-Fi?",
    options: ["MITM", "DoS", "SQL Injection", "Ransomware"],
    answer: "MITM"
  },
  {
    text: "25. Which tool captures network traffic in **plain text**?",
    options: ["Nmap", "Nikto", "Wireshark", "Metasploit"],
    answer: "Wireshark"
  },
  {
    text: "26. Which is a **non-technical** form of social engineering?",
    options: ["Pretexting", "Sniffing", "Buffer overflow", "MITM"],
    answer: "Pretexting"
  },
  {
    text: "27. Which of the following best describes the purpose of **AAA**?",
    options: ["Encrypt communication", "Filter traffic", "Control access and track usage", "Block malware"],
    answer: "Control access and track usage"
  },
  {
    text: "28. Which is the **most common** first step in a social engineering attack?",
    options: ["Reconnaissance", "Privilege escalation", "VPN access", "Hash cracking"],
    answer: "Reconnaissance"
  },
  {
    text: "29. Which technique helps protect **integrity** of transmitted data?",
    options: ["Hashing", "VPN", "Encoding", "Compression"],
    answer: "Hashing"
  },
  {
    text: "30. Which is the best way to enforce least privilege in an organization?",
    options: ["Assign all users as admins", "Give temporary elevated roles", "Use shared credentials", "Turn off firewalls"],
    answer: "Give temporary elevated roles"
  }
];



// On client connect
io.on("connection", (socket) => {
  console.log(`User connected: ${socket.id}`);

  // Handle registration
  socket.on("register", (data) => {
    users[socket.id] = {
      username: data.username,
      sticker: data.sticker,
      score: 0,
      roundPoints: 0,
      hasAnswered: false
    };
    console.log(`Registered: ${data.username} (${data.sticker})`);

    io.emit("lobbyUpdate", getLobbyStickers());
  });

  // Handle answer
  socket.on("answer", (answer) => {
    const user = users[socket.id];
    if (!currentQuestion || !user || user.hasAnswered) return;

    user.hasAnswered = true;

    if (answer === currentQuestion.answer) {
      const timeTaken = (Date.now() - startTime) / 1000;
      const timeLeft = Math.max(0, 20 - timeTaken);
      const points = Math.floor((timeLeft / 20) * 5000);
      user.roundPoints = points;
      user.score += points;
    } else {
      user.roundPoints = 0;
    }
  });

  // Admin starts next question
  socket.on("startNextQuestion", (password) => {
    if (password !== ADMIN_PASSWORD) {
      socket.emit("errorMsg", "Unauthorized: Invalid admin password");
      return;
    }

    if (questionIndex >= questions.length) {
      socket.emit("errorMsg", "No more questions left");
      return;
    }

    currentQuestion = questions[questionIndex];
    startTime = Date.now();

    Object.values(users).forEach(u => {
      u.hasAnswered = false;
      u.roundPoints = 0;
    });

    io.emit("hideLobby");
    io.emit("newQuestion", {
      text: currentQuestion.text,
      options: currentQuestion.options
    });

    setTimeout(() => {
      currentQuestion = null;
      io.emit("leaderboard", getTopPlayers());
    }, 20000);

    questionIndex++;
  });

  // On disconnect
  socket.on("disconnect", () => {
    console.log(`User disconnected: ${socket.id}`);
    delete users[socket.id];
    io.emit("lobbyUpdate", getLobbyStickers());
  });
});

// Helper: Get current lobby stickers
function getLobbyStickers() {
  return Object.values(users).map(user => ({
    username: user.username,
    sticker: user.sticker
  }));
}

// Helper: Get top players
function getTopPlayers() {
  return Object.values(users)
    .sort((a, b) => b.score - a.score)
    .map((user, index) => ({
      rank: index + 1,
      username: user.username,
      sticker: user.sticker,
      totalScore: user.score,
      roundPoints: user.roundPoints
    }));
}

// Start server
server.listen(9137, () => {
  console.log("Server running at http://localhost:9137");
});
