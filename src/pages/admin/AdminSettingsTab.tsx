import {useEffect, useState, type FormEvent} from 'react';
import {ArrowDown, ArrowUp} from 'lucide-react';
import {adminSaveSettings} from '../../lib/api';
import {ImageUploadField} from '../../components/ImageUploadField';
import {
  DEFAULT_SITE_SETTINGS,
  type Collaborator,
  type SiteSettings,
  type TeamMember,
} from '../../types/rogha';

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
  const normalizeForm = (input: SiteSettings): SiteSettings => {
    const teamMembers = Array.isArray(input.teamMembers) ? [...input.teamMembers] : [];
    while (teamMembers.length < 2) {
      teamMembers.push({
        ...(DEFAULT_SITE_SETTINGS.teamMembers[teamMembers.length] || {
          name: '',
          role: '',
          bio: '',
          imageUrl: '',
        }),
      });
    }
    return {
      ...input,
      teamMembers: teamMembers.slice(0, 2),
      collaborators: Array.isArray(input.collaborators) ? [...input.collaborators] : [],
    };
  };

  const [form, setForm] = useState<SiteSettings>(() => normalizeForm(settings));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(normalizeForm(settings));
  }, [settings]);

  const updateTeamMember = (index: number, patch: Partial<TeamMember>) => {
    setForm((prev) => ({
      ...prev,
      teamMembers: prev.teamMembers.map((member, i) =>
        i === index ? {...member, ...patch} : member
      ),
    }));
  };

  const updateCollaborator = (index: number, patch: Partial<Collaborator>) => {
    setForm((prev) => ({
      ...prev,
      collaborators: prev.collaborators.map((collab, i) =>
        i === index ? {...collab, ...patch} : collab
      ),
    }));
  };

  const addCollaborator = () => {
    setForm((prev) => ({
      ...prev,
      collaborators: [
        ...prev.collaborators,
        {name: '', logoUrl: '', note: '', url: ''},
      ].slice(0, 12),
    }));
  };

  const removeCollaborator = (index: number) => {
    setForm((prev) => ({
      ...prev,
      collaborators: prev.collaborators.filter((_, i) => i !== index),
    }));
  };

  const moveCollaborator = (index: number, direction: -1 | 1) => {
    setForm((prev) => {
      const next = [...prev.collaborators];
      const target = index + direction;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return {...prev, collaborators: next};
    });
  };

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
    <form onSubmit={handleSave} className="clay-surface max-w-3xl space-y-5 p-5 sm:p-8">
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


      <div className="border-t border-[#DFD0B8] pt-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="font-serif text-lg font-bold text-[#3D2112]">Team members</h3>
            <p className="text-xs text-[#755E4D]">
              Shown as two cards at the bottom of the About page.
            </p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {form.teamMembers.map((member, index) => (
            <div
              key={index}
              className="space-y-3 rounded-[14px] border border-[#DFD0B8] bg-[#FAF5EC] p-4"
            >
              <p className="text-xs font-semibold text-[#B86128]">Team member {index + 1}</p>
              <ImageUploadField
                label="Photo"
                value={member.imageUrl}
                onChange={(url) => updateTeamMember(index, {imageUrl: url})}
                aspectClassName="aspect-[4/3]"
                hint="JPG, PNG, or WebP. Resized automatically."
              />
              <div>
                <label className="block text-xs font-semibold text-[#5C3723]">Name</label>
                <input
                  type="text"
                  value={member.name}
                  onChange={(e) => updateTeamMember(index, {name: e.target.value})}
                  placeholder="Full name"
                  className="clay-input mt-1.5 min-h-[44px] w-full px-3.5 py-2.5 text-base text-[#3D2112] sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C3723]">Role</label>
                <input
                  type="text"
                  value={member.role}
                  onChange={(e) => updateTeamMember(index, {role: e.target.value})}
                  placeholder="e.g. Founder & Organizer"
                  className="clay-input mt-1.5 min-h-[44px] w-full px-3.5 py-2.5 text-base text-[#3D2112] sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C3723]">Short bio</label>
                <textarea
                  rows={3}
                  value={member.bio}
                  onChange={(e) => updateTeamMember(index, {bio: e.target.value})}
                  placeholder="One or two lines about this member"
                  className="clay-input mt-1.5 w-full px-3.5 py-2.5 text-base text-[#3D2112] sm:text-sm"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-[#DFD0B8] pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-serif text-lg font-bold text-[#3D2112]">
              Collaboration record{' '}
              <span className="font-sans text-xs font-medium text-[#755E4D]">
                ({form.collaborators.length}/12)
              </span>
            </h3>
            <p className="text-xs text-[#755E4D]">
              A professional track of the people, venues, and organizations Rogha has worked with.
              Shown at the bottom of the home page. Each entry needs a name or logo; blank entries
              are ignored when saved.
            </p>
          </div>
          <button
            type="button"
            onClick={addCollaborator}
            disabled={form.collaborators.length >= 12}
            className="clay-btn-secondary inline-flex min-h-[38px] items-center gap-1.5 px-3.5 text-xs font-semibold disabled:opacity-50"
          >
            + Add collaborator
          </button>
        </div>
        {form.collaborators.length === 0 ? (
          <p className="mt-4 rounded-[12px] border border-dashed border-[#D6C3A5] bg-[#FAF5EC] px-4 py-3 text-xs text-[#755E4D]">
            No collaborators recorded yet. Add each partner once, with an optional note about the collaboration.
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            {form.collaborators.map((collab, index) => (
              <div
                key={index}
                className="space-y-3 rounded-[14px] border border-[#DFD0B8] bg-[#FAF5EC] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#B86128]">
                    Collaborator {index + 1}
                  </p>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => moveCollaborator(index, -1)}
                      disabled={index === 0}
                      aria-label={`Move collaborator ${index + 1} up`}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 text-xs font-medium text-[#755E4D] hover:text-[#B86128] disabled:opacity-40"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                      <span>Up</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => moveCollaborator(index, 1)}
                      disabled={index === form.collaborators.length - 1}
                      aria-label={`Move collaborator ${index + 1} down`}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 text-xs font-medium text-[#755E4D] hover:text-[#B86128] disabled:opacity-40"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                      <span>Down</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeCollaborator(index)}
                      className="inline-flex min-h-[36px] items-center gap-1 text-xs font-medium text-[#963322] hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
                <ImageUploadField
                  label="Logo"
                  value={collab.logoUrl}
                  onChange={(url) => updateCollaborator(index, {logoUrl: url})}
                  aspectClassName="aspect-[3/1]"
                  fitClassName="object-contain"
                  hint="JPG, PNG, or WebP on a light background."
                />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#5C3723]">Name</label>
                    <input
                      type="text"
                      value={collab.name}
                      onChange={(e) => updateCollaborator(index, {name: e.target.value})}
                      placeholder="Collaborator name"
                      className="clay-input mt-1.5 min-h-[44px] w-full px-3.5 py-2.5 text-base text-[#3D2112] sm:text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#5C3723]">
                      Website / Instagram
                    </label>
                    <input
                      type="url"
                      value={collab.url}
                      onChange={(e) => updateCollaborator(index, {url: e.target.value})}
                      placeholder="https://..."
                      className="clay-input mt-1.5 min-h-[44px] w-full px-3.5 py-2.5 text-base text-[#3D2112] sm:text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#5C3723]">
                      Collaboration note <span className="font-normal text-[#755E4D]">(optional)</span>
                    </label>
                    <input
                      type="text"
                      value={collab.note || ''}
                      onChange={(e) => updateCollaborator(index, {note: e.target.value})}
                      placeholder="e.g. Venue partner · 2026"
                      className="clay-input mt-1.5 min-h-[44px] w-full px-3.5 py-2.5 text-base text-[#3D2112] sm:text-sm"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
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
