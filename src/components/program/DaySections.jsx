import React from 'react';
import YouTubePreview from '@/components/program/YouTubePreview';

/** Notes + ordered sections (title, content, YouTube previews) of a program day. */
export default function DaySections({ day }) {
  if (!day) return null;
  const sections = day.sections || [];

  return (
    <>
      {day.notes && (
        <p className="mt-2 whitespace-pre-line text-xs leading-5 text-gray-400">{day.notes}</p>
      )}
      {sections.length > 0 && (
        <div className="mt-3 space-y-2">
          {sections.map((section, index) => (
            <div key={`${day.id || day.date}-${index}`} className="rounded-xl border border-zinc-800 bg-black/40 p-3">
              {section.title && <p className="text-sm font-bold text-sky-300">{section.title}</p>}
              {section.content && (
                <p className="mt-1 whitespace-pre-line text-xs leading-5 text-gray-300">
                  {section.content}
                </p>
              )}
              {(section.youtube_links || []).length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {section.youtube_links.map((link, linkIndex) => (
                    <YouTubePreview
                      key={`${day.id || day.date}-${index}-${linkIndex}`}
                      url={link.url}
                      label={link.label}
                    />
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}