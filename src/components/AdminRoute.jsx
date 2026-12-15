import React, { useEffect, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { base44 } from '@/api/base44Client';

/**
 * Gate for internal admin pages. Renders the page only for signed-in admins;
 * everyone else gets a neutral access screen. Entity writes stay protected by
 * the admin-only RLS rules on the server.
 */
export default function AdminRoute({ children }) {
  const [status, setStatus] = useState('checking');

  useEffect(() => {
    let active = true;
    base44.auth
      .me()
      .then((user) => {
        if (active) setStatus(user?.role === 'admin' ? 'allowed' : 'denied');
      })
      .catch(() => {
        if (active) setStatus('denied');
      });
    return () => {
      active = false;
    };
  }, []);

  if (status === 'checking') {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-black">
        <div className="w-8 h-8 border-4 border-zinc-700 border-t-sky-400 rounded-full animate-spin" />
      </div>
    );
  }

  if (status === 'denied') {
    return (
      <main className="min-h-screen bg-black text-white flex items-center justify-center px-6">
        <div className="max-w-sm text-center">
          <ShieldAlert className="mx-auto mb-4 h-10 w-10 text-sky-400" />
          <h1 className="text-xl font-black">Acces restricționat</h1>
          <p className="mt-2 text-sm text-gray-400">
            Această pagină este disponibilă doar administratorilor.
          </p>
          <button
            type="button"
            onClick={() => base44.auth.redirectToLogin(window.location.href)}
            className="mt-6 inline-flex items-center justify-center rounded-full bg-blue-600 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-blue-500"
          >
            Autentificare
          </button>
        </div>
      </main>
    );
  }

  return children;
}