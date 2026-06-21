const express = require("express");
const fs = require("fs");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

const app = express();
app.use(express.json());

const FILE_PATH = "./database.json";
const JWT_SECRET = "KUNCI_RAHASIA_ECO_TRACKER_123";

// Fungsi membaca database file JSON
const readData = () => {
  if (!fs.existsSync(FILE_PATH)) {
    fs.writeFileSync(
      FILE_PATH,
      JSON.stringify({ users: [], activities: [] }, null, 2),
    );
  }
  const data = fs.readFileSync(FILE_PATH, "utf-8");
  return JSON.parse(data);
};

// Fungsi menulis ke database file JSON
const writeData = (data) => {
  fs.writeFileSync(FILE_PATH, JSON.stringify(data, null, 2));
};

// Middleware Pengunci Keamanan API (Token Bearer)
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1]; // Mengambil token setelah kata Bearer

  if (!token)
    return res.status(401).json({ success: false, message: "Silakan login." });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err)
      return res
        .status(403)
        .json({ success: false, message: "Token salah atau kedaluwarsa." });
    req.user = user;
    next();
  });
};

// ==================== ENDPOINTS API ====================

// 1. REGISTER
app.post("/api/register", async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password)
      return res
        .status(400)
        .json({ success: false, message: "Data tidak lengkap." });

    const db = readData();
    if (db.users.find((u) => u.username === username)) {
      return res
        .status(400)
        .json({ success: false, message: "Username sudah terpakai." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    db.users.push({ username, password: hashedPassword });
    writeData(db);

    return res
      .status(201)
      .json({ success: true, message: "Akun sukses dibuat!" });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Error server saat register." });
  }
});

// 2. LOGIN
app.post("/api/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    const db = readData();
    const user = db.users.find((u) => u.username === username);

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res
        .status(400)
        .json({ success: false, message: "Username atau password salah." });
    }

    const token = jwt.sign({ username: user.username }, JWT_SECRET, {
      expiresIn: "1h",
    });
    return res
      .status(200)
      .json({ success: true, message: "Login Berhasil!", token });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Error server saat login." });
  }
});

// 3. CATAT AKTIVITAS
app.post("/api/activities", authenticateToken, (req, res) => {
  try {
    const { activityType, durationOrQty } = req.body;
    const userId = req.user.username; // Otomatis membaca dari token login

    if (!activityType || !durationOrQty || durationOrQty <= 0) {
      return res
        .status(400)
        .json({ success: false, message: "Data tidak lengkap." });
    }

    let carbonSaved = 0;
    let ecoPoints = 0;
    if (activityType === "cycling") {
      carbonSaved = durationOrQty * 150;
      ecoPoints = durationOrQty * 2;
    } else if (activityType === "reusable_bag") {
      carbonSaved = durationOrQty * 50;
      ecoPoints = durationOrQty * 10;
    } else if (activityType === "public_transport") {
      carbonSaved = durationOrQty * 100;
      ecoPoints = durationOrQty * 1.5;
    } else {
      return res
        .status(400)
        .json({ success: false, message: "Tipe aktivitas salah." });
    }

    const newRecord = {
      id: `ACT-${Date.now()}`,
      userId,
      activityType,
      durationOrQty,
      carbonSaved,
      ecoPoints: Math.round(ecoPoints),
      createdAt: new Date(),
    };

    const db = readData();
    db.activities.push(newRecord);
    writeData(db);

    return res
      .status(201)
      .json({
        success: true,
        message: "Aktivitas dicatat secara aman!",
        data: newRecord,
      });
  } catch (error) {
    return res
      .status(500)
      .json({
        success: false,
        message: "Error server saat mencatat aktivitas.",
      });
  }
});

// 4. LEADERBOARD
app.get("/api/leaderboard", (req, res) => {
  try {
    const db = readData();
    const userTotals = {};

    db.activities.forEach((log) => {
      if (!userTotals[log.userId]) userTotals[log.userId] = 0;
      userTotals[log.userId] += log.ecoPoints;
    });

    const leaderboard = Object.keys(userTotals)
      .map((userId) => ({
        userId,
        totalPoints: userTotals[userId],
      }))
      .sort((a, b) => b.totalPoints - a.totalPoints);

    return res.status(200).json({ success: true, data: leaderboard });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Error server leaderboard." });
  }
});

app.listen(3000, () =>
  console.log("Server Eco Tracker Stabil Aktif di Port 3000"),
);
