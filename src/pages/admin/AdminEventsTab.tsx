import {useState, type FormEvent} from 'react';
import {Link} from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  adminCreateEvent,
  adminDeleteEvent,
  adminUpdateEvent,
  formatFee,
  formatShortDate,
} from '../../lib/api';
import {ImageUploadField} from '../../components/ImageUploadField';
import {ConfirmDeleteModal} from '../../components/ConfirmDeleteModal';
import {
  DEFAULT_FORM_FIELDS,
  type EventFormField,
  type EventStatus,
  type FormFieldType,
  type RoghaEvent,
} from '../../types/rogha';

interface AdminEventsTabProps {
  events: RoghaEvent[];
  onChanged: () => Promise<void>;
  onToast: (msg: string) => void;
}

interface EditableFormField {
  id: string;
  label: string;
  type: FormFieldType;
  required: boolean;
  placeholder: string;
  optionsText: string;
}

interface EventFormState {
  slug?: string;
  title: string;
  subtitle: string;
  speaker: string;
  shortDescription: string;
  description: string;
  date: string;
  time: string;
  venueName: string;
  venueAddress: string;
  coverImageUrl: string;
  isPaid: boolean;
  feeAmount: string;
  paymentInstructions: string;
  status: EventStatus;
  registrationOpen: boolean;
  featured: boolean;
  formFields: EditableFormField[];
}

function toEditableFields(fields: EventFormField[]): EditableFormField[] {
  const source = fields && fields.length > 0 ? fields : DEFAULT_FORM_FIELDS;
  return source.map((f) => ({
    id: f.id,
    label: f.label,
    type: f.type,
    required: f.required,
    placeholder: f.placeholder || '',
    optionsText: (f.options || []).join(', '),
  }));
}

function emptyForm(): EventFormState {
  return {
    title: '',
    subtitle: '',
    speaker: '',
    shortDescription: '',
    description: '',
    date: '',
    time: '',
    venueName: '',
    venueAddress: '',
    coverImageUrl: '',
    isPaid: false,
    feeAmount: '1500',
    paymentInstructions: '',
    status: 'upcoming',
    registrationOpen: true,
    featured: false,
    formFields: toEditableFields(DEFAULT_FORM_FIELDS),
  };
}

function toFormState(ev: RoghaEvent): EventFormState {
  return {
    slug: ev.slug,
    title: ev.title,
    subtitle: ev.subtitle,
    speaker: ev.speaker,
    shortDescription: ev.shortDescription,
    description: ev.description,
    date: ev.date,
    time: ev.time,
    venueName: ev.venueName,
    venueAddress: ev.venueAddress,
    coverImageUrl: ev.coverImageUrl,
    isPaid: ev.feeAmount > 0,
    feeAmount: ev.feeAmount > 0 ? String(ev.feeAmount) : '1500',
    paymentInstructions: ev.paymentInstructions,
    status: ev.status,
    registrationOpen: ev.registrationOpen,
    featured: ev.featured,
    formFields: toEditableFields(ev.formFields),
  };
}

const FIELD_TYPE_OPTIONS: Array<{value: FormFieldType; label: string}> = [
  {value: 'text', label: 'Short text'},
  {value: 'email', label: 'Email'},
  {value: 'phone', label: 'Phone / WhatsApp'},
  {value: 'textarea', label: 'Long text'},
  {value: 'select', label: 'Dropdown list'},
];

