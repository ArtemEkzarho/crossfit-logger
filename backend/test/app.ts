import express from 'express';
import exerciseRoutes from '../src/routes/exercises';
import wodRoutes from '../src/routes/wods';

export const app = express();
app.use(express.json());
app.use('/api/exercises', exerciseRoutes);
app.use('/api/wods', wodRoutes);
