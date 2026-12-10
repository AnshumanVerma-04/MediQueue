import { Server } from 'socket.io';
import env from './env.js';
import User from '../models/User.js';
import Doctor from '../models/Doctor.js';
import { AUTH_COOKIE_NAME, verifyToken } from '../utils/jwt.js';

let ioInstance = null;

function extractCookieToken(cookieHeader = '') {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const [rawKey, ...rest] = pair.trim().split('=');
    if (rawKey === AUTH_COOKIE_NAME) {
      return decodeURIComponent(rest.join('='));
    }
  }
  return null;
}

export function initSocketServer(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: env.allowedOrigins,
      credentials: true,
    },
  });

  // Authenticate every Socket.IO connection via JWT (cookie or handshake auth)
  ioInstance.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        extractCookieToken(socket.handshake.headers?.cookie);

      if (!token) {
        return next(new Error('Authentication required for real-time connection.'));
      }

      const decoded = verifyToken(token);
      const user = await User.findById(decoded.sub);
      if (!user || !user.isActive || user.changedPasswordAfter(decoded.iat)) {
        return next(new Error('Invalid or expired session.'));
      }

      socket.user = user;
      if (user.role === 'doctor') {
        const doc = await Doctor.findOne({ user: user._id }).select('_id department');
        socket.doctorProfile = doc;
      }

      return next();
    } catch {
      return next(new Error('Socket authentication failed.'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const userId = socket.user._id.toString();
    const role = socket.user.role;

    socket.join(`user:${userId}`);
    socket.join(`role:${role}`);

    if (role === 'doctor' && socket.doctorProfile) {
      socket.join(`doctor:${socket.doctorProfile._id.toString()}`);
    }

    // Any authenticated user can watch anonymized live queue board for a doctor/date
    socket.on('queue:subscribe_doctor', ({ doctorId, date }) => {
      if (!doctorId || !date) return;
      socket.join(`queue:doctor:${doctorId}:${date}`);
    });

    socket.on('queue:unsubscribe_doctor', ({ doctorId, date }) => {
      if (!doctorId || !date) return;
      socket.leave(`queue:doctor:${doctorId}:${date}`);
    });

    // Only authorized clinical/desk roles can subscribe to full department operational feeds
    socket.on('queue:subscribe_department', ({ departmentId, date }) => {
      if (!['receptionist', 'doctor', 'admin'].includes(role)) return;
      if (!departmentId || !date) return;
      socket.join(`queue:department:${departmentId}:${date}`);
    });
  });

  return ioInstance;
}

export function getIO() {
  return ioInstance;
}