export function AdminEventsTab({events, onChanged, onToast}: AdminEventsTabProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<EventFormState>(emptyForm);
  const [showMore, setShowMore] = useState(false);
  const [showFieldsBuilder, setShowFieldsBuilder] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<RoghaEvent | null>(null);
  const [deletingSlug, setDeletingSlug] = useState<string | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const openNew = () => {
    setForm(emptyForm());
    setShowMore(false);
    setShowFieldsBuilder(true);
    setError(null);
    setFormOpen(true);
  };

  const openEdit = (ev: RoghaEvent) => {
    setForm(toFormState(ev));
    setShowMore(Boolean(ev.description || ev.paymentInstructions || ev.venueAddress || ev.subtitle));
    setShowFieldsBuilder(true);
    setError(null);
    setFormOpen(true);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const addCustomField = () => {
    setForm((prev) => ({
      ...prev,
      formFields: [
        ...prev.formFields,
        {
          id: `field_${Date.now().toString(36)}`,
          label: '',
          type: 'text',
          required: false,
          placeholder: '',
          optionsText: '',
        },
      ],
    }));
  };

  const updateField = (index: number, patch: Partial<EditableFormField>) => {
    setForm((prev) => ({
      ...prev,
      formFields: prev.formFields.map((f, i) => (i === index ? {...f, ...patch} : f)),
    }));
  };

  const removeField = (index: number) => {
    setForm((prev) => ({
      ...prev,
      formFields: prev.formFields.filter((_, i) => i !== index),
    }));
  };

  const moveField = (index: number, dir: -1 | 1) => {
    setForm((prev) => {
      const next = [...prev.formFields];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return {...prev, formFields: next};
    });
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (form.title.trim().length < 2) {
      setError('Please enter a title for the gathering.');
      return;
    }

    const cleanedFields: EventFormField[] = form.formFields
      .filter((f) => f.label.trim().length > 0)
      .map((f) => ({
        id: f.id,
        label: f.label.trim(),
        type: f.type,
        required: f.required,
        placeholder: f.placeholder.trim(),
        options:
          f.type === 'select'
            ? f.optionsText
                .split(',')
                .map((o) => o.trim())
                .filter(Boolean)
            : [],
      }));

    if (cleanedFields.length === 0) {
      setError('Please keep at least one question on the registration form.');
      return;
    }

    const payload: Partial<RoghaEvent> = {
      title: form.title.trim(),
      subtitle: form.subtitle.trim(),
      speaker: form.speaker.trim(),
      shortDescription: form.shortDescription.trim(),
      description: form.description.trim(),
      date: form.date.trim(),
      time: form.time.trim(),
      venueName: form.venueName.trim(),
      venueAddress: form.venueAddress.trim(),
      coverImageUrl: form.coverImageUrl.trim(),
      feeAmount: form.isPaid ? Math.max(0, Number(form.feeAmount) || 0) : 0,
      feeCurrency: 'PKR',
      paymentInstructions: form.paymentInstructions.trim(),
      status: form.status,
      registrationOpen: form.status === 'upcoming' ? form.registrationOpen : false,
      featured: form.featured,
      formFields: cleanedFields,
    };

    setSaving(true);
    try {
      if (form.slug) {
        await adminUpdateEvent(form.slug, payload);
        onToast('Gathering updated.');
      } else {
        await adminCreateEvent(payload);
        onToast('Gathering posted.');
      }
      setFormOpen(false);
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save gathering.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickToggleRegistration = async (ev: RoghaEvent) => {
    try {
      await adminUpdateEvent(ev.slug, {registrationOpen: !ev.registrationOpen});
      onToast(
        !ev.registrationOpen ? 'Registration form turned on.' : 'Registration form turned off.'
      );
      await onChanged();
    } catch {
      onToast('Could not update registration switch.');
    }
  };

  const handleToggleStatus = async (ev: RoghaEvent) => {
    const nextStatus: EventStatus = ev.status === 'upcoming' ? 'done' : 'upcoming';
    try {
      await adminUpdateEvent(ev.slug, {
        status: nextStatus,
        registrationOpen: nextStatus === 'upcoming' ? ev.registrationOpen : false,
      });
      onToast(nextStatus === 'done' ? 'Moved to past events.' : 'Moved to Upcoming.');
      await onChanged();
    } catch {
      onToast('Could not update event status.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    const target = confirmDelete;
    setDeleteBusy(true);
    try {
      await adminDeleteEvent(target.slug);
      setConfirmDelete(null);
      setDeletingSlug(target.slug);
      await new Promise((resolve) => window.setTimeout(resolve, 380));
      onToast('Gathering deleted.');
      await onChanged();
    } catch {
      setDeletingSlug(null);
      onToast('Could not delete gathering.');
    } finally {
      setDeleteBusy(false);
      setDeletingSlug(null);
    }
  };

  const handleCopyShareLink = async (ev: RoghaEvent) => {
    const isRegisterOpen = ev.status === 'upcoming' && ev.registrationOpen;
    const url = isRegisterOpen
      ? `${window.location.origin}/register`
      : `${window.location.origin}/events/${ev.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedSlug(ev.slug);
      onToast(isRegisterOpen ? 'Copied /register link.' : 'Event link copied.');
      window.setTimeout(() => setCopiedSlug(null), 2000);
    } catch {
      onToast('Could not copy link.');
    }
  };

  const upcoming = events.filter((e) => e.status === 'upcoming');
  const done = events.filter((e) => e.status === 'done');

  const renderEventRow = (ev: RoghaEvent) => {
    const shareIsRegister = ev.status === 'upcoming' && ev.registrationOpen;
    const isDeleting = deletingSlug === ev.slug;
    return (
      <article
        key={ev.slug}
        className={`clay-surface flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center ${
          isDeleting ? 'rogha-deleting-item' : ''
        }`}
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#755E4D]">
            <span
              className={`font-semibold ${
                ev.status === 'upcoming' ? 'text-[#B86128]' : 'text-[#5C3723]'
              }`}
            >
              {ev.status === 'upcoming' ? 'Upcoming' : 'Past event'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{ev.date ? formatShortDate(ev.date) : 'Date TBA'}</span>
            {ev.venueName ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">{ev.venueName}</span>
              </>
            ) : null}
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{formatFee(ev.feeAmount, ev.feeCurrency)}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {ev.formFields?.length || DEFAULT_FORM_FIELDS.length} fields
            </span>
          </div>

          <h3 className="mt-1 font-serif text-xl font-bold text-[#3D2112]">{ev.title}</h3>

        <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {ev.status === 'upcoming' ? (
              <button
                type="button"
                onClick={() => void handleQuickToggleRegistration(ev)}
                className={`min-h-[40px] rounded-lg border px-3.5 text-xs font-semibold transition-colors sm:min-h-[34px] sm:px-3 ${
                  ev.registrationOpen
                    ? 'border-[#B86128] bg-[#B86128]/10 text-[#964918]'
                    : 'border-[#D6C3A5] bg-[#FAF5EC] text-[#755E4D]'
                }`}
              >
                {ev.registrationOpen ? 'Form: ON' : 'Form: OFF'}
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => void handleToggleStatus(ev)}
              className="min-h-[40px] rounded-lg border border-[#D6C3A5] bg-[#FAF5EC] px-3.5 text-xs font-medium text-[#5C3723] hover:border-[#B86128] hover:text-[#B86128] sm:min-h-[34px] sm:px-3"
            >
              {ev.status === 'upcoming' ? 'Mark as past event' : 'Move to upcoming'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 border-t border-[#E6D9C3] pt-3 sm:flex sm:shrink-0 sm:flex-wrap sm:items-center sm:border-t-0 sm:pt-0">
          <button
            type="button"
            onClick={() => openEdit(ev)}
            className="clay-btn-secondary inline-flex min-h-[44px] items-center justify-center gap-1.5 px-3 text-xs font-semibold sm:min-h-[38px]"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={() => void handleCopyShareLink(ev)}
            className="clay-btn-secondary inline-flex min-h-[44px] items-center justify-center gap-1.5 px-3 text-xs font-semibold sm:min-h-[38px]"
          >
            {copiedSlug === ev.slug ? (
              <Check className="h-3.5 w-3.5 text-[#3D583E]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>{copiedSlug === ev.slug ? 'Copied' : shareIsRegister ? 'Copy link' : 'Share'}</span>
          </button>
          <Link
            to={shareIsRegister ? '/register' : `/events/${ev.slug}`}
            className="clay-btn-secondary inline-flex min-h-[44px] items-center justify-center gap-1.5 px-3 text-xs font-semibold sm:min-h-[38px]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>View</span>
          </Link>
          <button
            type="button"
            disabled={deletingSlug === ev.slug}
            onClick={() => setConfirmDelete(ev)}
            aria-label={`Delete ${ev.title}`}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-[10px] border border-[#DFD0B8] bg-[#FAF5EC] text-xs font-semibold text-[#755E4D] transition-colors hover:border-[#963322] hover:bg-[#FBF0EE] hover:text-[#963322] disabled:opacity-40 sm:h-[38px] sm:min-h-0 sm:w-[38px]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="sm:hidden">Delete</span>
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div>
          <h2 className="font-serif text-xl font-bold text-[#3D2112] sm:text-2xl">Gatherings</h2>
          <p className="text-xs text-[#755E4D]">
            Share <span className="font-semibold text-[#3D2112]">/register</span> in groups whenever a gathering is open.
          </p>
        </div>
        {!formOpen ? (
          <button
            type="button"
            onClick={openNew}
            className="clay-btn-primary inline-flex min-h-[48px] w-full items-center justify-center gap-2 px-5 text-sm font-semibold sm:min-h-[42px] sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            <span>New gathering</span>
          </button>
        ) : null}
      </div>

      {formOpen ? (
        <form onSubmit={handleSave} className="clay-surface space-y-6 p-4 sm:p-7">
          <div className="flex items-center justify-between border-b border-[#DFD0B8] pb-3.5">
            <h3 className="font-serif text-xl font-bold text-[#3D2112]">
              {form.slug ? 'Edit gathering' : 'Post a new gathering'}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#755E4D] hover:bg-[#EFE4D0] hover:text-[#3D2112]"
              aria-label="Close form"
            >
              <X className="h-5 w-5 sm:h-4 sm:w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#5C3723]">Title *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm((p) => ({...p, title: e.target.value}))}
                  placeholder="e.g. Social Gossip aur Ek Cup Chai"
                  className="clay-input mt-1.5 min-h-[44px] w-full px-3.5 py-2.5 text-base text-[#3D2112] sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5C3723]">
                  Speaker / host <span className="font-normal text-[#755E4D]">(optional)</span>
                </label>
                <input
                  type="text"
                  value={form.speaker}
                  onChange={(e) => setForm((p) => ({...p, speaker: e.target.value}))}
                  placeholder="e.g. Prof. Dr. Aamer Taj"
                  className="clay-input mt-1.5 min-h-[44px] w-full px-3.5 py-2.5 text-base text-[#3D2112] sm:text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <span className="block text-xs font-semibold text-[#5C3723]">Status</span>
                  <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                    {(['upcoming', 'done'] as EventStatus[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            status: st,
                            registrationOpen: st === 'upcoming' ? p.registrationOpen : false,
                          }))
                        }
                        className={`min-h-[44px] rounded-[10px] border text-xs font-semibold sm:min-h-[40px] ${
                          form.status === st
                            ? 'border-[#B86128] bg-[#B86128] text-white'
                            : 'border-[#D6C3A5] bg-[#FAF5EC] text-[#5C3723]'
                        }`}
                      >
                        {st === 'upcoming' ? 'Upcoming' : 'Past event'}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-[#5C3723]">
                    Registration form
                  </span>
                  <button
                    type="button"
                    disabled={form.status !== 'upcoming'}
                    onClick={() => setForm((p) => ({...p, registrationOpen: !p.registrationOpen}))}
                    className={`mt-1.5 min-h-[44px] w-full rounded-[10px] border text-xs font-semibold disabled:opacity-50 sm:min-h-[40px] ${
                      form.status === 'upcoming' && form.registrationOpen
                        ? 'border-[#3D583E] bg-[#3D583E]/12 text-[#2E542B]'
                        : 'border-[#D6C3A5] bg-[#FAF5EC] text-[#755E4D]'
                    }`}
                  >
                    {form.status === 'upcoming' && form.registrationOpen
                      ? 'Open on /register'
                      : 'Closed'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#5C3723]">
                    Date <span className="font-normal text-[#755E4D]">(optional)</span>
                  </label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm((p) => ({...p, date: e.target.value}))}
                    className="clay-input mt-1.5 min-h-[44px] w-full px-3.5 py-2.5 text-base text-[#3D2112] sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5C3723]">
                    Time <span className="font-normal text-[#755E4D]">(optional)</span>
                  </label>
                  <input
                    type="text"
                    value={form.time}
                    onChange={(e) => setForm((p) => ({...p, time: e.target.value}))}
                    placeholder="2:00 PM - 5:00 PM"
                    className="clay-input mt-1.5 min-h-[44px] w-full px-3.5 py-2.5 text-base text-[#3D2112] sm:text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5C3723]">
                  Venue <span className="font-normal text-[#755E4D]">(optional)</span>
                </label>
                <input
                  type="text"
                  value={form.venueName}
                  onChange={(e) => setForm((p) => ({...p, venueName: e.target.value}))}
                  placeholder="Leave blank if TBA"
                  className="clay-input mt-1.5 min-h-[44px] w-full px-3.5 py-2.5 text-base text-[#3D2112] sm:text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <span className="block text-xs font-semibold text-[#5C3723]">Entry fee</span>
                  <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({...p, isPaid: false}))}
                      className={`min-h-[44px] rounded-[10px] border text-xs font-semibold sm:min-h-[40px] ${
                        !form.isPaid
                          ? 'border-[#B86128] bg-[#B86128] text-white'
                          : 'border-[#D6C3A5] bg-[#FAF5EC] text-[#5C3723]'
                      }`}
                    >
                      Free
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({...p, isPaid: true}))}
                      className={`min-h-[44px] rounded-[10px] border text-xs font-semibold sm:min-h-[40px] ${
                        form.isPaid
                          ? 'border-[#B86128] bg-[#B86128] text-white'
                          : 'border-[#D6C3A5] bg-[#FAF5EC] text-[#5C3723]'
                      }`}
                    >
                      Paid
                    </button>
                  </div>
                </div>
                {form.isPaid ? (
                  <div>
                    <label className="block text-xs font-semibold text-[#5C3723]">Fee (PKR)</label>
                    <input
                      type="number"
                      min={1}
                      value={form.feeAmount}
                      onChange={(e) => setForm((p) => ({...p, feeAmount: e.target.value}))}
                      className="clay-input mt-1.5 min-h-[44px] w-full px-3.5 py-2.5 text-base text-[#3D2112] tabular-nums sm:text-sm"
                    />
                  </div>
                ) : null}
              </div>
            </div>

            <div className="space-y-4">
              <ImageUploadField
                label="Cover photo (optional)"
                value={form.coverImageUrl}
                onChange={(url) => setForm((p) => ({...p, coverImageUrl: url}))}
                hint="Upload a poster or photo straight from your phone."
              />

              <div>
                <label className="block text-xs font-semibold text-[#5C3723]">
                  Short summary <span className="font-normal text-[#755E4D]">(optional)</span>
                </label>
                <textarea
                  rows={3}
                  value={form.shortDescription}
                  onChange={(e) => setForm((p) => ({...p, shortDescription: e.target.value}))}
                  placeholder="One or two sentences shown on cards"
                  className="clay-input mt-1.5 w-full px-3.5 py-2.5 text-base text-[#3D2112] sm:text-sm"
                />
              </div>

              {form.isPaid ? (
                <div>
                  <label className="block text-xs font-semibold text-[#5C3723]">
                    Payment instructions (EasyPaisa / JazzCash / bank)
                  </label>
                  <textarea
                    rows={2}
                    value={form.paymentInstructions}
                    onChange={(e) =>
                      setForm((p) => ({...p, paymentInstructions: e.target.value}))
                    }
                    placeholder="Shown right above the screenshot upload box"
                    className="clay-input mt-1.5 w-full px-3.5 py-2.5 text-base text-[#3D2112] sm:text-sm"
                  />
                </div>
              ) : null}
            </div>
          </div>

          {/* Flexible Registration Form Fields Builder */}
          <div className="rounded-[14px] border border-[#DFD0B8] bg-[#FAF5EC] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowFieldsBuilder((p) => !p)}
                className="inline-flex items-center gap-2 text-left"
              >
                {showFieldsBuilder ? (
                  <ChevronUp className="h-4 w-4 text-[#B86128]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#B86128]" />
                )}
                <span className="font-serif text-lg font-bold text-[#3D2112]">
                  Registration form fields ({form.formFields.length})
                </span>
              </button>

              {showFieldsBuilder ? (
                <button
                  type="button"
                  onClick={addCustomField}
                  className="clay-btn-secondary inline-flex min-h-[34px] items-center gap-1.5 px-3 text-xs font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add field</span>
                </button>
              ) : null}
            </div>

            {showFieldsBuilder ? (
              <div className="mt-4 space-y-3">
                <p className="text-xs text-[#755E4D]">
                  Add, edit, reorder, or remove fields for this event&apos;s form.
                  {form.isPaid ? ' Payment screenshot upload is added automatically for paid events.' : ''}
                </p>

                {form.formFields.map((field, idx) => (
                  <div
                    key={field.id}
                    className="rounded-[10px] border border-[#DFD0B8] bg-white p-3.5 space-y-2.5"
                  >
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 sm:items-center">
                      <input
                        type="text"
                        value={field.label}
                        onChange={(e) => updateField(idx, {label: e.target.value})}
                        placeholder="Field label (e.g. Student ID)"
                        className="clay-input min-h-[42px] px-3 py-2 text-base text-[#3D2112] sm:col-span-4 sm:min-h-0 sm:text-xs"
                      />

                      <select
                        value={field.type}
                        onChange={(e) =>
                          updateField(idx, {type: e.target.value as FormFieldType})
                        }
                        className="clay-input min-h-[42px] px-2.5 py-2 text-base text-[#3D2112] sm:col-span-3 sm:min-h-0 sm:text-xs"
                      >
                        {FIELD_TYPE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>

                      <div className="flex items-center justify-between gap-2 sm:col-span-5">
                        <label className="inline-flex min-h-[40px] items-center gap-2 text-xs font-medium text-[#5C3723]">
                          <input
                            type="checkbox"
                            checked={field.required}
                            onChange={(e) => updateField(idx, {required: e.target.checked})}
                            className="h-4 w-4 accent-[#B86128]"
                          />
                          <span>Required</span>
                        </label>

                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => moveField(idx, -1)}
                            disabled={idx === 0}
                            aria-label="Move field up"
                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#DFD0B8] text-[#5C3723] hover:border-[#B86128] disabled:opacity-35 sm:h-8 sm:w-8"
                          >
                            <ArrowUp className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveField(idx, 1)}
                            disabled={idx === form.formFields.length - 1}
                            aria-label="Move field down"
                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#DFD0B8] text-[#5C3723] hover:border-[#B86128] disabled:opacity-35 sm:h-8 sm:w-8"
                          >
                            <ArrowDown className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeField(idx)}
                            aria-label="Remove field"
                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#DFD0B8] text-[#755E4D] hover:border-[#963322] hover:text-[#963322] sm:h-8 sm:w-8"
                          >
                            <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <input
                        type="text"
                        value={field.placeholder}
                        onChange={(e) => updateField(idx, {placeholder: e.target.value})}
                        placeholder="Hint text (optional)"
                        className="clay-input min-h-[42px] px-3 py-1.5 text-base text-[#5C3723] sm:min-h-0 sm:text-xs"
                      />
                      {field.type === 'select' ? (
                        <input
                          type="text"
                          value={field.optionsText}
                          onChange={(e) => updateField(idx, {optionsText: e.target.value})}
                          placeholder="Options separated by commas (e.g. Student, Regular)"
                          className="clay-input min-h-[42px] px-3 py-1.5 text-base text-[#5C3723] sm:min-h-0 sm:text-xs"
                        />
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          <div className="border-t border-[#DFD0B8] pt-3">
            <button
              type="button"
              onClick={() => setShowMore((p) => !p)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C3723] hover:text-[#B86128]"
            >
              {showMore ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              <span>{showMore ? 'Hide extra details' : 'More details (optional)'}</span>
            </button>

            {showMore ? (
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#5C3723]">Subtitle</label>
                  <input
                    type="text"
                    value={form.subtitle}
                    onChange={(e) => setForm((p) => ({...p, subtitle: e.target.value}))}
                    placeholder="e.g. Social Gossip aur Ek Cup Chai"
                    className="clay-input mt-1.5 min-h-[44px] w-full px-3.5 py-2.5 text-base text-[#3D2112] sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5C3723]">
                    Full address
                  </label>
                  <input
                    type="text"
                    value={form.venueAddress}
                    onChange={(e) => setForm((p) => ({...p, venueAddress: e.target.value}))}
                    placeholder="Optional directions or street"
                    className="clay-input mt-1.5 min-h-[44px] w-full px-3.5 py-2.5 text-base text-[#3D2112] sm:text-sm"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-[#5C3723]">
                    Full description
                  </label>
                  <textarea
                    rows={4}
                    value={form.description}
                    onChange={(e) => setForm((p) => ({...p, description: e.target.value}))}
                    placeholder="Extra details about the speaker or gathering..."
                    className="clay-input mt-1.5 w-full px-3.5 py-2.5 text-base text-[#3D2112] sm:text-sm"
                  />
                </div>
                <label className="inline-flex min-h-[40px] items-center gap-2 text-xs font-semibold text-[#5C3723] md:col-span-2">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm((p) => ({...p, featured: e.target.checked}))}
                    className="h-4 w-4 accent-[#B86128]"
                  />
                  <span>Prioritize this gathering on the home page &amp; /register</span>
                </label>
              </div>
            ) : null}
          </div>

          {error ? (
            <p className="text-xs font-medium text-[#963322]" role="alert">
              {error}
            </p>
          ) : null}

          <div className="sticky bottom-[84px] z-20 grid grid-cols-2 gap-2.5 rounded-[16px] border border-[#DFD0B8] bg-[#FAF5EC]/95 p-3 shadow-[0_8px_24px_-12px_rgba(44,23,11,0.28)] backdrop-blur-md md:static md:flex md:flex-wrap md:items-center md:justify-end md:gap-3 md:rounded-none md:border-0 md:border-t md:border-[#DFD0B8] md:bg-transparent md:p-0 md:pt-4 md:shadow-none md:backdrop-blur-none">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="clay-btn-secondary min-h-[46px] px-5 text-sm font-semibold md:min-h-[42px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="clay-btn-primary min-h-[46px] px-6 text-sm font-semibold disabled:opacity-60 md:min-h-[42px]"
            >
              {saving ? 'Saving...' : form.slug ? 'Save changes' : 'Post gathering'}
            </button>
          </div>
        </form>
      ) : null}

      <div className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#B86128]">
          Upcoming ({upcoming.length})
        </h3>
        {upcoming.length > 0 ? (
          upcoming.map(renderEventRow)
        ) : (
          <p className="clay-surface px-5 py-6 text-sm text-[#755E4D]">
            No upcoming gatherings posted yet.
          </p>
        )}
      </div>

      <div className="space-y-3 pt-2">
        <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#755E4D]">
          Past events ({done.length})
        </h3>
        {done.length > 0 ? (
          done.map(renderEventRow)
        ) : (
          <p className="clay-surface px-5 py-6 text-sm text-[#755E4D]">
            No completed gatherings yet.
          </p>
        )}
      </div>

      <ConfirmDeleteModal
        open={Boolean(confirmDelete)}
        title="Delete gathering?"
        itemName={confirmDelete?.title || ''}
        description="This permanently removes the event announcement from the website."
        confirmLabel="Delete gathering"
        busy={deleteBusy}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
