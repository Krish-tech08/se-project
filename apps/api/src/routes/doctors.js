import { Router } from 'express';
import { db, doctors, slotsOf } from '../firebase.js';
import { MAX_DAYS_AHEAD } from '../config.js';
import { ApiError } from '../errors.js';
import { requireRole, requireUser, validId } from '../middleware.js';
import { addDays, dateIST, slotId, toEpoch } from '../time.js';
import { dateSchema, daySlotsSchema, parse } from '../validation.js';

const router = Router();
router.param('id', validId);

const publicDoctor = (snap) => {
  const { name, specialization, qualification, experience, fee, bio } = snap.data();
  return { id: snap.id, name, specialization, qualification, experience, fee, bio };
};

const upcomingSlots = async (doctorId) => {
  const snap = await slotsOf(doctorId).where('startsAt', '>', Date.now()).orderBy('startsAt').get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

// FR-06, FR-10: only verified doctors are ever listed.
router.get('/doctors', async (req, res) => {
  let query = doctors.where('verification', '==', 'approved').where('active', '==', true);
  if (req.query.specialization) {
    query = query.where('specialization', '==', String(req.query.specialization));
  }
  const list = (await query.get()).docs.map(publicDoctor);
  res.json(list.sort((a, b) => a.name.localeCompare(b.name)));
});

// FR-11
router.get('/doctors/:id', async (req, res) => {
  const snap = await doctors.doc(req.params.id).get();
  if (!snap.exists || snap.data().verification !== 'approved' || !snap.data().active) {
    throw new ApiError(404, 'Doctor not found');
  }
  const slots = (await upcomingSlots(snap.id))
    .filter((s) => s.status === 'open')
    .map(({ id, date, time }) => ({ id, date, time }));
  res.json({ ...publicDoctor(snap), slots });
});

router.get('/doctor/slots', requireUser, requireRole('doctor'), async (req, res) => {
  const slots = await upcomingSlots(req.user.id);
  res.json(slots.map(({ id, date, time, status }) => ({ id, date, time, status })));
});

// FR-07: replaces one day's availability. Booked slots always stay.
router.put('/doctor/slots/:date', requireUser, requireRole('doctor'), async (req, res) => {
  const date = parse(dateSchema, req.params.date);
  const times = new Set(parse(daySlotsSchema, req.body).times);
  const today = dateIST();
  if (date < today || date > addDays(today, MAX_DAYS_AHEAD)) {
    throw new ApiError(400, `Choose a date within the next ${MAX_DAYS_AHEAD} days`);
  }

  const slots = slotsOf(req.user.id);
  await db.runTransaction(async (tx) => {
    const existing = await tx.get(slots.where('date', '==', date));
    const now = Date.now();
    const kept = new Set();
    for (const doc of existing.docs) {
      const slot = doc.data();
      if (slot.startsAt <= now) continue;
      if (times.has(slot.time)) kept.add(slot.time);
      else if (slot.status === 'booked') {
        throw new ApiError(409, `The ${slot.time} slot is booked and cannot be removed`);
      } else tx.delete(doc.ref);
    }
    for (const time of times) {
      const startsAt = toEpoch(date, time);
      if (kept.has(time) || startsAt <= now) continue;
      tx.set(slots.doc(slotId(date, time)), { date, time, startsAt, status: 'open' });
    }
  });
  res.json({ ok: true });
});

export default router;
