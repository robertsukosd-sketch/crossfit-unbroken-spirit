import React from 'react';
import { annotatePercentages } from '@/lib/maxSuggestions';
import { ergReference } from '@/lib/ergRecords';

const URL_SPLIT = /(https?:\/\/[^\s]+)/g;

function linkify(text, keyPrefix) {
  return text.split(URL_SPLIT).map((part, i) => {
    if (i % 2 === 0) return part;
    const match = part.match(/^(.*?)([),.;]+)?$/);
    const url = match[1];
    const tail = match[2] || '';
    return (
      <React.Fragment key={`${keyPrefix}-url-${i}`}>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="break-all text-sky-400 underline hover:text-sky-300"
        >
          {url}
        </a>
        {tail}
      </React.Fragment>
    );
  });
}

/** Section text with percentage hints and clickable links. */
export default function SectionContent({ content, title, maxes, className = '' }) {
  const segments = annotatePercentages(content, title, maxes);
  const refs = [
    ...new Set(
      String(content || '')
        .split('\n')
        .map((line) => ergReference(line))
        .filter(Boolean)
    ),
  ];
  return (
    <>
      <p className={className}>
        {segments.map((segment, index) =>
          segment.suggestion ? (
            <span key={index} className="font-bold text-orange-400">
              {segment.text}
            </span>
          ) : (
            <React.Fragment key={index}>{linkify(segment.text, index)}</React.Fragment>
          )
        )}
      </p>
      {refs.map((ref) => (
        <p key={ref} className="mt-1 text-[11px] leading-snug text-gray-500">
          Ref: {ref}
        </p>
      ))}
    </>
  );
}