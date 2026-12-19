import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';

const inputClass =
  'w-full rounded-xl border border-zinc-700 bg-black px-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none';

const errorMessage = (e, fallback) =>
  e?.response?.data?.message || e?.response?.data?.error || e?.message || fallback;

/** Creates a member account (email + password), then asks for the 6-digit code sent by email. */
export default function RegisterForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState('form');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const createAccount = async () => {
    setError('');
    const address = email.trim().toLowerCase();
    if (!address) {
      setError('Enter your email address.');
      return;
    }
    if (password.length < 8) {
      setError('The password must be at least 8 characters.');
      return;
    }
    setBusy(true);
    try {
      await base44.auth.register({ email: address, password });
      setEmail(address);
      setStep('otp');
    } catch (e) {
      setError(errorMessage(e, 'Could not create the account.'));
    }
    setBusy(false);
  };

  const resend = async () => {
    setError('');
    setBusy(true);
    try {
      await base44.auth.resendOtp(email);
    } catch (e) {
      setError(errorMessage(e, 'Could not resend the code.'));
    }
    setBusy(false);
  };

  const verify = async () => {
    setError('');
    const otp = code.trim();
    if (!otp) {
      setError('Enter the 6-digit code from the email.');
      return;
    }
    setBusy(true);
    try {
      const res = await base44.auth.verifyOtp({ email, otpCode: otp });
      const token = res?.data?.access_token || res?.access_token;
      if (token) base44.auth.setToken(token);
      window.location.reload();
    } catch (e) {
      setError(errorMessage(e, 'Could not verify the code.'));
      setBusy(false);
    }
  };

  return (
    <div className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 text-left">
      {step === 'form' ? (
        <>
          <p className="text-sm font-bold text-white">Create account</p>
          <p className="mt-1 text-xs leading-5 text-gray-400">
            Enter your email and a password. We will send you a 6-digit code to confirm your email.
          </p>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Your email"
            className={`${inputClass} mt-3`}
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (min. 8 characters)"
            className={`${inputClass} mt-2`}
          />
          <button
            type="button"
            onClick={createAccount}
            disabled={busy}
            className="mt-3 w-full rounded-full bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-500 disabled:opacity-50"
          >
            {busy ? 'Creating account...' : 'Create account'}
          </button>
        </>
      ) : (
        <>
          <p className="text-sm font-bold text-white">Enter your verification code</p>
          <p className="mt-1 text-xs leading-5 text-gray-400">
            We sent a 6-digit code to {email}. Type it below to confirm your email.
          </p>
          <input
            inputMode="numeric"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="6-digit code"
            className={`${inputClass} mt-3`}
          />
          <button
            type="button"
            onClick={verify}
            disabled={busy}
            className="mt-3 w-full rounded-full bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-500 disabled:opacity-50"
          >
            {busy ? 'Verifying...' : 'Verify and continue'}
          </button>
          <button
            type="button"
            onClick={resend}
            disabled={busy}
            className="mt-2 w-full text-xs font-bold text-sky-400 hover:text-sky-300"
          >
            Resend code
          </button>
          <button
            type="button"
            onClick={() => {
              setError('');
              setCode('');
              setStep('form');
            }}
            disabled={busy}
            className="mt-1 w-full text-xs font-semibold text-gray-400 hover:text-gray-300"
          >
            Use a different email
          </button>
        </>
      )}
      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
    </div>
  );
}