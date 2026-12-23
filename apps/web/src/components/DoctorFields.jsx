import { SPECIALIZATIONS } from '../lib/format';
import { Field } from './ui';

export default function DoctorFields({ values = {} }) {
  return (
    <>
      <Field label="Specialization" as="select" name="specialization" required defaultValue={values.specialization ?? ''}>
        <option value="" disabled>Choose one</option>
        {SPECIALIZATIONS.map((s) => <option key={s}>{s}</option>)}
      </Field>
      <Field label="Qualification" name="qualification" required placeholder="MBBS, MD" defaultValue={values.qualification} />
      <Field label="Years of experience" name="experience" type="number" min={0} max={60} required defaultValue={values.experience} />
      <Field label="Consultation fee (₹)" name="fee" type="number" min={1} max={20000} required defaultValue={values.fee} />
      <Field label="About you" as="textarea" name="bio" rows={3} maxLength={600} className="sm:col-span-2" defaultValue={values.bio} hint="Patients see this on your profile. Mention the conditions you treat." />
    </>
  );
}
