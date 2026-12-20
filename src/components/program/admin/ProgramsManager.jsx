import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Power, Pencil, Star, Layers, ChevronDown, ChevronUp, UserPlus, UserCheck } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import TableActionButton from './TableActionButton';

const todayISO = () => new Date().toISOString().slice(0, 10);
const addMonth = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(d, lastDay))).toISOString().slice(0, 10);
};

export default function ProgramsManager({ programs, onChanged, defaultProgramId = '', onSetDefault }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [me, setMe] = useState(null);
  const [myRequest, setMyRequest] = useState(null);
  const [assigningId, setAssigningId] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      const user = await base44.auth.me().catch(() => null);
      if (!active || !user) return;
      setMe(user);
      const res = await base44.entities.AccessRequest.filter(
        { user_id: user.id },
        { sort: '-created_date', limit: 1 }
      );
      const items = Array.isArray(res) ? res : res?.items || [];
      if (active) setMyRequest(items[0] || null);
    })().catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const assignToMe = async (program) => {
    if (!me?.id) return;
    setError('');
    setNotice('');
    setAssigningId(program.id);
    try {
      const today = todayISO();
      if (myRequest) {
        const data = { status: 'approved', program_id: program.id };
        if (!myRequest.approved_date) data.approved_date = today;
        if (!myRequest.next_payment_date) {
          data.next_payment_date = addMonth(data.approved_date || today);
        }
        const updated = await base44.entities.AccessRequest.update(myRequest.id, data);
        setMyRequest(updated && updated.id ? updated : { ...myRequest, ...data });
      } else {
        const created = await base44.entities.AccessRequest.create({
          user_id: me.id,
          user_email: me.email || '',
          user_name: me.full_name || me.email || '',
          status: 'approved',
          program_id: program.id,
          approved_date: today,
          next_payment_date: addMonth(today),
        });
        setMyRequest(created);
      }
      setNotice(`You are now following "${program.name}". Open the member page to see it and log your results.`);
      if (onChanged) await onChanged();
    } catch (e) {
      setError(e.message || 'Could not assign the program to you.');
    }
    setAssigningId('');
  };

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
      setError('Enter the program name.');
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
      setError(e.message || 'Could not save the program.');
    }
    setSavingEdit(false);
  };

  const create = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter the program name.');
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
      setError(e.message || 'Could not save the program.');
    }
    setBusy(false);
  };

  const toggle = async (program) => {
    setError('');
    try {
      await base44.entities.TrainingProgram.update(program.id, { is_active: !program.is_active });
      await onChanged();
    } catch (e) {
      setError(e.message || 'Could not update the program.');
    }
  };

  const remove = async (program) => {
    if (!window.confirm(`Delete the program "${program.name}"?`)) return;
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
      setError(e.message || 'Could not delete the program.');
    }
  };

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
        <button
          type="button"
          onClick={() => setAddOpen((v) => !v)}
          aria-expanded={addOpen}
          className="flex w-full items-start gap-3 text-left"
        >
          <Layers className="mt-0.5 h-5 w-5 flex-shrink-0 text-sky-400" />
          <h3 className="min-w-0 flex-1 text-lg font-black">Add program</h3>
          <span className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-zinc-700 text-gray-300">
            {addOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </span>
        </button>
        {addOpen && (
        <>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Program name (e.g. Strength Program)"
            className="rounded-xl border border-zinc-700 bg-black px-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none"
          />
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description (optional)"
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
          {busy ? 'Saving...' : 'Add program'}
        </button>
        </>
        )}
        {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
        {notice && <p className="mt-3 text-sm text-sky-300">{notice}</p>}
      </section>

      <div className="overflow-x-auto rounded-2xl border border-zinc-800">
        <table className="block w-full border-collapse text-xs sm:table sm:min-w-[520px]">
          <thead className="hidden sm:table-header-group">
            <tr className="bg-zinc-900/80 text-left">
              {['Program', 'Status', 'Default', 'Actions'].map((label) => (
                <th
                  key={label}
                  className={`whitespace-nowrap px-2 py-2 text-[11px] font-bold uppercase tracking-wide text-sky-300 ${
                    label === 'Actions' ? 'text-right' : ''
                  }`}
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="block sm:table-row-group">
            {programs.length === 0 && (
              <tr className="block sm:table-row">
                <td colSpan={4} className="block px-2 py-4 text-sm text-gray-400 sm:table-cell">
                  No programs yet. Create the first one above.
                </td>
              </tr>
            )}
            {programs.map((program) => {
              const isDefault = defaultProgramId === program.id;
              if (editingId === program.id) {
                return (
                  <tr key={program.id} className="block border-t border-zinc-800 sm:table-row">
                    <td colSpan={4} className="block px-2 py-2 sm:table-cell">
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          placeholder="Program name"
                          className="min-w-[140px] flex-1 rounded-lg border border-zinc-700 bg-black px-2 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none"
                        />
                        <input
                          value={editDescription}
                          onChange={(e) => setEditDescription(e.target.value)}
                          placeholder="Short description (optional)"
                          className="min-w-[140px] flex-1 rounded-lg border border-zinc-700 bg-black px-2 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => saveEdit(program)}
                          disabled={savingEdit}
                          className="rounded-full bg-blue-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-blue-500 disabled:opacity-50"
                        >
                          {savingEdit ? 'Saving...' : 'Save'}
                        </button>
                        <button
                          type="button"
                          onClick={cancelEdit}
                          className="rounded-full border border-zinc-700 px-3 py-1.5 text-[11px] font-bold text-gray-200 hover:border-zinc-500"
                        >
                          Cancel
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              }
              return (
                <tr
                  key={program.id}
                  className="flex flex-wrap items-center gap-x-2 gap-y-1.5 border-t border-zinc-800 px-2 py-2.5 align-middle sm:table-row sm:gap-0 sm:px-0 sm:py-0"
                >
                  <td className="min-w-0 flex-1 px-0 py-0 sm:table-cell sm:max-w-[220px] sm:px-2 sm:py-2.5">
                    <span
                      className="block truncate font-bold text-white"
                      title={program.name || ''}
                    >
                      {program.name}
                    </span>
                    {program.description && (
                      <span
                        className="block truncate text-[11px] text-gray-400"
                        title={program.description}
                      >
                        {program.description}
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-0 py-0 sm:table-cell sm:px-2 sm:py-2.5">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        program.is_active
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-zinc-700 text-zinc-300'
                      }`}
                    >
                      {program.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-0 py-0 sm:table-cell sm:px-2 sm:py-2.5">
                    {isDefault ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/15 px-2 py-0.5 text-[11px] font-bold text-sky-300">
                        <Star className="h-3 w-3 fill-current" />
                        Default
                      </span>
                    ) : (
                      <span className="text-gray-600">—</span>
                    )}
                  </td>
                  <td className="w-full px-0 py-0 sm:table-cell sm:w-auto sm:px-2 sm:py-2.5">
                    <div className="flex items-center justify-end gap-1">
                      {onSetDefault && (
                        <TableActionButton
                          label={isDefault ? 'Default program' : 'Set as default'}
                          onClick={() => onSetDefault(program.id)}
                          disabled={isDefault}
                          labelOnTouch={false}
                        >
                          <Star className="h-3.5 w-3.5" />
                        </TableActionButton>
                      )}
                      <TableActionButton
                        label={
                          myRequest?.status === 'approved' && myRequest?.program_id === program.id
                            ? 'Assigned to you'
                            : 'Assign to me'
                        }
                        tone="success"
                        onClick={() => assignToMe(program)}
                        disabled={
                          assigningId === program.id ||
                          (myRequest?.status === 'approved' && myRequest?.program_id === program.id)
                        }
                        labelOnTouch={false}
                      >
                        {myRequest?.status === 'approved' && myRequest?.program_id === program.id ? (
                          <UserCheck className="h-3.5 w-3.5" />
                        ) : (
                          <UserPlus className="h-3.5 w-3.5" />
                        )}
                      </TableActionButton>
                      <TableActionButton
                        label="Edit"
                        onClick={() => startEdit(program)}
                        labelOnTouch={false}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </TableActionButton>
                      <TableActionButton
                        label={program.is_active ? 'Deactivate' : 'Activate'}
                        onClick={() => toggle(program)}
                        labelOnTouch={false}
                      >
                        <Power className="h-3.5 w-3.5" />
                      </TableActionButton>
                      <TableActionButton
                        label="Delete"
                        tone="danger"
                        onClick={() => remove(program)}
                        labelOnTouch={false}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </TableActionButton>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}