import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { isYouTubeUrl } from '@/lib/youtube';
import SectionFields, { nextKey } from './SectionFields';

/** Inline editor for a single section of a program day. */
export default function SectionEditor({ section, saving, onSave, onCancel }) {
  const [draft, setDraft] = useState(() => ({
    title: section?.title || '',
    content: section?.content || '',
    youtube_links: (section?.youtube_links || []).map((link) => ({
      key: nextKey(),
      label: link.label || '',
      url: link.url || '',
    })),
  }));
  const [error, setError] = useState('');

  const handleSave = () => {
    const title = draft.title.trim();
    const cleaned = draft.youtube_links.filter((link) => link.url.trim());
    if (!title && !draft.content.trim() && cleaned.length === 0) {
      setError('Completează titlul sau conținutul secțiunii.');
      return;
    }
    for (const link of cleaned) {
      if (!isYouTubeUrl(link.url.trim())) {
        setError(`Linkul „${link.url.trim()}” nu este un link YouTube valid.`);
        return;
      }
    }
    setError('');
    onSave({
      title,
      content: draft.content,
      youtube_links: cleaned.map((link) => ({ label: link.label.trim(), url: link.url.trim() })),
    });
  };

  return (
    <div className="rounded-xl border border-blue-500/40 bg-black/60 p-3">
      <SectionFields section={draft} onChange={(patch) => setDraft((prev) => ({ ...prev, ...patch }))} />
      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-50"
        >
          <Check className="h-3.5 w-3.5" />
          {saving ? 'Se salvează...' : 'Salvează'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="rounded-full border border-zinc-700 px-4 py-1.5 text-xs font-bold text-gray-200 hover:border-zinc-500"
        >
          Anulează
        </button>
      </div>
    </div>
  );
}