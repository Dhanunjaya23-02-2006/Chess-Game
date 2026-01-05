const express = require("express");
const socketio = require("socket.io");
const http = require("http");
const { Chess } = require("chess.js");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = socketio(server);
const chess = new Chess();

app.set("view engine", "ejs");
app.use(express.static(path.join(__dirname, "public")));

let players = {
  w: null,
  b: null,
};

app.get("/", (req, res) => {
  res.render("index", { title: "Online Chess Game" });
});

io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);

  // Assign roles
  if (!players.w) {
    players.w = socket.id;
    socket.emit("playerRole", "w");
  } else if (!players.b) {
    players.b = socket.id;
    socket.emit("playerRole", "b");
  } else {
    socket.emit("spectatorRole");
  }

  // Send current board
  socket.emit("boardState", chess.fen());

  socket.on("move", (move) => {
    try {
      // Turn validation
      if (chess.turn() === "w" && socket.id !== players.w) return;
      if (chess.turn() === "b" && socket.id !== players.b) return;

      const result = chess.move(move);

      if (result) {
        io.emit("move", move); // broadcast move
      }
    } catch (err) {
      console.error("Move error:", err);
    }
  });

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);

    if (socket.id === players.w) players.w = null;
    if (socket.id === players.b) players.b = null;
  });
});

server.listen(3000, () => {
  console.log("Server running on port 3000");
});
