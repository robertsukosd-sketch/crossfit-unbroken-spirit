import React, { useState } from 'react';
import { Plus, X, Link2, Check } from 'lucide-react';
import { isYouTubeUrl } from '@/lib/youtube';
import YouTubePreview from '@/components/program/YouTubePreview';

let keySeed = 0;
const nextKey = () => `k${Date.now()}-${keySeed++}`;

const inputClass =
  'w-full rounded-xl border border-zinc-700 bg-black px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none';

/** Inline editor for a single section of a program day. */
export default function SectionEditor({ section, saving, onSave, onCancel }) {
  const [title, setTitle] = useState(section?.title || '');
  const [content, setContent] = useState(section?.content || '');
  const [links, setLinks] = useState(() =>
    (section?.youtube_links || []).map((link) => ({
      key: nextKey(),
      label: link.label || '',
      url: link.url || '',
    }))
  );
  const [error, setError] = useState('');

  const updateLink = (index, patch) => {
    setLinks((prev) => prev.map((link, i) => (i === index ? { ...link, ...patch } : link)));
  };

  const removeLink = (index) => {
    setLinks((prev) => prev.filter((_, i) => i !== index));
  };

  const addLink = () => {
    setLinks((prev) => [...prev, { key: nextKey(), label: '', url: '' }]);
  };

  const handleSave = () => {
    const cleaned = links.filter((link) => link.url.trim());
    for (const link of cleaned) {
      if (!isYouTubeUrl(link.url.trim())) {
        setError(`Linkul „${link.url.trim()}” nu este un link YouTube valid.`);
        return;
      }
    }
    setError('');
    onSave({
      title: title.trim(),
      content,
      youtube_links: cleaned.map((link) => ({ label: link.label.trim(), url: link.url.trim() })),
    });
  };

  return (
    <div className="rounded-xl border border-blue-500/40 bg-black/60 p-3">
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Titlu secțiune"
        className={`${inputClass} font-bold`}
      />
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        rows={5}
        placeholder="Conținutul secțiunii"
        className={`${inputClass} mt-2`}
      />
      <div className="mt-2 space-y-2">
        {links.map((link, index) => (
          <div key={link.key} className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Link2 className="h-4 w-4 flex-shrink-0 text-sky-400" />
              <input
                value={link.label}
                onChange={(e) => updateLink(index, { label: e.target.value })}
                placeholder="Titlu video (opțional)"
                className={`${inputClass} sm:w-40`}
              />
              <input
                value={link.url}
                onChange={(e) => updateLink(index, { url: e.target.value })}
                placeholder="Link YouTube"
                className={`${inputClass} flex-1`}
              />
              <button
                type="button"
                onClick={() => removeLink(index)}
                className="rounded-full border border-zinc-700 p-2 text-gray-300 hover:border-red-500/50 hover:text-red-300"
                aria-label="Șterge linkul"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {isYouTubeUrl(link.url) && <YouTubePreview url={link.url} label={link.label} />}
          </div>
        ))}
        <button
          type="button"
          onClick={addLink}
          className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-3 py-1.5 text-xs font-bold text-gray-200 hover:border-blue-500 hover:text-sky-300"
        >
          <Plus className="h-3.5 w-3.5" />
          Link YouTube
        </button>
      </div>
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