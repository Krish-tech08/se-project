import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../lib/auth';

const LINKS = {
  guest: [['/doctors', 'Find a doctor'], ['/help', 'Help']],
  patient: [['/doctors', 'Find a doctor'], ['/appointments', 'Appointments'], ['/payments', 'Payments'], ['/profile', 'Profile'], ['/help', 'Help']],
  doctor: [['/appointments', 'Appointments'], ['/availability', 'Availability'], ['/profile', 'Profile'], ['/help', 'Help']],
  admin: [['/admin', 'Front office'], ['/profile', 'Profile'], ['/help', 'Help']],
};

export const Logo = () => (
  <Link to="/" className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-white">
    <img src="/icon.svg" alt="" className="size-9 rounded-md ring-1 ring-board-line" />
    <span className="pt-1">Nirog Hospital</span>
  </Link>
);

export default function Layout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [pathname]);

  const leave = async () => { await logout(); navigate('/'); };
  const linkClass = ({ isActive }) =>
    `flex min-h-11 items-center border-b-[3px] px-1 pt-1 font-semibold ${isActive ? 'border-sign text-white' : 'border-transparent text-[#c3dbe1] hover:text-white'}`;

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only z-50 bg-sign p-3 font-semibold focus:not-sr-only focus:absolute">Skip to content</a>
      <header className="bg-board">
        <div className="wrap flex flex-wrap items-center justify-between gap-x-6 py-3">
          <Logo />
          <button className="grid size-11 place-items-center rounded-md text-white md:hidden" aria-expanded={open} aria-controls="site-nav"
            aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
          <nav id="site-nav" aria-label="Main" className={`${open ? 'flex' : 'hidden'} w-full flex-col gap-x-5 pt-2 md:flex md:w-auto md:flex-row md:items-center md:pt-0`}>
            {LINKS[user?.role ?? 'guest'].map(([to, label]) => <NavLink key={to} to={to} className={linkClass}>{label}</NavLink>)}
            {user
              ? <button onClick={leave} className="btn mt-2 border border-board-line text-white hover:bg-board-line md:mt-0">Log out</button>
              : user === null && <>
                  <NavLink to="/login" className={linkClass}>Log in</NavLink>
                  <Link to="/register" className="btn btn-sign mt-2 md:mt-0">Create account</Link>
                </>}
          </nav>
        </div>
      </header>
      <main id="main" className="flex-1"><Outlet /></main>
      <footer className="mt-16 border-t border-line bg-white">
        <div className="wrap flex flex-wrap justify-between gap-x-8 gap-y-2 py-6 text-sm text-muted">
          <p>Nirog Hospital is a fictional hospital. Student project, KIET Group of Institutions.</p>
          <p>In a medical emergency, call 112.</p>
        </div>
      </footer>
    </div>
  );
}
