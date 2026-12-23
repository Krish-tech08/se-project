import { Router } from 'express';
import { auth, db, doctors, users } from '../firebase.js';
import { ApiError } from '../errors.js';
import { requireUser } from '../middleware.js';
import {
  adminProfileSchema, doctorProfileSchema, parse, patientProfileSchema, registerSchema,
} from '../validation.js';

const router = Router();

// FR-01, FR-02, BR-01. Firebase Auth hashes the password (NFR-05); we never store it.
router.post('/auth/register', async (req, res) => {
  const { role, name, phone, email, password, ...professional } = parse(registerSchema, req.body);

  let uid;
  try {
    ({ uid } = await auth.createUser({ email, password, displayName: name }));
  } catch (err) {
    if (err.code === 'auth/email-already-exists') {
      throw new ApiError(409, 'An account with this email already exists');
    }
    throw err;
  }

  try {
    const createdAt = Date.now();
    const batch = db.batch();
    batch.set(users.doc(uid), { role, name, phone, email, status: 'active', createdAt });
    if (role === 'doctor') {
      batch.set(doctors.doc(uid), {
        name, ...professional, verification: 'pending', active: true, createdAt,
      });
    }
    await batch.commit();
  } catch (err) {
    await auth.deleteUser(uid); // don't leave a login without a profile
    throw err;
  }
  res.status(201).json({ id: uid, role });
});

router.get('/me', requireUser, async (req, res) => {
  const { user } = req;
  if (user.role === 'doctor') user.doctor = (await doctors.doc(user.id).get()).data();
  res.json(user);
});

// FR-05, FR-09
router.patch('/me', requireUser, async (req, res) => {
  const { id, role } = req.user;
  if (role !== 'doctor') {
    const schema = role === 'patient' ? patientProfileSchema : adminProfileSchema;
    await users.doc(id).update(parse(schema, req.body));
    return res.json({ ok: true });
  }

  const { name, phone, ...professional } = parse(doctorProfileSchema, req.body);
  await db.runTransaction(async (tx) => {
    const current = (await tx.get(doctors.doc(id))).data();
    tx.update(users.doc(id), { name, phone });
    tx.update(doctors.doc(id), {
      name,
      ...professional,
      // Editing a rejected profile sends it back to the administrator.
      verification: current.verification === 'rejected' ? 'pending' : current.verification,
    });
  });
  res.json({ ok: true });
});

export default router;
