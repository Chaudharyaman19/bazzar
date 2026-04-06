import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import mongoSanitize from 'express-mongo-sanitize';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

import { connectDB } from './config/database';
import { initSocket } from './socket/index';
import { errorHandler, notFound } from './middleware/errorHandler';
import { rateLimiter } from './middleware/rateLimiter';

import authRoutes from './routes/auth';
import productRoutes from './routes/products';
import categoryRoutes from './routes/categories';
import orderRoutes from './routes/orders';
import cartRoutes from './routes/cart';
import storeRoutes from './routes/stores';
import reviewRoutes from './routes/reviews';
import wishlistRoutes from './routes/wishlist';
import walletRoutes from './routes/wallet';
import notificationRoutes from './routes/notifications';
import analyticsRoutes from './routes/analytics';
import adminRoutes from './routes/admin';
import superAdminRoutes from './routes/superAdmin';
import bookingRoutes from './routes/bookings';
import chatRoutes from './routes/chat';
import addressRoutes from './routes/addresses';
import uploadRoutes from './routes/upload';
import paymentRoutes from './routes/payment';

const app = express();
const server = http.createServer(app);

connectDB();
const io = initSocket(server);
app.set('io', io);

// Security
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(mongoSanitize());
app.use(rateLimiter);

// CORS
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());
app.use(compression() as any);

// Logging
if (process.env.NODE_ENV !== 'production') app.use(morgan('dev'));

// Static uploads
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Health check
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    message: 'Bazaar API is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// API Routes
const API = '/api';
app.use(`${API}/auth`, authRoutes);
app.use(`${API}/products`, productRoutes);
app.use(`${API}/categories`, categoryRoutes);
app.use(`${API}/orders`, orderRoutes);
app.use(`${API}/cart`, cartRoutes);
app.use(`${API}/stores`, storeRoutes);
app.use(`${API}/reviews`, reviewRoutes);
app.use(`${API}/wishlist`, wishlistRoutes);
app.use(`${API}/wallet`, walletRoutes);
app.use(`${API}/notifications`, notificationRoutes);
app.use(`${API}/analytics`, analyticsRoutes);
app.use(`${API}/admin`, adminRoutes);
app.use(`${API}/super-admin`, superAdminRoutes);
app.use(`${API}/bookings`, bookingRoutes);
app.use(`${API}/chat`, chatRoutes);
app.use(`${API}/addresses`, addressRoutes);
app.use(`${API}/upload`, uploadRoutes);
app.use(`${API}/payment`, paymentRoutes);

// Error handlers
app.use(notFound);
app.use(errorHandler);

const PORT = parseInt(process.env.PORT || '5000', 10);
server.listen(PORT, () => {
  console.log(`\n🚀 Bazaar API running → http://localhost:${PORT}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`❤️  Health: http://localhost:${PORT}/health\n`);
});

export { app, server };
