import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("platform.db");

// Initialize DB
db.exec(`
  CREATE TABLE IF NOT EXISTS agents (
    id TEXT PRIMARY KEY,
    name TEXT,
    description TEXT,
    domain TEXT,
    instructions TEXT,
    skills TEXT,
    icon TEXT
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    agent_id TEXT,
    role TEXT,
    text TEXT,
    timestamp INTEGER
  );
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/agents", (req, res) => {
    const agents = db.prepare("SELECT * FROM agents").all();
    res.json(agents.map(a => ({ ...a, skills: JSON.parse(a.skills as string) })));
  });

  app.post("/api/agents", (req, res) => {
    const { id, name, description, domain, instructions, skills, icon } = req.body;
    db.prepare(`
      INSERT OR REPLACE INTO agents (id, name, description, domain, instructions, skills, icon)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, name, description, domain, instructions, JSON.stringify(skills), icon);
    res.json({ success: true });
  });

  app.get("/api/messages/:agentId", (req, res) => {
    const messages = db.prepare("SELECT * FROM messages WHERE agent_id = ? ORDER BY timestamp ASC").all(req.params.agentId);
    res.json(messages);
  });

  app.post("/api/messages", (req, res) => {
    const { agent_id, role, text, timestamp } = req.body;
    db.prepare(`
      INSERT INTO messages (agent_id, role, text, timestamp)
      VALUES (?, ?, ?, ?)
    `).run(agent_id, role, text, timestamp);
    res.json({ success: true });
  });

  app.delete("/api/messages/:agentId", (req, res) => {
    db.prepare("DELETE FROM messages WHERE agent_id = ?").run(req.params.agentId);
    res.json({ success: true });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
