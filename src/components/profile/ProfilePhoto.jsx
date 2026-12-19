import React, { useEffect, useRef, useState } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';

/** Profile photo picker: uploads a private image and stores its file URI on the user. */
export default function ProfilePhoto({ user }) {
  const [uri, setUri] = useState(user?.avatar_uri || '');
  const [signed, setSigned] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  const name = user?.full_name || user?.email || '';
  const initials =
    name
      .split(/[\s.@_-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || '?';

  useEffect(() => {
    let active = true;
    if (!uri) {
      setSigned('');
      return undefined;
    }
    base44.integrations.Core.CreateFileSignedUrl({ file_uri: uri, expires_in: 3600 })
      .then((res) => {
        if (active) setSigned(res?.signed_url || '');
      })
      .catch(() => {
        if (active) setSigned('');
      });
    return () => {
      active = false;
    };
  }, [uri]);

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Alege o imagine.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      await base44.auth.updateMe({ avatar_uri: file_uri });
      setUri(file_uri);
    } catch (e) {
      setError(e?.message || 'Nu am putut salva poza.');
    }
    setBusy(false);
  };

  const removePhoto = async () => {
    setBusy(true);
    setError('');
    try {
      await base44.auth.updateMe({ avatar_uri: '' });
      setUri('');
    } catch (e) {
      setError(e?.message || 'Nu am putut șterge poza.');
    }
    setBusy(false);
  };

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
      <div className="flex items-center gap-4">
        <div className="flex h-20 w-20 flex-shrink-0 items-center justify-center overflow-hidden rounded-full border border-zinc-700 bg-gradient-to-br from-blue-500 to-sky-400">
          {signed ? (
            <img src={signed} alt="Poza de profil" className="h-full w-full object-cover" />
          ) : (
            <span className="text-xl font-black text-white">{initials}</span>
          )}
        </div>
        <div className="min-w-0">
          <h2 className="text-lg font-black">Poza de profil</h2>
          <p className="mt-0.5 text-xs text-gray-400">
            Apare în profilul tău și în tabelul de rezultate al antrenorului.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-3 py-1.5 text-xs font-bold text-gray-200 hover:border-blue-500 hover:text-sky-300 disabled:opacity-50"
            >
              <Camera className="h-3.5 w-3.5" />
              {busy ? 'Se încarcă...' : uri ? 'Schimbă poza' : 'Alege poza'}
            </button>
            {uri && !busy && (
              <button
                type="button"
                onClick={removePhoto}
                className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-3 py-1.5 text-xs font-bold text-red-300 hover:border-red-500/50 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Șterge poza
              </button>
            )}
          </div>
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFile}
      />
      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
    </section>
  );
}