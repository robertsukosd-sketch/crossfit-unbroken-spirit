import React from 'react';
import { Plus, X, Link2 } from 'lucide-react';
import { isYouTubeUrl } from '@/lib/youtube';
import YouTubePreview from '@/components/program/YouTubePreview';

export const inputClass =
  'w-full rounded-xl border border-zinc-700 bg-black px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none';

let keySeed = 0;
export const nextKey = () => `k${Date.now()}-${keySeed++}`;

/** Shared title / content / YouTube links fields for editing one program section. */
export default function SectionFields({ section, onChange, onRemove }) {
  const links = section.youtube_links || [];

  const updateLink = (index, patch) => {
    onChange({
      youtube_links: links.map((link, i) => (i === index ? { ...link, ...patch } : link)),
    });
  };

  const removeLink = (index) => {
    onChange({ youtube_links: links.filter((_, i) => i !== index) });
  };

  const addLink = () => {
    onChange({ youtube_links: [...links, { key: nextKey(), label: '', url: '' }] });
  };

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <input
          value={section.title || ''}
          onChange={(e) => onChange({ title: e.target.value })}
          placeholder="Titlu secțiune (ex. Încălzire, Forță, WOD)"
          className={`${inputClass} font-bold`}
        />
        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="rounded-full border border-red-500/40 p-2 text-red-300 hover:bg-red-500/10"
            aria-label="Șterge secțiunea"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <textarea
        value={section.content || ''}
        onChange={(e) => onChange({ content: e.target.value })}
        rows={5}
        placeholder="Conținutul secțiunii"
        className={`${inputClass} mt-2`}
      />

      <div className="mt-2 space-y-2">
        {links.map((link, index) => (
          <div key={link.key || index} className="space-y-2">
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
    </>
  );
}