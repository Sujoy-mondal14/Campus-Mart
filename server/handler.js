require('dotenv').config();
const express = require('express');
const serverless = require('serverless-http');
const cors = require('cors');
const helmet = require('helmet');
const connectDB = require('./db');
const apiRoutes = require('./routes/api');

const app = express();

const corsOptions = {
  origin: process.env.CLIENT_URL,
  allowedHeaders: ['Content-Type', 'Authorization'],
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  credentials: true,
};
const corsMiddleware = cors(corsOptions);

app.use(helmet());
// Mitigation 8: Skip Express CORS when HTTP API Gateway handles CORS to prevent duplicate headers
app.use((req, res, next) => (req.isHttpApi ? next() : corsMiddleware(req, res, next)));
app.use(express.json({ limit: '1mb' }));

app.get('/health', (_req, res) => res.json({ ok: true }));
app.use('/api', apiRoutes);

app.use((err, _req, res, _next) => {
  const status = err.statusCode || err.status || 500;
  res.status(status).json({ error: err.message || 'Internal Server Error' });
});

const sls = serverless(app, {
  request(req, event) {
    req.isHttpApi = Boolean(event?.requestContext?.http);
  },
});

module.exports.app = app;
module.exports.handler = async (event, context) => {
  // Mitigation 2: Do not wait for Mongo pool sockets before returning Lambda response
  context.callbackWaitsForEmptyEventLoop = false;
  await connectDB();
  return sls(event, context);
};
