import React from 'react';
import YouTubeEmbed from './YouTubeEmbed';
import SectionResult from './SectionResult';
import { formatProgramDate } from '@/lib/programUtils';
import { annotatePercentages } from '@/lib/maxSuggestions';

export default function ProgramDayCard({ day, maxes, onResultSaved }) {
  const sections = day?.sections || [];

  return (
    <article className="rounded-3xl border border-zinc-800 bg-zinc-900/60 p-5 sm:p-7">
      <span className="inline-flex rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-bold text-sky-300">
        {formatProgramDate(day.date)}
      </span>
      {day.title && <h2 className="mt-3 text-2xl font-black sm:text-3xl">{day.title}</h2>}
      {day.notes && (
        <p className="mt-3 whitespace-pre-line text-sm leading-6 text-gray-400">{day.notes}</p>
      )}

      <div className="mt-6 space-y-6">
        {sections.map((section, index) => (
          <section
            key={`${section.title}-${index}`}
            className="rounded-2xl border border-zinc-800 bg-black/40 p-4 sm:p-5"
          >
            {section.title && (
              <h3 className="text-lg font-black text-sky-300">{section.title}</h3>
            )}
            {section.content && (
              <p className="mt-2 whitespace-pre-line text-sm leading-7 text-gray-200 sm:text-base">
                {annotatePercentages(section.content, section.title, maxes).map((segment, segIndex) =>
                  segment.suggestion ? (
                    <span key={segIndex} className="font-bold text-orange-400">
                      {segment.text}
                    </span>
                  ) : (
                    <React.Fragment key={segIndex}>{segment.text}</React.Fragment>
                  )
                )}
              </p>
            )}
            {(section.youtube_links || []).length > 0 && (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {section.youtube_links.map((link, linkIndex) => (
                  <YouTubeEmbed key={`${link.url}-${linkIndex}`} url={link.url} label={link.label} />
                ))}
              </div>
            )}
            <SectionResult day={day} section={section} index={index} onSaved={onResultSaved} />
          </section>
        ))}
        {sections.length === 0 && (
          <p className="text-sm text-gray-400">Ziua nu are încă secțiuni publicate.</p>
        )}
      </div>
    </article>
  );
}