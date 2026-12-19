import React, { useEffect, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import YouTubePreview from '@/components/program/YouTubePreview';
import SectionResult from '@/components/program/SectionResult';
import SectionContent from '@/components/program/SectionContent';
import SectionEditor from '@/components/program/admin/SectionEditor';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';

/** Notes + ordered sections (title, content, YouTube previews) of a program day. */
export default function DaySections({ day, onSaveSection, onDeleteSection }) {
  const { user } = useAuth();
  const [maxes, setMaxes] = useState({});
  const [editingIndex, setEditingIndex] = useState(null);
  const [saving, setSaving] = useState(false);
  const canManage = Boolean(onSaveSection || onDeleteSection);

  useEffect(() => {
    setEditingIndex(null);
  }, [day?.id]);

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

  const handleSave = async (index, data) => {
    setSaving(true);
    const ok = await onSaveSection(index, data);
    if (ok) setEditingIndex(null);
    setSaving(false);
  };

  return (
    <>
      {day.notes && (
        <p className="mt-2 whitespace-pre-line text-xs leading-5 text-gray-400">{day.notes}</p>
      )}
      {sections.length > 0 && (
        <div className="mt-3 space-y-2">
          {sections.map((section, index) => (
            <div
              key={`${day.id || day.date}-${index}`}
              className="rounded-xl border border-zinc-800 bg-black/40 p-3"
            >
              {editingIndex === index ? (
                <SectionEditor
                  key={`editor-${index}`}
                  section={section}
                  saving={saving}
                  onSave={(data) => handleSave(index, data)}
                  onCancel={() => setEditingIndex(null)}
                />
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    {section.title ? (
                      <p className="text-sm font-bold text-sky-300">{section.title}</p>
                    ) : (
                      <span />
                    )}
                    {canManage && (
                      <div className="flex flex-shrink-0 items-center gap-1">
                        {onSaveSection && (
                          <button
                            type="button"
                            onClick={() => setEditingIndex(index)}
                            aria-label="Editează secțiunea"
                            title="Editează secțiunea"
                            className="rounded-full border border-zinc-700 p-1.5 text-gray-300 hover:border-blue-500 hover:text-sky-300"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {onDeleteSection && (
                          <button
                            type="button"
                            onClick={() => onDeleteSection(index)}
                            aria-label="Șterge secțiunea"
                            title="Șterge secțiunea"
                            className="rounded-full border border-red-500/40 p-1.5 text-red-300 hover:bg-red-500/10"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  {section.content && (
                    <SectionContent
                      content={section.content}
                      title={section.title}
                      maxes={maxes}
                      className="mt-1 whitespace-pre-line text-xs leading-5 text-gray-300"
                    />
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
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}