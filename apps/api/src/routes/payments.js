import { Router } from 'express';
import { appointments, db, payments } from '../firebase.js';
import { ApiError } from '../errors.js';
import { readResult } from '../gateway.js';
import { requireRole, requireUser, validId } from '../middleware.js';
import { parse, settleSchema } from '../validation.js';
import { canPay } from './appointments.js';

const router = Router();
router.use(requireUser);
router.param('id', validId);

// FR-24
router.get('/', requireRole('patient', 'admin'), async (req, res) => {
  const query = req.user.role === 'admin' ? payments : payments.where('patientId', '==', req.user.id);
  const list = (await query.get()).docs.map((d) => ({ id: d.id, ...d.data() }));
  res.json(list.sort((a, b) => b.createdAt - a.createdAt));
});

// FR-22, FR-23, BR-04: a successful payment confirms the appointment; a failed one never does.
router.post('/:id/settle', requireRole('patient'), async (req, res) => {
  const result = readResult(parse(settleSchema, req.body));
  const ref = payments.doc(req.params.id);

  const status = await db.runTransaction(async (tx) => {
    const payment = (await tx.get(ref)).data();
    if (payment?.patientId !== req.user.id) throw new ApiError(404, 'Payment not found');
    if (payment.status !== 'Pending') throw new ApiError(409, 'This payment is already finished');

    const appointmentRef = appointments.doc(payment.appointmentId);
    const appointment = (await tx.get(appointmentRef)).data();
    // Cancelled, rejected, already paid, or replaced by a newer attempt: never charge for it.
    if (!canPay(appointment) || appointment.paymentId !== ref.id) {
      tx.update(ref, { status: 'Failed' });
      return 'Failed';
    }
    tx.update(ref, { status: result, settledAt: Date.now() });
    tx.update(appointmentRef, {
      paymentStatus: result,
      ...(result === 'Successful' && { status: 'Confirmed' }),
    });
    return result;
  });
  res.json({ status });
});

export default router;
