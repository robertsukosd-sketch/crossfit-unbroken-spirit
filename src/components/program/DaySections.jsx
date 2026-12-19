import React, { useEffect, useState } from 'react';
import YouTubePreview from '@/components/program/YouTubePreview';
import SectionResult from '@/components/program/SectionResult';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { annotatePercentages } from '@/lib/maxSuggestions';

/** Notes + ordered sections (title, content, YouTube previews) of a program day. */
export default function DaySections({ day }) {
  const { user } = useAuth();
  const [maxes, setMaxes] = useState({});

  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    (async () => {
      const page = await base44.entities.MemberMax.filter(
        { created_by_id: user.id },
        { limit: 100 }
      );
      const map = {};
      for (const record of page.items || []) map[record.movement] = record.value;
      if (active) setMaxes(map);
    })();
    return () => {
      active = false;
    };
  }, [user?.id]);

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
                  {annotatePercentages(section.content, section.title, maxes).map(
                    (segment, segIndex) =>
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
              <SectionResult day={day} section={section} index={index} />
            </div>
          ))}
        </div>
      )}
    </>
  );
}