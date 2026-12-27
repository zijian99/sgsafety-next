import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Radio, ShieldCheck, UserCheck } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { ILLUSTRATIONS } from '@/lib/illustrations';
import type { UserRole } from '@/types/models';

const DISTRICTS = [
  'Bishan / Toa Payoh',
  'Orchard / River Valley',
  'City Hall / Marina Bay',
  'Jurong East / Boon Lay',
  'Tampines / Pasir Ris',
  'Woodlands / Yishun',
  'Sengkang / Punggol',
  'Bedok / Marine Parade',
];

export function RegisterPage() {
  const { register } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('citizen');
  const [district, setDistrict] = useState(DISTRICTS[0]!);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg('');

    const normalizedEmail = email.trim().toLowerCase();
    const emailPrefix = normalizedEmail.split('@')[0] ?? '';

    if (password.length < 8 || password.length > 128) {
      setErrorMsg('Password must be between 8 and 128 characters.');
      return;
    }
    if (emailPrefix && password.toLowerCase().includes(emailPrefix)) {
      setErrorMsg('Password must not contain your email address or prefix.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const profile = await register({
        email: normalizedEmail,
        password,
        displayName: displayName.trim(),
        role,
        district,
      });
      setPassword('');
      setConfirmPassword('');
      pushToast(`Account created for ${profile.displayName}`, { tone: 'success' });
      navigate(profile.role === 'responder' ? '/responder' : '/citizen', { replace: true });
    } catch {
      setErrorMsg('Unable to complete registration. Please check your details and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1600px] px-5 py-12 sm:px-8 lg:px-12">
      <div className="mx-auto grid max-w-5xl items-stretch gap-8 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-3xl border border-harbor-200/80 bg-gradient-to-br from-harbor-50 via-white to-sky-50 p-8 lg:col-span-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-harbor-700 ring-1 ring-harbor-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              Join the Civic Response Network
            </span>
            <h1 className="mt-4 text-2xl font-extrabold text-harbor-950">Create your account</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Choose Citizen Volunteer for hazard reporting and community alerts, or Responder to
              access the full dispatch and AED maintenance workbench.
            </p>
          </div>
          <div className="my-6 flex justify-center">
            <img
              src={ILLUSTRATIONS.roleCitizen}
              alt="SG Safety volunteer"
              className="h-56 w-auto object-contain drop-shadow-md"
            />
          </div>
          <p className="text-xs text-slate-500">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-harbor-700 hover:underline">
              Sign in here
            </Link>
          </p>
        </div>

        <div className="card-surface p-8 lg:col-span-7">
          <form onSubmit={handleSubmit} className="space-y-4" autoComplete="off">
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setRole('citizen')}
                className={`flex items-center gap-3 rounded-xl border p-3.5 text-left ${
                  role === 'citizen'
                    ? 'border-harbor-600 bg-harbor-50 text-harbor-900 ring-1 ring-harbor-500'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <UserCheck className="h-5 w-5 text-harbor-600" />
                <div>
                  <p className="text-sm font-bold">Citizen Volunteer</p>
                  <p className="text-xs text-slate-500">Report hazards & track status</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setRole('responder')}
                className={`flex items-center gap-3 rounded-xl border p-3.5 text-left ${
                  role === 'responder'
                    ? 'border-harbor-600 bg-harbor-50 text-harbor-900 ring-1 ring-harbor-500'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Radio className="h-5 w-5 text-harbor-600" />
                <div>
                  <p className="text-sm font-bold">Community Responder</p>
                  <p className="text-xs text-slate-500">Dispatch & AED maintenance</p>
                </div>
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-name" className="block text-sm font-semibold text-slate-800">
                  Full Name
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  maxLength={64}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. Zhi Hao Lim"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-harbor-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="reg-district" className="block text-sm font-semibold text-slate-800">
                  Primary Singapore District
                </label>
                <select
                  id="reg-district"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-harbor-500 focus:bg-white focus:outline-none"
                >
                  {DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-sm font-semibold text-slate-800">
                Email Address
              </label>
              <input
                id="reg-email"
                type="email"
                required
                maxLength={128}
                autoComplete="off"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.sg"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-harbor-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-pwd" className="block text-sm font-semibold text-slate-800">
                  Password (8+ chars)
                </label>
                <input
                  id="reg-pwd"
                  type="password"
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-harbor-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="reg-pwd2" className="block text-sm font-semibold text-slate-800">
                  Confirm Password
                </label>
                <input
                  id="reg-pwd2"
                  type="password"
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-harbor-500 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {errorMsg ? (
              <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700">
                {errorMsg}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-harbor-700 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-harbor-800 disabled:opacity-60"
            >
              {submitting ? 'Creating Account…' : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
