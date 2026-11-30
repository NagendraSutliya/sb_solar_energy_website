
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

import { testConnection } from './config/db.js';
import leadsRouter from './routes/leads.js';
import dealsRouter from './routes/deals.js';
import contactsRouter from './routes/contacts.js';
import tasksRouter from './routes/tasks.js';
import vendorsRouter from './routes/vendors.js';
import quotesRouter from './routes/quotes.js';
import authRouter from './routes/auth.js';
import complaintsRouter from './routes/complaints.js';
import usersRouter from './routes/users.js';
import newsRouter from './routes/news.js';
import uploadRouter from './routes/upload.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '.env') });

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
  origin: true,
  credentials: true,
}));
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Serve uploaded media files statically
const uploadsDir = path.resolve(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

// Health Check Route
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'SB Solar Energy Backend API',
    database: 'MySQL',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/leads', leadsRouter);
app.use('/api/deals', dealsRouter);
app.use('/api/contacts', contactsRouter);
app.use('/api/tasks', tasksRouter);
app.use('/api/vendors', vendorsRouter);
app.use('/api/quotes', quotesRouter);
app.use('/api/auth', authRouter);
app.use('/api/complaints', complaintsRouter);
app.use('/api/users', usersRouter);
app.use('/api/news', newsRouter);
app.use('/api/upload', uploadRouter);

// Serve frontend static build in production (MilesWeb / Node hosting)
const frontendDistPath = path.resolve(__dirname, '../frontend/dist');
const rootDistPath = path.resolve(__dirname, '../dist');
const distPath = fs.existsSync(frontendDistPath) ? frontendDistPath : (fs.existsSync(rootDistPath) ? rootDistPath : null);

if (distPath) {
  app.use(express.static(distPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      return next();
    }
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

// 404 Route handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `API route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('[SERVER ERROR]', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
});

// Start Server & Test Database Connection
app.listen(PORT, '0.0.0.0', async () => {
  console.log(`\n=================================================`);
  console.log(`  SB Solar Energy Backend running on port ${PORT}`);
  console.log(`  Health Check: http://localhost:${PORT}/api/health`);
  console.log(`=================================================\n`);
  
  await testConnection();
});

// Local MySQL db connected
export default app;

