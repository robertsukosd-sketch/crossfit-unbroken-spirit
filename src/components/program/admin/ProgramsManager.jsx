import React, { useState } from 'react';
import { Plus, Trash2, Power, Pencil, Star } from 'lucide-react';
import { base44 } from '@/api/base44Client';

export default function ProgramsManager({ programs, onChanged, defaultProgramId = '', onSetDefault }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const startEdit = (program) => {
    setError('');
    setEditingId(program.id);
    setEditName(program.name || '');
    setEditDescription(program.description || '');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditName('');
    setEditDescription('');
  };

  const saveEdit = async (program) => {
    const trimmed = editName.trim();
    if (!trimmed) {
      setError('Introdu numele programului.');
      return;
    }
    setSavingEdit(true);
    setError('');
    try {
      await base44.entities.TrainingProgram.update(program.id, {
        name: trimmed,
        description: editDescription.trim(),
      });
      cancelEdit();
      await onChanged();
    } catch (e) {
      setError(e.message || 'Nu am putut salva programul.');
    }
    setSavingEdit(false);
  };

  const create = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Introdu numele programului.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await base44.entities.TrainingProgram.create({
        name: trimmed,
        description: description.trim(),
        is_active: true,
      });
      setName('');
      setDescription('');
      await onChanged();
    } catch (e) {
      setError(e.message || 'Nu am putut salva programul.');
    }
    setBusy(false);
  };

  const toggle = async (program) => {
    setError('');
    try {
      await base44.entities.TrainingProgram.update(program.id, { is_active: !program.is_active });
      await onChanged();
    } catch (e) {
      setError(e.message || 'Nu am putut actualiza programul.');
    }
  };

  const remove = async (program) => {
    if (!window.confirm(`Ștergi programul „${program.name}”?`)) return;
    setError('');
    try {
      await base44.entities.TrainingProgram.delete(program.id);
      await base44.entities.ProgramDay.deleteMany({ program_id: program.id });
      await base44.entities.AccessRequest.updateMany(
        { program_id: program.id },
        { $set: { program_id: '' } }
      );
      await onChanged();
    } catch (e) {
      setError(e.message || 'Nu am putut șterge programul.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
        <h3 className="text-lg font-black">Adaugă program</h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nume program (ex. Program Forță)"
            className="rounded-xl border border-zinc-700 bg-black px-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none"
          />
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Descriere scurtă (opțional)"
            className="rounded-xl border border-zinc-700 bg-black px-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={create}
          disabled={busy}
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-500 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          {busy ? 'Se salvează...' : 'Adaugă program'}
        </button>
        {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
      </div>

      <div className="space-y-3">
        {programs.length === 0 && (
          <p className="text-sm text-gray-400">Nu există programe încă. Creează primul program mai sus.</p>
        )}
        {programs.map((program) => (
          <div
            key={program.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4"
          >
            {editingId === program.id ? (
              <>
                <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="Nume program"
                    className="rounded-xl border border-zinc-700 bg-black px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none"
                  />
                  <input
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    placeholder="Descriere scurtă (opțional)"
                    className="rounded-xl border border-zinc-700 bg-black px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => saveEdit(program)}
                    disabled={savingEdit}
                    className="rounded-full bg-blue-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-50"
                  >
                    {savingEdit ? 'Se salvează...' : 'Salvează'}
                  </button>
                  <button
                    type="button"
                    onClick={cancelEdit}
                    className="rounded-full border border-zinc-700 px-4 py-1.5 text-xs font-bold text-gray-200 hover:border-zinc-500"
                  >
                    Anulează
                  </button>
                </div>
              </>
            ) : (
              <>
                <div>
                  <p className="font-bold text-white">{program.name}</p>
                  {program.description && (
                    <p className="text-sm text-gray-400">{program.description}</p>
                  )}
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-bold ${
                        program.is_active
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-zinc-700 text-zinc-300'
                      }`}
                    >
                      {program.is_active ? 'Activ' : 'Inactiv'}
                    </span>
                    {defaultProgramId === program.id && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/15 px-2 py-0.5 text-xs font-bold text-sky-300">
                        <Star className="h-3 w-3 fill-current" />
                        Implicit
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {onSetDefault && (
                    <button
                      type="button"
                      onClick={() => onSetDefault(program.id)}
                      disabled={defaultProgramId === program.id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-3 py-1.5 text-xs font-bold text-gray-200 hover:border-blue-500 hover:text-sky-300 disabled:opacity-50"
                    >
                      <Star className="h-3.5 w-3.5" />
                      {defaultProgramId === program.id ? 'Program implicit' : 'Setează implicit'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => startEdit(program)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-3 py-1.5 text-xs font-bold text-gray-200 hover:border-blue-500 hover:text-sky-300"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Editează
                  </button>
                  <button
                    type="button"
                    onClick={() => toggle(program)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 px-3 py-1.5 text-xs font-bold text-gray-200 hover:border-blue-500 hover:text-sky-300"
                  >
                    <Power className="h-3.5 w-3.5" />
                    {program.is_active ? 'Dezactivează' : 'Activează'}
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(program)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-red-500/40 px-3 py-1.5 text-xs font-bold text-red-300 hover:bg-red-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Șterge
                  </button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}