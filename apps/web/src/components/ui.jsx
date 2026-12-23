import { createContext, use, useCallback, useEffect, useRef, useState } from 'react';
import { CircleAlert, CircleCheck, LoaderCircle } from 'lucide-react';

export const Loading = () => (
  <p role="status" className="flex items-center justify-center gap-2 py-20 text-muted">
    <LoaderCircle className="size-5 animate-spin" aria-hidden /> Loading
  </p>
);

export const ErrorBox = ({ children, retry }) => (
  <div role="alert" className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-red-800">
    <CircleAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
    <div>
      {children}
      {retry && <button onClick={retry} className="ml-2 font-semibold underline">Try again</button>}
    </div>
  </div>
);

export const Empty = ({ title, children }) => (
  <div className="panel px-6 py-14 text-center">
    <h2 className="text-xl">{title}</h2>
    <div className="mx-auto mt-2 max-w-md text-muted">{children}</div>
  </div>
);

export const PageTitle = ({ title, children }) => (
  <div className="mb-6">
    <h1 className="text-3xl">{title}</h1>
    {children && <p className="mt-1 max-w-2xl text-muted">{children}</p>}
  </div>
);

const STATUS = {
  Pending: 'bg-amber-100 text-amber-900',
  Confirmed: 'bg-emerald-100 text-emerald-900',
  Successful: 'bg-emerald-100 text-emerald-900',
  approved: 'bg-emerald-100 text-emerald-900',
  Completed: 'bg-tint text-brand-dark',
  Rejected: 'bg-red-100 text-red-900',
  Failed: 'bg-red-100 text-red-900',
  rejected: 'bg-red-100 text-red-900',
  pending: 'bg-amber-100 text-amber-900',
  disabled: 'bg-red-100 text-red-900',
};
export const Badge = ({ status, label }) => (
  <span className={`inline-block rounded px-2 pt-1 pb-0.5 text-sm leading-tight font-semibold whitespace-nowrap ${STATUS[status] ?? 'bg-slate-200 text-slate-800'}`}>
    {label ?? status.charAt(0).toUpperCase() + status.slice(1)}
  </span>
);

export const Avatar = ({ name, className = 'size-14 text-lg' }) => (
  <span aria-hidden className={`grid shrink-0 place-items-center rounded-md bg-tint pt-0.5 font-bold text-brand-dark ${className}`}>
    {name.replace(/^Dr\.?\s+/i, '').split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
  </span>
);

export function Field({ label, hint, as: Tag = 'input', className = '', children, ...props }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block font-semibold">{label}</span>
      <Tag className="field" {...props}>{children}</Tag>
      {hint && <span className="mt-1 block text-sm text-muted">{hint}</span>}
    </label>
  );
}

export const Tabs = ({ label, tabs, value, onChange }) => (
  <div role="group" aria-label={label} className="mb-5 flex gap-1 overflow-x-auto border-b border-line">
    {tabs.map(([key, text, count]) => (
      <button key={key} aria-pressed={value === key} onClick={() => onChange(key)}
        className={`-mb-px min-h-11 border-b-[3px] px-3 pt-1 font-semibold whitespace-nowrap -outline-offset-2 ${value === key ? 'border-brand text-brand-dark' : 'border-transparent text-muted hover:text-ink'}`}>
        {text}{count !== undefined && <span className="ml-1.5 font-normal tabular-nums">{count}</span>}
      </button>
    ))}
  </div>
);

export const Table = ({ head, children }) => (
  <div className="panel overflow-x-auto" tabIndex={0} role="region" aria-label="Records table">
    <table className="w-full text-left [&_td]:px-4 [&_td]:py-3 [&_td]:align-top [&_th]:px-4 [&_th]:py-3 [&_tbody_tr]:border-t [&_tbody_tr]:border-line">
      <thead className="bg-wash text-sm text-muted">
        <tr>{head.map((h) => <th key={h} className="font-semibold whitespace-nowrap">{h}</th>)}</tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  </div>
);

const FeedbackContext = createContext(null);
export const useFeedback = () => use(FeedbackContext);

// notify(message) shows a short confirmation; await confirm({...}) asks before a risky action.
export function FeedbackProvider({ children }) {
  const [toast, setToast] = useState(null);
  const [question, setQuestion] = useState(null);
  const dialog = useRef(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => { if (question) dialog.current.showModal(); }, [question]);

  const notify = useCallback((message, type = 'ok') => setToast({ message, type }), []);
  const confirm = useCallback((q) => new Promise((resolve) => setQuestion({ ...q, resolve })), []);
  const onClose = () => {
    question.resolve(dialog.current.returnValue === 'yes');
    dialog.current.returnValue = '';
    setQuestion(null);
  };

  return (
    <FeedbackContext value={{ notify, confirm }}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-5 z-50 flex justify-center">
        {toast && (
          <p className={`flex items-center gap-2 rounded-md px-4 py-3 font-semibold text-white shadow-lg ${toast.type === 'error' ? 'bg-red-800' : 'bg-board'}`}>
            {toast.type === 'error' ? <CircleAlert className="size-5 shrink-0" aria-hidden /> : <CircleCheck className="size-5 shrink-0 text-sign" aria-hidden />}
            {toast.message}
          </p>
        )}
      </div>
      {question && (
        <dialog ref={dialog} onClose={onClose} aria-labelledby="confirm-title" className="w-[min(28rem,calc(100%-2rem))] rounded-lg bg-white p-6 text-ink">
          <h2 id="confirm-title" className="text-xl">{question.title}</h2>
          <p className="mt-2 text-muted">{question.body}</p>
          <form method="dialog" className="mt-6 flex flex-wrap justify-end gap-2">
            <button value="no" className="btn btn-line">Go back</button>
            <button value="yes" className="btn btn-danger">{question.action}</button>
          </form>
        </dialog>
      )}
    </FeedbackContext>
  );
}
