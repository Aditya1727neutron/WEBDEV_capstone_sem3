import { Server } from 'socket.io';
import env from '../config/env.js';
import { getClinicNow } from '../utils/dateUtils.js';

let ioInstance = null;

export function getQueueRoomName(doctorId, dateStr) {
  return `doctor:${doctorId}:${dateStr}`;
}

export function initSocketServer(httpServer, getQueueSnapshotFn) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: env.clientUrl.split(',').map((s) => s.trim()),
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      credentials: true,
    },
  });

  ioInstance.on('connection', (socket) => {
    socket.on('joinDoctorQueue', async ({ doctorId, date } = {}) => {
      if (!doctorId) return;
      const dateStr = date || getClinicNow().dateStr;
      const room = getQueueRoomName(doctorId, dateStr);
      await socket.join(room);

      if (typeof getQueueSnapshotFn === 'function') {
        try {
          const snapshot = await getQueueSnapshotFn(doctorId, dateStr);
          socket.emit('queueUpdated', snapshot);
        } catch (err) {
          socket.emit('queueError', { message: err.message });
        }
      }
    });

    socket.on('leaveDoctorQueue', async ({ doctorId, date } = {}) => {
      if (!doctorId) return;
      const dateStr = date || getClinicNow().dateStr;
      const room = getQueueRoomName(doctorId, dateStr);
      await socket.leave(room);
    });
  });

  return ioInstance;
}

export function getIO() {
  return ioInstance;
}

export function emitToQueueRoom(doctorId, dateStr, event, payload) {
  if (!ioInstance) return;
  const room = getQueueRoomName(doctorId, dateStr);
  ioInstance.to(room).emit(event, payload);
}
