const http = require('http');
const { Server } = require('socket.io');
const config = require('./config');
const connectDB = require('./config/db');
const app = require('./app');
const socketService = require('./services/socketService');
const jwt = require('jsonwebtoken');

const start = async () => {
  await connectDB();

  const server = http.createServer(app);
  const io = new Server(server, {
    cors: { origin: config.clientUrls, credentials: true },
  });
  socketService.init(io);

  // Socket auth middleware: verify JWT on handshake
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.headers?.cookie?.match(/token=([^;]+)/)?.[1];
    if (!token) return next(new Error('unauthorized'));
    try {
      socket.data.user = jwt.verify(token, config.jwtSecret);
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });

  server.listen(config.port, () => {
    console.log(`EventSphere API running on http://localhost:${config.port}`);
  });
};

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
