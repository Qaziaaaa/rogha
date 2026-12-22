import {useEffect, useState, type FormEvent} from 'react';
import {adminSaveSettings} from '../../lib/api';
import type {SiteSettings} from '../../types/rogha';

interface AdminSettingsTabProps {
  settings: SiteSettings;
  dbConnected: boolean;
  onChanged: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function AdminSettingsTab({
  settings,
  dbConnected,
  onChanged,
  onToast,
}: AdminSettingsTabProps) {
  const [form, setForm] = useState<SiteSettings>({...settings});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm({...settings});
  }, [settings]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminSaveSettings(form);
      onToast('Settings saved.');
      await onChanged();
    } catch {
      onToast('Could not save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="clay-surface max-w-2xl space-y-5 p-5 sm:p-8">
      <div>
        <h2 className="font-serif text-xl font-bold text-[#3D2112] sm:text-2xl">Club settings</h2>
        <p className="mt-1 text-xs text-[#755E4D]">
          {dbConnected
            ? 'Connected to MongoDB. Events, photos, screenshots, and registrations persist permanently.'
            : 'Using temporary memory right now. Add MONGODB_URI in Secrets to persist data across restarts.'}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold text-[#5C3723]">City</label>
          <input
            type="text"
            value={form.city}
            onChange={(e) => setForm((p) => ({...p, city: e.target.value}))}
            className="clay-input mt-1.5 min-h-[44px] w-full px-3.5 py-2.5 text-base text-[#3D2112] sm:text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#5C3723]">Instagram URL</label>
          <input
            type="url"
            value={form.instagramUrl}
            onChange={(e) => setForm((p) => ({...p, instagramUrl: e.target.value}))}
            className="clay-input mt-1.5 min-h-[44px] w-full px-3.5 py-2.5 text-base text-[#3D2112] sm:text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#5C3723]">Contact email</label>
          <input
            type="email"
            value={form.contactEmail}
            onChange={(e) => setForm((p) => ({...p, contactEmail: e.target.value}))}
            className="clay-input mt-1.5 min-h-[44px] w-full px-3.5 py-2.5 text-base text-[#3D2112] sm:text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#5C3723]">Contact phone</label>
          <input
            type="text"
            value={form.contactPhone}
            onChange={(e) => setForm((p) => ({...p, contactPhone: e.target.value}))}
            className="clay-input mt-1.5 min-h-[44px] w-full px-3.5 py-2.5 text-base text-[#3D2112] sm:text-sm"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#5C3723]">Footer summary</label>
        <textarea
          rows={2}
          value={form.communityStatement}
          onChange={(e) => setForm((p) => ({...p, communityStatement: e.target.value}))}
          className="clay-input mt-1.5 w-full px-3.5 py-2.5 text-base text-[#3D2112] sm:text-sm"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#5C3723]">
          Default payment note
        </label>
        <textarea
          rows={2}
          value={form.defaultPaymentNote}
          onChange={(e) => setForm((p) => ({...p, defaultPaymentNote: e.target.value}))}
          className="clay-input mt-1.5 w-full px-3.5 py-2.5 text-base text-[#3D2112] sm:text-sm"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#5C3723]">About page text</label>
        <textarea
          rows={5}
          value={form.aboutParagraphs}
          onChange={(e) => setForm((p) => ({...p, aboutParagraphs: e.target.value}))}
          className="clay-input mt-1.5 w-full px-3.5 py-2.5 text-base text-[#3D2112] sm:text-sm"
        />
      </div>

      <button
        type="submit"
        disabled={saving}
        className="clay-btn-primary min-h-[48px] w-full px-6 text-sm font-semibold disabled:opacity-60 sm:min-h-[44px] sm:w-auto"
      >
        {saving ? 'Saving...' : 'Save settings'}
      </button>
    </form>
  );
}
