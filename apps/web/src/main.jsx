import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Route, Routes } from 'react-router';
import './index.css';
import { AuthProvider, Only } from './lib/auth';
import { Empty, FeedbackProvider } from './components/ui';
import Layout from './components/Layout';
import Home from './pages/Home';
import Doctors from './pages/Doctors';
import Doctor from './pages/Doctor';
import Login from './pages/Login';
import Register from './pages/Register';
import Appointments from './pages/Appointments';
import Pay from './pages/Pay';
import Payments from './pages/Payments';
import Availability from './pages/Availability';
import Profile from './pages/Profile';
import Admin from './pages/Admin';
import Help from './pages/Help';

const NotFound = () => (
  <div className="wrap py-12">
    <Empty title="This page does not exist"><Link className="link" to="/">Go to the home page</Link></Empty>
  </div>
);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <FeedbackProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="doctors" element={<Doctors />} />
              <Route path="doctors/:id" element={<Doctor />} />
              <Route path="login" element={<Login />} />
              <Route path="register" element={<Register />} />
              <Route path="help" element={<Help />} />
              <Route element={<Only />}><Route path="profile" element={<Profile />} /></Route>
              <Route element={<Only roles={['patient', 'doctor']} />}><Route path="appointments" element={<Appointments />} /></Route>
              <Route element={<Only roles={['patient']} />}>
                <Route path="pay/:id" element={<Pay />} />
                <Route path="payments" element={<Payments />} />
              </Route>
              <Route element={<Only roles={['doctor']} />}><Route path="availability" element={<Availability />} /></Route>
              <Route element={<Only roles={['admin']} />}><Route path="admin" element={<Admin />} /></Route>
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </FeedbackProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
