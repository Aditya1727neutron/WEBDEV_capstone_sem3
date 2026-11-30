import http from 'http';
import app from './src/app.js';
import { connectDB } from './src/config/db.js';
import env from './src/config/env.js';
import { startCronJobs, stopCronJobs } from './src/jobs/reminderJob.js';
import { getDoctorQueueSnapshot } from './src/services/queueService.js';
import { initSocketServer } from './src/sockets/queueSocket.js';

async function startServer() {
  await connectDB();

  const httpServer = http.createServer(app);
  initSocketServer(httpServer, getDoctorQueueSnapshot);
  startCronJobs();

  httpServer.listen(env.port, () => {
    console.log(`ClinicQ Server running on http://localhost:${env.port}`);
    console.log(`Swagger Docs available at http://localhost:${env.port}/api/docs`);
  });

  const shutdown = () => {
    stopCronJobs();
    httpServer.close(() => process.exit(0));
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start ClinicQ server:', err);
  process.exit(1);
});
