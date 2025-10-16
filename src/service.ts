// server.ts
import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import apiRoutes from './routes/api';
import { startEventChecker } from './cron/checkEventsCron';

dotenv.config();

const app = express();
app.use(express.json());

// Connect MongoDB with better error handling
const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/google-reminder';

const connectDB = async () => {
  try {
    await mongoose.connect(mongoUri);
    console.log('MongoDB connected successfully');
    
    // Start cron job after successful connection
    startEventChecker();
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
};

app.use('/api', apiRoutes);

const port = process.env.PORT || 4000;

// Start server after DB connection
connectDB().then(() => {
  app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
  });
});