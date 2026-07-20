import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // In-memory store for players
  const players = new Map();

  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ extended: true, limit: "50mb" }));

  // API Routes for Real-Time Sync
  app.post("/api/players", (req, res) => {
    const player = req.body;
    if (player && player.id) {
      players.set(player.id, { ...player, lastSeen: Date.now() });
    }
    res.json({ success: true });
  });

  app.get("/api/players", (req, res) => {
    const { room } = req.query;
    // Optional: Clean up stale players (not seen for > 1 minute)
    const now = Date.now();
    for (const [id, player] of players.entries()) {
      if (now - player.lastSeen > 60000) {
        players.delete(id);
      }
    }
    const allPlayers = Array.from(players.values());
    const filteredPlayers = room ? allPlayers.filter(p => p.roomCode === room) : allPlayers;
    res.json(filteredPlayers);
  });

  app.delete("/api/players/:id", (req, res) => {
    players.delete(req.params.id);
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
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
