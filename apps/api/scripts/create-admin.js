// Creates (or promotes) an administrator. Administrators cannot self-register.
//   ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run create-admin
import { auth, users } from '../src/firebase.js';

const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password, ADMIN_NAME: name = 'Administrator' } = process.env;
if (!email || !password || password.length < 8) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 8 characters).');
  process.exit(1);
}

const existing = await auth.getUserByEmail(email).catch((err) => {
  if (err.code === 'auth/user-not-found') return null;
  throw err;
});
const { uid } = existing
  ? await auth.updateUser(existing.uid, { password })
  : await auth.createUser({ email, password, displayName: name });

await users.doc(uid).set({
  role: 'admin', name, email, phone: '', status: 'active', createdAt: Date.now(),
});
console.log(`Administrator ready: ${email}`);
