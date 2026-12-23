// Runs against the Firebase emulators: `npm test` from the project root.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import app from '../src/app.js';
import { auth, doctors, slotsOf, users } from '../src/firebase.js';
import { addDays, dateIST, slotId, toEpoch } from '../src/time.js';

if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Run these tests with `npm test` from the root.');

const run = Date.now();
const tomorrow = addDays(dateIST(), 1);
let server, base, admin, alice, bob, drA, drB;

async function call(who, method, path, body) {
  const res = await fetch(`${base}/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(who && { Authorization: `Bearer ${who.token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

async function login(email) {
  const res = await fetch(
    `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=x`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: 'password1', returnSecureToken: true }) },
  );
  const { idToken, localId } = await res.json();
  return { token: idToken, id: localId };
}

const details = (role, key) => ({
  role, name: `Test ${key}`, phone: '9876543210', email: `${key}-${run}@test.example`, password: 'password1',
  ...(role === 'doctor' && { specialization: 'Cardiology', qualification: 'MBBS', experience: 5, fee: 500 }),
});

async function register(role, key) {
  const res = await call(null, 'POST', '/auth/register', details(role, key));
  assert.equal(res.status, 201, res.body.error);
  return login(`${key}-${run}@test.example`);
}

const book = (who, time, doctor = drA) =>
  call(who, 'POST', '/appointments', { doctorId: doctor.id, slotId: slotId(tomorrow, time), reason: 'Check-up' });

async function pay(who, id, outcome) {
  const started = await call(who, 'POST', `/appointments/${id}/pay`);
  assert.equal(started.status, 200, started.body.error);
  return call(who, 'POST', `/payments/${started.body.transactionId}/settle`, { outcome });
}

const find = async (who, id) => (await call(who, 'GET', '/appointments')).body.find((a) => a.id === id);

before(async () => {
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
  [alice, bob, drA, drB] = [
    await register('patient', 'alice'), await register('patient', 'bob'),
    await register('doctor', 'dra'), await register('doctor', 'drb'),
  ];
  const { uid } = await auth.createUser({ email: `admin-${run}@test.example`, password: 'password1' });
  await users.doc(uid).set({ role: 'admin', name: 'Admin', status: 'active', createdAt: run });
  admin = await login(`admin-${run}@test.example`);
});
after(() => server.close());

test('registration: duplicate email, bad input and admin self-registration are refused', async () => {
  assert.equal((await call(null, 'POST', '/auth/register', details('patient', 'alice'))).status, 409);
  assert.equal((await call(null, 'POST', '/auth/register', { ...details('patient', 'x'), phone: '12' })).status, 400);
  assert.equal((await call(null, 'POST', '/auth/register', { ...details('patient', 'y'), role: 'admin' })).status, 400);
});

test('roles: protected routes need a login and the right role', async () => {
  assert.equal((await call(null, 'GET', '/appointments')).status, 401);
  assert.equal((await call(alice, 'GET', '/admin/users')).status, 403);
  assert.equal((await call(alice, 'PUT', `/doctor/slots/${tomorrow}`, { times: ['09:00'] })).status, 403);
  assert.equal((await call(drA, 'GET', '/payments')).status, 403);
});

test('verification: a doctor is hidden and not bookable until approved', async () => {
  const slots = await call(drA, 'PUT', `/doctor/slots/${tomorrow}`, { times: ['09:00', '09:30', '10:00', '10:30', '11:00'] });
  assert.equal(slots.status, 200, slots.body.error);
  assert.equal((await call(null, 'GET', `/doctors/${drA.id}`)).status, 404);
  assert.equal((await book(alice, '09:00')).status, 404);

  assert.equal((await call(admin, 'PATCH', `/admin/doctors/${drA.id}/verification`, { verification: 'approved' })).status, 200);
  const listed = await call(null, 'GET', '/doctors?specialization=Cardiology');
  assert.ok(listed.body.some((d) => d.id === drA.id));
  assert.ok(!listed.body.some((d) => d.id === drB.id));
  assert.equal((await call(null, 'GET', `/doctors/${drA.id}`)).body.slots.length, 5);
});

