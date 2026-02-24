import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";

const db = new Database("app.db");

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL,
    words_read INTEGER DEFAULT 0,
    level INTEGER DEFAULT 1
  );
`);

const app = express();
app.use(express.json());

app.post("/api/users", (req, res) => {
  const { id, username } = req.body;
  const stmt = db.prepare("INSERT OR IGNORE INTO users (id, username) VALUES (?, ?)");
  stmt.run(id, username);
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
  res.json(user);
});

app.get("/api/users/:id", (req, res) => {
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.params.id);
  if (user) {
    res.json(user);
  } else {
    res.status(404).json({ error: "User not found" });
  }
});

app.post("/api/users/:id/progress", (req, res) => {
  const { words } = req.body;
  const id = req.params.id;
  
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(id) as any;
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  const newWords = user.words_read + words;
  const newLevel = Math.floor(newWords / 500) + 1; // 1 level per 500 words

  const stmt = db.prepare("UPDATE users SET words_read = ?, level = ? WHERE id = ?");
  stmt.run(newWords, newLevel, id);

  res.json({ words_read: newWords, level: newLevel });
});

app.get("/api/leaderboard", (req, res) => {
  const users = db.prepare("SELECT * FROM users ORDER BY words_read DESC LIMIT 50").all();
  res.json(users);
});

async function startServer() {
  const PORT = 3000;

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static("dist"));
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
