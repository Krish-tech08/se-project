// Fills the database with fictional demo data. Runs automatically with `npm run dev`.
// On a live project it needs SEED_PASSWORD, so the public site never uses the known password.
import { appointments, auth, db, doctors, payments, slotsOf, users } from '../src/firebase.js';
import { PROVIDER } from '../src/gateway.js';
import { addDays, dateIST, slotId, toEpoch } from '../src/time.js';

const local = Boolean(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST);
const password = process.env.SEED_PASSWORD ?? (local ? 'demo1234' : null);
if (!password || password.length < 8) {
  console.error('This is a live project. Set SEED_PASSWORD (at least 8 characters) for the demo accounts.');
  process.exit(1);
}

const today = dateIST();
const now = Date.now();

async function account(id, role, name, email, extra = {}) {
  const login = { email, password, displayName: name, disabled: false };
  await auth.updateUser(id, login).catch((err) => {
    if (err.code !== 'auth/user-not-found') throw err;
    return auth.createUser({ uid: id, ...login });
  });
  await users.doc(id).set({
    role, name, email, phone: '9876543210', status: 'active', createdAt: now, ...extra,
  });
}

await account('demo-admin', 'admin', 'Front Office', 'admin@nirog.example');
await account('demo-patient-1', 'patient', 'Riya Sharma', 'patient@nirog.example', { gender: 'Female', dob: '2001-04-12' });
await account('demo-patient-2', 'patient', 'Arjun Mehta', 'arjun@nirog.example', { gender: 'Male', dob: '1994-09-30' });

const team = [
  ['anita-rao', 'Dr. Anita Rao', 'Cardiology', 'MBBS, MD, DM (Cardiology)', 16, 900, 'Sees adults with chest pain, high blood pressure and heart rhythm problems.'],
  ['vikram-sethi', 'Dr. Vikram Sethi', 'General Medicine', 'MBBS, MD (Medicine)', 11, 500, 'First stop for fever, infections, diabetes and anything you are unsure about.'],
  ['meera-nair', 'Dr. Meera Nair', 'Paediatrics', 'MBBS, MD (Paediatrics)', 9, 600, 'Looks after newborns to teenagers, including vaccinations and growth checks.'],
  ['imran-qureshi', 'Dr. Imran Qureshi', 'Orthopaedics', 'MBBS, MS (Ortho)', 14, 750, 'Treats fractures, sports injuries, and knee and back pain.'],
  ['kavya-iyer', 'Dr. Kavya Iyer', 'Dermatology', 'MBBS, MD (Dermatology)', 7, 650, 'Treats acne, eczema, hair loss and skin allergies.'],
  ['sana-kapoor', 'Dr. Sana Kapoor', 'Gynaecology', 'MBBS, MS (OBG)', 13, 800, 'Pregnancy care, PCOS and routine check-ups.'],
  ['rohan-das', 'Dr. Rohan Das', 'Neurology', 'MBBS, DM (Neurology)', 12, 1000, 'Headaches, migraine, seizures and nerve problems.'],
  ['neha-bhatt', 'Dr. Neha Bhatt', 'ENT', 'MBBS, MS (ENT)', 8, 550, 'Ear, nose and throat problems, sinus trouble and hearing tests.'],
  ['tarun-joshi', 'Dr. Tarun Joshi', 'General Medicine', 'MBBS, DNB (Medicine)', 5, 400, 'Everyday illness, long-term conditions and health check-ups.'],
  ['aditi-verma', 'Dr. Aditi Verma', 'Ophthalmology', 'MBBS, MS (Ophthalmology)', 6, 600, 'Eye tests, cataract advice and red or painful eyes.', 'pending'],
  ['kabir-malhotra', 'Dr. Kabir Malhotra', 'Psychiatry', 'MBBS, MD (Psychiatry)', 10, 900, 'Anxiety, low mood and sleep problems.', 'pending'],
];

for (const [id, name, specialization, qualification, experience, fee, bio, verification = 'approved'] of team) {
  const email = id === 'anita-rao' ? 'doctor@nirog.example' : `${id}@nirog.example`;
  await account(id, 'doctor', name, email);
  await doctors.doc(id).set({
    name, specialization, qualification, experience, fee, bio, verification, active: true, createdAt: now,
  });
  const batch = db.batch();
  for (let day = 0; day < 7; day++) {
    const date = addDays(today, day);
    for (const time of ['09:00', '09:30', '10:00', '11:30', '15:00', '16:30', '18:00', '19:30', '20:30']) {
      const startsAt = toEpoch(date, time);
      if (startsAt > now) batch.set(slotsOf(id).doc(slotId(date, time)), { date, time, startsAt, status: 'open' });
    }
  }
  await batch.commit();
}

async function appointment(id, patient, doctorId, day, time, reason, status, accepted, paymentStatus) {
  const doctor = (await doctors.doc(doctorId).get()).data();
  const date = addDays(today, day);
  const slot = slotId(date, time);
  const startsAt = toEpoch(date, time);
  const people = {
    patientId: patient[0], patientName: patient[1], doctorId, doctorName: doctor.name,
  };
  const paymentId = paymentStatus === 'Successful' ? `TXN-DEMO${id.slice(-4)}` : null;
  await appointments.doc(id).set({
    ...people, specialization: doctor.specialization, fee: doctor.fee, slotId: slot, date, time, startsAt,
    reason, status, accepted, paymentStatus, createdAt: now, ...(paymentId && { paymentId }),
  });
  const held = status === 'Pending' || status === 'Confirmed' || status === 'Completed';
  await slotsOf(doctorId).doc(slot).set({
    date, time, startsAt, status: held ? 'booked' : 'open', appointmentId: held ? id : null,
  });
  if (paymentId) {
    await payments.doc(paymentId).set({
      appointmentId: id, ...people, amount: doctor.fee, provider: PROVIDER, status: 'Successful',
      refundDue: false, createdAt: now, settledAt: now,
    });
  }
}

const riya = ['demo-patient-1', 'Riya Sharma'];
const arjun = ['demo-patient-2', 'Arjun Mehta'];
await appointment('APT-DEMO0001', riya, 'anita-rao', 1, '10:00', 'Chest tightness when climbing stairs', 'Pending', true, 'Pending');
await appointment('APT-DEMO0002', riya, 'kavya-iyer', 2, '11:30', 'Skin rash on arms', 'Confirmed', true, 'Successful');
await appointment('APT-DEMO0003', riya, 'vikram-sethi', -6, '09:30', 'Fever for three days', 'Completed', true, 'Successful');
await appointment('APT-DEMO0004', arjun, 'anita-rao', 1, '15:00', 'Blood pressure review', 'Pending', false, 'Pending');
await appointment('APT-DEMO0005', arjun, 'anita-rao', -1, '16:30', 'ECG follow-up', 'Confirmed', true, 'Successful');
await appointment('APT-DEMO0006', arjun, 'imran-qureshi', 3, '09:00', 'Knee pain after football', 'Cancelled', false, 'Pending');

console.log('Demo data ready.');
if (local) console.log('Log in with patient@ / doctor@ / admin@nirog.example, password demo1234');
