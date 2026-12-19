import React, { useState } from 'react';
import { Play, ExternalLink } from 'lucide-react';
import { getYouTubeId } from '@/lib/youtube';

export default function YouTubeEmbed({ url, label }) {
  const [playing, setPlaying] = useState(false);
  const id = getYouTubeId(url);
  if (!id) return null;

  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900">
      <div className="relative aspect-video">
        {playing ? (
          <iframe
            title={label || 'YouTube video'}
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
            className="absolute inset-0 h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            className="group absolute inset-0 h-full w-full"
            aria-label={`Redă ${label || 'videoclipul'}`}
          >
            <img
              src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
              alt={label || 'Miniatură video'}
              className="h-full w-full object-cover opacity-80 transition group-hover:opacity-100"
              loading="lazy"
            />
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg transition group-hover:scale-110">
                <Play className="h-6 w-6 fill-current" />
              </span>
            </span>
          </button>
        )}
      </div>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-between gap-2 px-4 py-2 text-sm text-gray-300 transition hover:text-sky-300"
      >
        <span className="truncate">{label || 'Vezi pe YouTube'}</span>
        <ExternalLink className="h-3.5 w-3.5 flex-shrink-0" />
      </a>
    </div>
  );
}