test('double booking: of two simultaneous requests exactly one wins', async () => {
  const results = await Promise.all([book(alice, '09:00'), book(bob, '09:00')]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
  assert.equal((await call(drA, 'PUT', `/doctor/slots/${tomorrow}`, { times: ['09:30'] })).status, 409);
});

test('payment: needs acceptance, failure does not confirm, success does', async () => {
  const { id } = (await book(alice, '09:30')).body;
  assert.equal((await call(alice, 'POST', `/appointments/${id}/pay`)).status, 409);
  assert.equal((await call(drB, 'POST', `/appointments/${id}/accept`)).status, 404);
  assert.equal((await call(drA, 'POST', `/appointments/${id}/accept`)).status, 200);
  assert.equal((await call(bob, 'POST', `/appointments/${id}/pay`)).status, 404);

  assert.equal((await pay(alice, id, 'failure')).body.status, 'Failed');
  assert.equal((await find(alice, id)).status, 'Pending');
  assert.equal((await find(alice, id)).paymentStatus, 'Failed');

  assert.equal((await pay(alice, id, 'success')).body.status, 'Successful');
  assert.equal((await find(alice, id)).status, 'Confirmed');
  assert.equal((await call(alice, 'POST', `/appointments/${id}/pay`)).status, 409);
  assert.equal((await call(drA, 'POST', `/appointments/${id}/complete`)).status, 409, 'not before its date');

  assert.equal((await call(alice, 'POST', `/appointments/${id}/cancel`)).status, 200);
  const payment = (await call(alice, 'GET', '/payments')).body.find((p) => p.appointmentId === id && p.status === 'Successful');
  assert.equal(payment.refundDue, true);
  assert.equal((await book(bob, '09:30')).status, 201, 'the slot is free again');
});

test('payment: cannot succeed after the appointment is cancelled', async () => {
  const { id } = (await book(alice, '10:00')).body;
  await call(drA, 'POST', `/appointments/${id}/accept`);
  const { transactionId } = (await call(alice, 'POST', `/appointments/${id}/pay`)).body;
  await call(alice, 'POST', `/appointments/${id}/cancel`);
  assert.equal((await call(alice, 'POST', `/payments/${transactionId}/settle`, { outcome: 'success' })).body.status, 'Failed');
  assert.equal((await find(alice, id)).status, 'Cancelled');
});

test('cancellation cut-off and completion', async () => {
  // Move a confirmed appointment to one hour from now, then to yesterday.
  const { id } = (await book(alice, '10:30')).body;
  await call(drA, 'POST', `/appointments/${id}/accept`);
  await pay(alice, id, 'success');
  const { appointments } = await import('../src/firebase.js');
  await appointments.doc(id).update({ startsAt: Date.now() + 3600000 });
  assert.equal((await call(alice, 'POST', `/appointments/${id}/cancel`)).status, 409);
  const yesterday = addDays(dateIST(), -1);
  await appointments.doc(id).update({ date: yesterday, startsAt: toEpoch(yesterday, '10:30') });
  assert.equal((await call(drB, 'POST', `/appointments/${id}/complete`)).status, 404);
  assert.equal((await call(drA, 'POST', `/appointments/${id}/complete`)).status, 200);
  assert.equal((await find(drA, id)).status, 'Completed');
});

test('admin: disabling an account locks it out and hides the doctor', async () => {
  assert.equal((await call(admin, 'PATCH', `/admin/users/${drA.id}/status`, { status: 'disabled' })).status, 200);
  assert.equal((await call(drA, 'GET', '/me')).status, 403);
  assert.equal((await call(null, 'GET', `/doctors/${drA.id}`)).status, 404);
  assert.equal((await book(bob, '11:00')).status, 404);
  assert.equal((await doctors.doc(drA.id).get()).data().active, false);
  assert.equal((await slotsOf(drA.id).doc(slotId(tomorrow, '11:00')).get()).data().status, 'open');
});
