import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import accounts from './routes/accounts.js';
import doctors from './routes/doctors.js';
import appointments from './routes/appointments.js';
import payments from './routes/payments.js';
import admin from './routes/admin.js';

const app = express();
app.use(helmet());
// Only needed when the website and API are on different domains.
app.use(cors({ origin: process.env.WEB_ORIGIN?.split(',') ?? false }));
app.use(express.json({ limit: '50kb' }));

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api', accounts);
app.use('/api', doctors);
app.use('/api/appointments', appointments);
app.use('/api/payments', payments);
app.use('/api/admin', admin);

app.use((req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, req, res, next) => {
  const status = err.status ?? 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong on our side' : err.message });
});

export default app;
