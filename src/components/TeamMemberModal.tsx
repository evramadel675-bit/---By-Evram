import React, { useEffect, useState } from 'react';
import { UserCog, UserPlus, X } from 'lucide-react';
import { TeamMember } from '../types';

interface TeamMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (payload: { name: string; jobTitle: string; memberId?: string }) => void;
  editingMember?: TeamMember | null;
}

export const TeamMemberModal: React.FC<TeamMemberModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editingMember,
}) => {
  const [name, setName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setName(editingMember ? editingMember.name : '');
      setJobTitle(editingMember ? editingMember.jobTitle : '');
      setError('');
    }
  }, [isOpen, editingMember]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('يرجى إدخال اسم عضو الفريق.');
      return;
    }
    if (!jobTitle.trim()) {
      setError('يرجى إدخال المسمى الوظيفي.');
      return;
    }

    onSave({
      name: name.trim(),
      jobTitle: jobTitle.trim(),
      memberId: editingMember?.id,
    });
    onClose();
  };

  const isEditing = !!editingMember;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="member-modal-title"
        className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-white p-6 shadow-xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 bg-slate-300 rounded-full mx-auto mb-4" />
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0F2942]/10 text-[#0F2942]">
              {isEditing ? <UserCog className="h-5 w-5" /> : <UserPlus className="h-5 w-5" />}
            </div>
            <h2 id="member-modal-title" className="text-lg font-bold text-slate-900">
              {isEditing ? 'تعديل بيانات عضو الفريق' : 'إضافة عضو فريق جديد'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="member-name" className="block text-sm font-semibold text-slate-800 mb-1.5">
              الاسم
            </label>
            <input
              id="member-name"
              type="text"
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="مثال: أحمد محمود"
              className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
            />
          </div>

          <div>
            <label htmlFor="member-job" className="block text-sm font-semibold text-slate-800 mb-1.5">
              المسمى الوظيفي
            </label>
            <input
              id="member-job"
              type="text"
              value={jobTitle}
              onChange={(e) => {
                setJobTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="مثال: مهندس موقع / فني صيانة / مشرف"
              className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
            />
          </div>

          {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              className="flex-1 min-h-[44px] rounded-lg bg-[#0F2942] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#173A5E] transition-colors cursor-pointer"
            >
              {isEditing ? 'حفظ التعديلات' : 'إضافة العضو'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
