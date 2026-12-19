import React, { useEffect, useRef, useState } from 'react';
import { Camera, X } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import AvatarCropDialog from './AvatarCropDialog';

/** Round avatar with an edit overlay: uploads a private image and stores its URI on the user. */
export default function AvatarEditor({ user, size = 64 }) {
  const [uri, setUri] = useState(user?.avatar_uri || '');
  const [signed, setSigned] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pendingFile, setPendingFile] = useState(null);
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

  const handleFile = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Alege o imagine.');
      return;
    }
    setError('');
    setPendingFile(file);
  };

  const saveCropped = async (croppedFile) => {
    setPendingFile(null);
    setBusy(true);
    setError('');
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({
        file: croppedFile,
      });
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
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      <div
        className="flex h-full w-full items-center justify-center overflow-hidden rounded-full border border-zinc-700 bg-gradient-to-br from-blue-500 to-sky-400"
        style={{ fontSize: Math.round(size * 0.32) }}
      >
        {signed ? (
          <img src={signed} alt="Poza de profil" className="h-full w-full object-cover" />
        ) : (
          <span className="font-black text-white">{initials}</span>
        )}
      </div>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        aria-label={uri ? 'Schimbă poza de profil' : 'Alege poza de profil'}
        title={uri ? 'Schimbă poza de profil' : 'Alege poza de profil'}
        className="absolute -bottom-0.5 -right-0.5 flex h-7 w-7 items-center justify-center rounded-full border border-zinc-600 bg-zinc-900 text-sky-300 shadow-md transition hover:border-sky-400 hover:text-sky-200 disabled:opacity-50"
      >
        <Camera className="h-3.5 w-3.5" />
      </button>
      {uri && !busy && (
        <button
          type="button"
          onClick={removePhoto}
          aria-label="Șterge poza de profil"
          title="Șterge poza de profil"
          className="absolute -left-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full border border-zinc-600 bg-zinc-900 text-red-300 shadow-md transition hover:border-red-500/50"
        >
          <X className="h-3 w-3" />
        </button>
      )}
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
      <AvatarCropDialog
        file={pendingFile}
        open={Boolean(pendingFile)}
        onCancel={() => setPendingFile(null)}
        onConfirm={saveCropped}
      />
      {error && (
        <p className="absolute left-0 top-full mt-1 w-44 text-xs text-red-400">{error}</p>
      )}
    </div>
  );
}