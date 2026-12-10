import http from 'http';
import app from './app.js';
import env from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { initSocketServer } from './config/socket.js';

let httpServer;

async function startServer() {
  try {
    await connectDatabase();
  } catch {
    console.warn('Starting Express server without an active MongoDB connection (check MONGODB_URI).');
  }

  httpServer = http.createServer(app);
  initSocketServer(httpServer);

  httpServer.listen(env.port, () => {
    console.log(`MediQueue API + Socket.IO listening on http://localhost:${env.port} (${env.nodeEnv})`);
  });
}

async function shutdown(signal) {
  console.log(`${signal} received. Shutting down MediQueue API...`);
  if (httpServer) {
    httpServer.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  } else {
    await disconnectDatabase();
    process.exit(0);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
