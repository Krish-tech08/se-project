import { PageTitle } from '../components/ui';

const GUIDE = {
  Patients: [
    ['Create an account', 'Choose "Create account", stay on "I am a patient" and fill in your details. Each email can have one account.'],
    ['Find a doctor', 'Search by name or symptom, or filter by department. Open a doctor to see their fee and free times.'],
    ['Book', 'Pick a date and time, say why you are visiting, and send the request. The slot is held for you while the doctor decides.'],
    ['Pay', 'Once the doctor accepts, open Appointments and choose Pay. The appointment is confirmed only when the payment succeeds. If it fails, you can try again.'],
    ['Cancel', 'Cancel a request at any time before it is confirmed. A confirmed appointment can be cancelled up to 2 hours before it starts. The front office handles refunds.'],
  ],
  Doctors: [
    ['Register', 'Choose "I am a doctor" when creating your account. Patients can find you after the front office verifies you.'],
    ['Set your availability', 'Open Availability, pick a day, select the times you are free and save. Booked times cannot be removed.'],
    ['Answer requests', 'Accept or reject new requests in Appointments. You can also reject an accepted request that the patient has not paid for.'],
    ['Complete a visit', 'On the day of a confirmed appointment, choose "Mark completed" after seeing the patient.'],
  ],
  Administrators: [
    ['Verify doctors', 'Open "To verify" in the front office, check the details, then approve or reject.'],
    ['Manage accounts', 'Disable an account to block its login. Disabled doctors disappear from search.'],
    ['Watch records', 'See every appointment and payment. "Refund due" marks a paid appointment that the patient cancelled.'],
  ],
};

export default function Help() {
  return (
    <div className="wrap max-w-3xl! py-10">
      <PageTitle title="Help" />
      {Object.entries(GUIDE).map(([who, items]) => (
        <section key={who} className="mb-8">
          <h2 className="mb-3 text-2xl">{who}</h2>
          <div className="panel divide-y divide-line">
            {items.map(([title, text]) => (
              <details key={title} className="group p-4">
                <summary className="cursor-pointer text-lg font-semibold">{title}</summary>
                <p className="mt-2 text-muted">{text}</p>
              </details>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
