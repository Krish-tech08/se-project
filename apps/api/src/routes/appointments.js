import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import { appointments, db, doctors, payments, slotsOf } from '../firebase.js';
import { CANCEL_CUTOFF_HOURS } from '../config.js';
import { ApiError } from '../errors.js';
import { createOrder, PROVIDER } from '../gateway.js';
import { requireRole, requireUser, validId } from '../middleware.js';
import { dateIST } from '../time.js';
import { bookingSchema, parse } from '../validation.js';

const router = Router();
router.use(requireUser);
router.param('id', validId);

// The rules for each action live here, and the website shows buttons from the same answers.
const can = {
  accept: (a) => a.status === 'Pending' && !a.accepted && a.startsAt > Date.now(),
  // A doctor can also release a slot the patient never paid for.
  reject: (a) => a.status === 'Pending',
  pay: (a) => a.status === 'Pending' && a.accepted && a.startsAt > Date.now(),
  cancel: (a) =>
    a.status === 'Pending' ||
    (a.status === 'Confirmed' && a.startsAt - Date.now() >= CANCEL_CUTOFF_HOURS * 3600000),
  complete: (a) => a.status === 'Confirmed' && a.date <= dateIST(),
};
export const canPay = can.pay;

const actionsFor = {
  patient: ['pay', 'cancel'],
  doctor: ['accept', 'reject', 'complete'],
  admin: [],
};

const present = (snap, role) => {
  const a = snap.data();
  return {
    id: snap.id,
    ...a,
    expired: a.status === 'Pending' && a.startsAt <= Date.now(),
    actions: actionsFor[role].filter((action) => can[action](a)),
  };
};

// FR-19, FR-28: patients and doctors see their own records, the administrator sees all.
router.get('/', async (req, res) => {
  const { id, role } = req.user;
  const query = role === 'admin' ? appointments : appointments.where(`${role}Id`, '==', id);
  const list = (await query.get()).docs.map((d) => present(d, role));
  res.json(list.sort((a, b) => b.startsAt - a.startsAt));
});

// FR-12, FR-13, FR-14. The transaction means two patients can never get the same slot.
router.post('/', requireRole('patient'), async (req, res) => {
  const { doctorId, slotId, reason } = parse(bookingSchema, req.body);
  const slotRef = slotsOf(doctorId).doc(slotId);
  const ref = appointments.doc(`APT-${randomBytes(5).toString('hex').toUpperCase()}`);

  await db.runTransaction(async (tx) => {
    const [doctorSnap, slotSnap] = await tx.getAll(doctors.doc(doctorId), slotRef);
    const doctor = doctorSnap.data();
    const slot = slotSnap.data();
    if (doctor?.verification !== 'approved' || !doctor.active) {
      throw new ApiError(404, 'This doctor is not taking bookings');
    }
    if (slot?.status !== 'open' || slot.startsAt <= Date.now()) {
      throw new ApiError(409, 'That slot has just been taken. Please choose another');
    }
    tx.update(slotRef, { status: 'booked', appointmentId: ref.id });
    tx.create(ref, {
      patientId: req.user.id,
      patientName: req.user.name,
      doctorId,
      doctorName: doctor.name,
      specialization: doctor.specialization,
      fee: doctor.fee,
      slotId,
      date: slot.date,
      time: slot.time,
      startsAt: slot.startsAt,
      reason,
      status: 'Pending',
      accepted: false,
      paymentStatus: 'Pending',
      createdAt: Date.now(),
    });
  });
  res.status(201).json({ id: ref.id });
});

// Loads an appointment in a transaction, checks who owns it and that the action is allowed.
const act = (action, role, blockedMessage, apply) => [
  requireRole(role),
  async (req, res) => {
    const ref = appointments.doc(req.params.id);
    const result = await db.runTransaction(async (tx) => {
      const appointment = (await tx.get(ref)).data();
      if (appointment?.[`${role}Id`] !== req.user.id) throw new ApiError(404, 'Appointment not found');
      if (!can[action](appointment)) throw new ApiError(409, blockedMessage);
      return apply(tx, ref, appointment);
    });
    res.json(result ?? { ok: true });
  },
];

const releaseSlot = (tx, a) =>
  tx.update(slotsOf(a.doctorId).doc(a.slotId), { status: 'open', appointmentId: null });

// FR-15
router.post('/:id/accept', act('accept', 'doctor', 'This request can no longer be accepted',
  (tx, ref) => { tx.update(ref, { accepted: true }); }));

router.post('/:id/reject', act('reject', 'doctor', 'This request can no longer be rejected',
  (tx, ref, a) => {
    tx.update(ref, { status: 'Rejected' });
    releaseSlot(tx, a);
  }));

// FR-16, BR-05
router.post('/:id/cancel', act('cancel', 'patient',
  `Confirmed appointments can be cancelled up to ${CANCEL_CUTOFF_HOURS} hours before they start`,
  (tx, ref, a) => {
    tx.update(ref, { status: 'Cancelled' });
    releaseSlot(tx, a);
    if (a.paymentStatus === 'Successful') tx.update(payments.doc(a.paymentId), { refundDue: true });
  }));

// FR-17, BR-06
router.post('/:id/complete', act('complete', 'doctor',
  'Only a confirmed appointment can be completed, on or after its date',
  (tx, ref) => { tx.update(ref, { status: 'Completed' }); }));

// FR-20, FR-21: starts a payment and records its unique transaction ID.
router.post('/:id/pay', act('pay', 'patient', 'This appointment cannot be paid for right now',
  (tx, ref, a) => {
    const { transactionId } = createOrder();
    tx.create(payments.doc(transactionId), {
      appointmentId: ref.id,
      patientId: a.patientId,
      patientName: a.patientName,
      doctorId: a.doctorId,
      doctorName: a.doctorName,
      amount: a.fee,
      provider: PROVIDER,
      status: 'Pending',
      refundDue: false,
      createdAt: Date.now(),
    });
    tx.update(ref, { paymentStatus: 'Pending', paymentId: transactionId });
    return { transactionId, amount: a.fee };
  }));

export default router;
