// Entry point for local development and ordinary Node hosts.
import app from './app.js';

const port = process.env.PORT ?? 5055;
app.listen(port, (err) => {
  if (err) throw err; // for example, the port is already in use
  console.log(`API running on http://localhost:${port}/api`);
});
