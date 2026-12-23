import { randomUUID } from 'node:crypto';

// Simulated payment gateway (SRS TBD-02). It never asks for card details, and
// no money moves. To use Razorpay or Stripe test mode, replace these two
// functions: createOrder() creates the provider's order, and readResult()
// verifies the provider's signature instead of trusting the browser.
export const PROVIDER = 'Simulated gateway';

export const createOrder = () => ({
  transactionId: `TXN-${randomUUID().replaceAll('-', '').slice(0, 16).toUpperCase()}`,
});

export const readResult = ({ outcome }) => (outcome === 'success' ? 'Successful' : 'Failed');
