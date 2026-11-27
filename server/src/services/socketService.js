let io = null;
const userSockets = new Map(); // userId -> Set<socketId>

const init = (socketIo) => {
  io = socketIo;
  io.on('connection', (socket) => {
    socket.on('authenticate', (userId) => {
      if (!userSockets.has(userId)) userSockets.set(userId, new Set());
      userSockets.get(userId).add(socket.id);
      socket.data.userId = userId;
      socket.join(`user:${userId}`);
    });
    socket.on('join-expo', (expoId) => socket.join(`expo:${expoId}`));
    socket.on('disconnect', () => {
      if (socket.data.userId) userSockets.get(socket.data.userId)?.delete(socket.id);
    });
  });
};

const emitToUser = (userId, event, payload) => {
  if (io) io.to(`user:${userId}`).emit(event, payload);
};

const emitToExpo = (expoId, event, payload) => {
  if (io) io.to(`expo:${expoId}`).emit(event, payload);
};

const getIo = () => io;

module.exports = { init, emitToUser, emitToExpo, getIo };
