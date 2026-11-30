const { Server } = require('socket.io');
const authMiddleware = require('../middleware/auth');

let io = null;

// Checks the token with YOUR auth middleware, so the secret stays in one place.
// Resolves with the decoded token, or null if it is missing, wrong or expired.
function checkToken(token) {
  return new Promise((resolve) => {
    const req = { headers: { authorization: `Bearer ${token}` } };
    const res = {
      status() {
        return this;
      },
      json() {
        resolve(null);
        return this;
      },
    };
    authMiddleware(req, res, () => resolve(req.user || null));
  });
}

function userIdOf(user) {
  const key = Object.keys(user || {}).find((k) => /^(user_?id|id|_id)$/i.test(k));
  return key ? String(user[key]) : null;
}

function initSocket(httpServer) {
  io = new Server(httpServer, {
    // set CLIENT_ORIGIN in .env (for example http://localhost:5173) to allow only your site
    cors: { origin: process.env.CLIENT_ORIGIN ? process.env.CLIENT_ORIGIN.split(',') : true },
  });

  // nobody connects without a valid login token
  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token;
    const id = userIdOf(token ? await checkToken(token) : null);
    if (!id) return next(new Error('unauthorized'));
    socket.data.userId = id;
    return next();
  });

  // every person gets a private room, so one person with two tabs (or a phone) gets it on all of them
  io.on('connection', (socket) => {
    socket.join(`user:${socket.data.userId}`);
  });

  return io;
}

// Tell these people that something happened. Does nothing if the socket server is not running
// (for example while testing), the REST routes still work.
function emitToUsers(userIds, event, payload) {
  if (!io) return;
  for (const id of new Set(userIds.map(String))) io.to(`user:${id}`).emit(event, payload);
}

module.exports = { initSocket, emitToUsers };
