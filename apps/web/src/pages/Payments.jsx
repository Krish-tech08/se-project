import { useApi } from '../lib/api';
import { Empty, ErrorBox, Loading, PageTitle } from '../components/ui';
import PaymentTable from '../components/PaymentTable';

export default function Payments() {
  const { data, error, reload } = useApi('/payments');
  return (
    <div className="wrap py-10">
      <PageTitle title="Payments" />
      {error ? <ErrorBox retry={reload}>{error}</ErrorBox> : !data ? <Loading /> : data.length
        ? <PaymentTable payments={data} />
        : <Empty title="No payments yet">You pay once a doctor accepts your request.</Empty>}
    </div>
  );
}
