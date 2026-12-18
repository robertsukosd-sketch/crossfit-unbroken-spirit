import React from 'react';
import { Play } from 'lucide-react';
import { getYouTubeId } from '@/lib/youtube';

/**
 * Compact YouTube preview card sized for phones (16:9 thumbnail).
 * Opens the video on YouTube in a new tab.
 */
export default function YouTubePreview({ url, label, className = '' }) {
  const id = getYouTubeId(url);
  if (!id) return null;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`group block w-40 overflow-hidden rounded-xl border border-zinc-800 bg-black transition hover:border-blue-500/60 sm:w-48 ${className}`}
    >
      <span className="relative block aspect-video">
        <img
          src={`https://i.ytimg.com/vi/${id}/mqdefault.jpg`}
          alt={label || 'Previzualizare video'}
          className="h-full w-full object-cover opacity-85 transition group-hover:opacity-100"
          loading="lazy"
        />
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600/90 text-white shadow transition group-hover:scale-110">
            <Play className="h-4 w-4 fill-current" />
          </span>
        </span>
      </span>
      {label && (
        <span className="block truncate px-2 py-1.5 text-[11px] font-bold text-gray-300">
          {label}
        </span>
      )}
    </a>
  );
}