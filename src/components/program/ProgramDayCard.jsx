import React from 'react';
import YouTubeEmbed from './YouTubeEmbed';
import SectionResult from './SectionResult';
import { formatProgramDate } from '@/lib/programUtils';
import { annotatePercentages } from '@/lib/maxSuggestions';

export default function ProgramDayCard({ day, maxes, onResultSaved }) {
  const sections = day?.sections || [];

  return (
    <article className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3 sm:p-4 lg:rounded-3xl lg:p-7">
      <span className="inline-flex rounded-full border border-blue-500/30 bg-blue-500/10 px-2.5 py-0.5 text-[11px] font-bold text-sky-300 sm:px-3 sm:py-1 sm:text-xs">
        {formatProgramDate(day.date)}
      </span>
      {day.title && <h2 className="mt-2 text-xl font-black sm:text-2xl lg:mt-3 lg:text-3xl">{day.title}</h2>}
      {day.notes && (
        <p className="mt-2 whitespace-pre-line text-sm leading-6 text-gray-400 lg:mt-3">{day.notes}</p>
      )}

      <div className="mt-3 space-y-3 sm:mt-4 sm:space-y-4 lg:mt-6 lg:space-y-6">
        {sections.map((section, index) => (
          <section
            key={`${section.title}-${index}`}
            className="rounded-xl border border-zinc-800 bg-black/40 p-3 sm:p-4 lg:rounded-2xl lg:p-5"
          >
            {section.title && (
              <h3 className="text-base font-black text-sky-300 sm:text-lg">{section.title}</h3>
            )}
            {section.content && (
              <p className="mt-1.5 whitespace-pre-line text-[15px] leading-6 text-gray-200 sm:text-base sm:leading-7 lg:mt-2">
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
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:mt-4 lg:gap-4">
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