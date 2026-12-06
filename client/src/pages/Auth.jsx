import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { account, ID } from '../lib/appwrite';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

const ROLL_REGEX = /^\d{4}(UG|PG)\d{4}$/;

export default function Auth() {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'signup' ? 'signup' : 'login';
  const [mode, setMode] = useState(initialMode);
  const [step, setStep] = useState('credentials'); // credentials | otp | sync
  const [phoneVerified, setPhoneVerified] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [contactNumber, setContactNumber] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [otp, setOtp] = useState('');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { appwriteUser, dbUser, refreshAuth } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!appwriteUser) return;
    if (dbUser?.isPhoneVerified) {
      navigate('/');
      return;
    }
    setPhoneVerified(Boolean(appwriteUser.phoneVerification));
    setStep(appwriteUser.phoneVerification ? 'sync' : 'otp');
  }, [appwriteUser, dbUser, navigate]);

  const syncWithServer = async (userName, userRoll, userPhone) => {
    await api.post('/auth/sync', {
      name: userName,
      rollNumber: userRoll.trim().toUpperCase(),
      contactNumber: userPhone,
    });
    await refreshAuth();
    navigate('/');
  };

  const handleCredentialsSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const normalizedRoll = rollNumber.trim().toUpperCase();
      if (mode === 'signup') {
        if (!ROLL_REGEX.test(normalizedRoll)) {
          throw new Error('Roll number must match YYYYUGNNNN or YYYYPGNNNN (e.g. 2025UG1007)');
        }
        await account.create(ID.unique(), email.trim(), password, name.trim());
        await account.createEmailPasswordSession(email.trim(), password);
        await account.updatePhone(contactNumber.trim(), password);
        await account.createPhoneVerification();
        setPhoneVerified(false);
        setStep('otp');
      } else {
        let me;
        try {
          me = await account.get();
        } catch {
          await account.createEmailPasswordSession(email.trim(), password);
          me = await account.get();
        }
        setPhoneVerified(Boolean(me.phoneVerification));
        if (!me.phoneVerification) {
          if (!me.phone && contactNumber.trim()) {
            await account.updatePhone(contactNumber.trim(), password);
          }
          await account.createPhoneVerification();
          setStep('otp');
        } else {
          try {
            await api.get('/auth/me');
            await refreshAuth();
            navigate('/');
          } catch {
            if (!ROLL_REGEX.test(normalizedRoll)) {
              setStep('sync');
              throw new Error('Enter your roll number to finish syncing your profile.');
            }
            await syncWithServer(me.name, normalizedRoll, me.phone);
          }
        }
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    const normalizedRoll = rollNumber.trim().toUpperCase();
    if (!ROLL_REGEX.test(normalizedRoll)) {
      setError('Roll number must match ^\\d{4}(UG|PG)\\d{4}$ (e.g. 2025UG1007)');
      return;
    }

    setLoading(true);
    try {
      const me = await account.get();
      if (!me.phoneVerification) {
        await account.updatePhoneVerification(me.$id, otp.trim());
      }
      await syncWithServer(name.trim() || me.name, normalizedRoll, contactNumber.trim() || me.phone);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'OTP verification failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-10">
      <div className="bg-white border-2 border-black rounded-2xl p-6 space-y-5">
        <div className="flex rounded-lg border border-black overflow-hidden">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setStep('credentials');
              setError('');
            }}
            className={`flex-1 py-2 text-sm font-semibold ${
              mode === 'login' ? 'bg-black text-white' : 'bg-white text-black'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setStep('credentials');
              setError('');
            }}
            className={`flex-1 py-2 text-sm font-semibold ${
              mode === 'signup' ? 'bg-black text-white' : 'bg-white text-black'
            }`}
          >
            Sign Up
          </button>
        </div>

        {step === 'credentials' ? (
          <form onSubmit={handleCredentialsSubmit} className="space-y-4">
            {mode === 'signup' && (
              <>
                <div>
                  <label htmlFor="auth-name" className="block text-sm font-medium mb-1">Full Name</label>
                  <input
                    id="auth-name"
                    name="name"
                    type="text"
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-black bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label htmlFor="auth-roll" className="block text-sm font-medium mb-1">
                    Roll Number (e.g. 2025UG1007)
                  </label>
                  <input
                    id="auth-roll"
                    name="rollNumber"
                    type="text"
                    required
                    pattern="^\d{4}(UG|PG)\d{4}$"
                    value={rollNumber}
                    onChange={(e) => setRollNumber(e.target.value.toUpperCase())}
                    placeholder="2025UG1007"
                    className="w-full px-3 py-2 rounded-lg border border-black bg-slate-50 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label htmlFor="auth-phone" className="block text-sm font-medium mb-1">
                    Phone Number (with country code, e.g. +919876543210)
                  </label>
                  <input
                    id="auth-phone"
                    name="tel"
                    type="tel"
                    required
                    autoComplete="tel"
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    placeholder="+919876543210"
                    className="w-full px-3 py-2 rounded-lg border border-black bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-sm font-medium mb-1">Email</label>
              <input
                id="auth-email"
                name="email"
                type="email"
                required
                spellCheck={false}
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-black bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-sm font-medium mb-1">Password</label>
              <div className="relative">
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 pr-10 rounded-lg border border-black bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-300 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-50"
            >
              {loading ? 'Please wait...' : mode === 'signup' ? 'Create Account & Send OTP' : 'Sign In'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <h1 className="text-lg font-bold">
              {phoneVerified ? 'Complete Campus Profile' : 'Verify Phone OTP'}
            </h1>
            <div>
              <label htmlFor="otp-roll" className="block text-sm font-medium mb-1">Roll Number</label>
              <input
                id="otp-roll"
                type="text"
                required
                pattern="^\d{4}(UG|PG)\d{4}$"
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value.toUpperCase())}
                placeholder="2025UG1007"
                className="w-full px-3 py-2 rounded-lg border border-black bg-slate-50 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            {!phoneVerified && (
              <div>
                <label htmlFor="otp-code" className="block text-sm font-medium mb-1">6-Digit OTP</label>
                <input
                  id="otp-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-black bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            )}

            {error && (
              <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-300 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-50"
            >
              {loading ? 'Verifying...' : phoneVerified ? 'Sync Profile' : 'Verify OTP & Sync Profile'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
