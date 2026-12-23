import { Router } from 'express';
import { auth, db, doctors, users } from '../firebase.js';
import { ApiError } from '../errors.js';
import { requireRole, requireUser, validId } from '../middleware.js';
import { parse, statusSchema, verificationSchema } from '../validation.js';

const router = Router();
router.use(requireUser, requireRole('admin'));
router.param('id', validId);

// FR-26
router.get('/users', async (req, res) => {
  const [userSnap, doctorSnap] = await Promise.all([users.get(), doctors.get()]);
  const profiles = new Map(doctorSnap.docs.map((d) => [d.id, d.data()]));
  const list = userSnap.docs
    .map((d) => ({ id: d.id, ...d.data(), doctor: profiles.get(d.id) }))
    .filter((u) => u.role !== 'admin');
  res.json(list.sort((a, b) => b.createdAt - a.createdAt));
});

// FR-27
router.patch('/doctors/:id/verification', async (req, res) => {
  const { verification } = parse(verificationSchema, req.body);
  const ref = doctors.doc(req.params.id);
  if (!(await ref.get()).exists) throw new ApiError(404, 'Doctor not found');
  await ref.update({ verification });
  res.json({ ok: true });
});

// FR-28
router.patch('/users/:id/status', async (req, res) => {
  const { status } = parse(statusSchema, req.body);
  const user = (await users.doc(req.params.id).get()).data();
  if (!user || user.role === 'admin') throw new ApiError(404, 'User not found');

  const batch = db.batch();
  batch.update(users.doc(req.params.id), { status });
  if (user.role === 'doctor') batch.update(doctors.doc(req.params.id), { active: status === 'active' });
  await batch.commit();
  await auth.updateUser(req.params.id, { disabled: status === 'disabled' });
  res.json({ ok: true });
});

export default router;
