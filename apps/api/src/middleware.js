import { auth, users } from './firebase.js';
import { ApiError } from './errors.js';

const DISABLED = 'This account has been disabled';

// FR-03: checks the Firebase ID token and loads the user's account.
export async function requireUser(req, res, next) {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (!token) throw new ApiError(401, 'Please log in to continue');

  let uid;
  try {
    ({ uid } = await auth.verifyIdToken(token));
  } catch (err) {
    if (err.code === 'auth/user-disabled') throw new ApiError(403, DISABLED);
    throw new ApiError(401, 'Your session has expired. Please log in again');
  }

  const snap = await users.doc(uid).get();
  if (!snap.exists) throw new ApiError(401, 'Account not found');
  if (snap.data().status !== 'active') throw new ApiError(403, DISABLED);
  req.user = { id: uid, ...snap.data() };
  next();
}

// FR-04, BR-07: role-based access.
export const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) throw new ApiError(403, 'You do not have access to this');
  next();
};

export function validId(req, res, next, id) {
  if (!/^[\w-]+$/.test(id)) throw new ApiError(404, 'Not found');
  next();
}
