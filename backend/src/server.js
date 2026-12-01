import 'dotenv/config';
import http from 'node:http';
import express from 'express';
import cors from 'cors';
import { Server } from 'socket.io';
import authRoutes from './routes/auth.js';
import moduleRoutes from './routes/modules.js';

const PORT = Number(process.env.PORT || 5000);
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: CORS_ORIGIN, methods: ['GET', 'POST', 'PATCH', 'DELETE'] },
});

app.use(cors({ origin: CORS_ORIGIN }));
app.use(express.json({ limit: '2mb' }));

// Attach Socket.IO instance to requests so routes can emit real-time events
app.use((req, _res, next) => {
  req.io = io;
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'greenloop-backend',
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api', moduleRoutes);

io.on('connection', (socket) => {
  socket.emit('system:welcome', {
    message: 'Connected to GreenLoop Real-Time Environmental Stream',
    timestamp: new Date().toISOString(),
  });
});

server.listen(PORT, () => {
  console.log(`GreenLoop Backend + Socket.IO running on http://localhost:${PORT}`);
});
