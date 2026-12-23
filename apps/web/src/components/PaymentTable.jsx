import { rupees, stamp } from '../lib/format';
import { Badge, Table } from './ui';

export default function PaymentTable({ payments, showPatient }) {
  return (
    <Table head={['Transaction', ...(showPatient ? ['Patient'] : []), 'Doctor', 'Amount', 'Status', 'Date']}>
      {payments.map((p) => (
        <tr key={p.id}>
          <td className="text-sm"><span className="font-semibold">{p.id}</span><br /><span className="text-muted">{p.appointmentId}</span></td>
          {showPatient && <td>{p.patientName}</td>}
          <td>{p.doctorName}</td>
          <td className="tabular-nums">{rupees(p.amount)}</td>
          <td><Badge status={p.status} />{p.refundDue && <span className="mt-1 block text-sm font-semibold text-amber-900">Refund due</span>}</td>
          <td className="text-sm whitespace-nowrap">{stamp(p.createdAt)}</td>
        </tr>
      ))}
    </Table>
  );
}
