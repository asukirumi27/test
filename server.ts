import express from "express";
import { createServer as createViteServer } from "vite";
import { WebSocketServer, WebSocket } from "ws";
import http from "http";
import multer from "multer";
import { nanoid } from "nanoid";
import path from "path";
import fs from "fs";

// Storage configuration
const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + "-" + file.originalname);
  },
});

const upload = multer({ storage });

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server });

  const PORT = 3000;

  // Store active clients: ID -> WebSocket
  const clients = new Map<string, WebSocket>();

  wss.on("connection", (ws) => {
    let clientId = "";

    ws.on("message", (message) => {
      const data = JSON.parse(message.toString());

      if (data.type === "register") {
        clientId = data.id;
        clients.set(clientId, ws);
        console.log(`Client registered: ${clientId}`);
      }

      if (data.type === "ping") {
        ws.send(JSON.stringify({ type: "pong" }));
      }
    });

    ws.on("close", () => {
      if (clientId) {
        clients.delete(clientId);
        console.log(`Client disconnected: ${clientId}`);
      }
    });
  });

  app.use(express.json());

  // API: Upload file and notify recipient
  app.post("/api/send", upload.single("file"), (req, res) => {
    const { recipientId, senderId, senderName } = req.body;
    const file = req.file;

    if (!file || !recipientId) {
      return res.status(400).json({ error: "Missing file or recipient ID" });
    }

    const recipientWs = clients.get(recipientId);
    
    const fileData = {
      id: nanoid(),
      name: file.originalname,
      size: file.size,
      type: file.mimetype,
      url: `/api/download/${file.filename}`,
      senderId,
      senderName: senderName || "Anonymous Puffin",
      timestamp: Date.now(),
    };

    if (recipientWs && recipientWs.readyState === WebSocket.OPEN) {
      recipientWs.send(
        JSON.stringify({
          type: "file_received",
          file: fileData,
        })
      );
      res.json({ success: true, message: "File sent successfully!" });
    } else {
      // In a real app, we'd store this for later retrieval, 
      // but for this "real-time" requirement, we'll just return an error if they aren't online
      res.status(404).json({ error: "Recipient is not online" });
    }
  });

  // API: Download file
  app.get("/api/download/:filename", (req, res) => {
    const filePath = path.join(uploadDir, req.params.filename);
    if (fs.existsSync(filePath)) {
      res.download(filePath);
    } else {
      res.status(404).send("File not found");
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static("dist"));
    app.get("*", (req, res) => {
      res.sendFile(path.resolve("dist/index.html"));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
