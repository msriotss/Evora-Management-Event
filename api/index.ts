import express from 'express';
import { apiRouter } from '../src/server/api-router.ts';

const app = express();
app.use(express.json({ limit: '1mb' }));
app.use(apiRouter);

export default app;
