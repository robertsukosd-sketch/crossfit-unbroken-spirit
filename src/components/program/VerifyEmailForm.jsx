import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';

const inputClass =
  'w-full rounded-xl border border-zinc-700 bg-black px-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none';

/** Verifies the email of an account created by an administrator, then signs the member in. */
export default function VerifyEmailForm() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const sendCode = async () => {
    setError('');
    const address = email.trim().toLowerCase();
    if (!address) {
      setError('Enter your email address.');
      return;
    }
    setBusy(true);
    try {
      await base44.auth.resendOtp(address);
      setEmail(address);
      setSent(true);
    } catch (e) {
      setError(e?.response?.data?.message || e?.response?.data?.error || e?.message || 'Could not send the code.');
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
      setError(e?.response?.data?.message || e?.response?.data?.error || e?.message || 'Could not verify the code.');
      setBusy(false);
    }
  };

  return (
    <div className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 text-left">
      <p className="text-sm font-bold text-white">Activate your account</p>
      <p className="mt-1 text-xs leading-5 text-gray-400">
        Enter your email to receive a verification code, then type the code below.
      </p>

      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Your email"
        className={`${inputClass} mt-3`}
      />

      {!sent ? (
        <button
          type="button"
          onClick={sendCode}
          disabled={busy}
          className="mt-3 w-full rounded-full bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-500 disabled:opacity-50"
        >
          {busy ? 'Sending...' : 'Send code'}
        </button>
      ) : (
        <>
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
            onClick={sendCode}
            disabled={busy}
            className="mt-2 w-full text-xs font-bold text-sky-400 hover:text-sky-300"
          >
            Resend code
          </button>
        </>
      )}

      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
    </div>
  );
}