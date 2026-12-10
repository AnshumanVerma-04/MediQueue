import { getIO } from '../config/socket.js';

export function emitToUser(userId, event, payload) {
  const io = getIO();
  if (!io || !userId) return;
  io.to(`user:${userId.toString()}`).emit(event, payload);
}

export function emitToDoctor(doctorId, event, payload) {
  const io = getIO();
  if (!io || !doctorId) return;
  io.to(`doctor:${doctorId.toString()}`).emit(event, payload);
}

export function emitToRoles(roles = [], event, payload) {
  const io = getIO();
  if (!io) return;
  for (const role of roles) {
    io.to(`role:${role}`).emit(event, payload);
  }
}

/**
 * Broadcasts ONLY anonymized token-level queue state to the shared doctor queue room.
 * Never includes another patient's name, MRN, phone, or medical details.
 */
export function emitDoctorQueueUpdate({
  doctorId,
  departmentId,
  queueDate,
  currentServingToken,
  doctorAvailability,
  delayMinutes,
  delayReason,
  anonymizedBoard,
}) {
  const io = getIO();
  if (!io) return;

  const payload = {
    doctorId: doctorId.toString(),
    departmentId: departmentId?.toString(),
    queueDate,
    currentServingToken: currentServingToken || null,
    doctorAvailability,
    delayMinutes: delayMinutes || 0,
    delayReason: delayReason || '',
    board: anonymizedBoard,
    updatedAt: new Date().toISOString(),
  };

  io.to(`queue:doctor:${doctorId.toString()}:${queueDate}`).emit('queue:updated', payload);
  io.to(`doctor:${doctorId.toString()}`).emit('queue:updated', payload);
  io.to('role:receptionist').emit('queue:updated', payload);
  io.to('role:admin').emit('queue:updated', payload);
  if (departmentId) {
    io.to(`queue:department:${departmentId.toString()}:${queueDate}`).emit('queue:updated', payload);
  }
}
