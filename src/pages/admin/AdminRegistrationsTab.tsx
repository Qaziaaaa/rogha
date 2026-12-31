import {useEffect, useState} from 'react';
import {
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  MessageCircle,
  Trash2,
  X,
} from 'lucide-react';
import {ConfirmDeleteModal} from '../../components/ConfirmDeleteModal';
import {
  adminDeleteRegistration,
  adminUpdateRegistrationStatus,
  buildRegistrationWhatsAppMessage,
  buildWhatsAppUrl,
  exportRegistrationsCsv,
  fetchProtectedScreenshotBlob,
  formatRelativeDate,
} from '../../lib/api';
import type {
  EventRegistration,
  RegistrationStatus,
  RoghaEvent,
} from '../../types/rogha';

function ProtectedScreenshot({
  filename,
  alt,
  className,
}: {
  filename: string;
  alt: string;
  className?: string;
}) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let created: string | null = null;
    fetchProtectedScreenshotBlob(filename)
      .then((blob) => {
        if (!active) return;
        created = URL.createObjectURL(blob);
        setObjectUrl(created);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
      if (created) URL.revokeObjectURL(created);
    };
  }, [filename]);

  if (failed) {
    return (
      <div className="flex h-full min-h-[120px] items-center justify-center bg-[#EFE4D0] text-xs text-[#755E4D]">
        Screenshot unavailable
      </div>
    );
  }
  if (!objectUrl) {
    return (
      <div
        className="rogha-skeleton mx-auto aspect-[3/4] max-h-[60vh] w-full max-w-sm rounded-[12px]"
        aria-label="Loading payment screenshot"
      />
    );
  }
  return <img src={objectUrl} alt={alt} className={className} />;
}

interface AdminRegistrationsTabProps {
  registrations: EventRegistration[];
  events: RoghaEvent[];
  onChanged: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function AdminRegistrationsTab({
  registrations,
  events,
  onChanged,
  onToast,
}: AdminRegistrationsTabProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | RegistrationStatus>('all');
  const [eventFilter, setEventFilter] = useState<string>('all');
  const [lightboxShot, setLightboxShot] = useState<{
    file: string;
    name: string;
    label: string;
  } | null>(null);
  const [whatsappPrompt, setWhatsappPrompt] = useState<{
    reg: EventRegistration;
    message: string;
    url: string;
  } | null>(null);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<EventRegistration | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const visible = registrations.filter((r) => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (eventFilter !== 'all' && r.eventSlug !== eventFilter) return false;
    return true;
  });

  const openWhatsAppPrompt = (reg: EventRegistration) => {
    const ev = events.find((e) => e.slug === reg.eventSlug);
    const message = buildRegistrationWhatsAppMessage(reg, ev, window.location.origin);
    const url = buildWhatsAppUrl(reg.phone, message);
    setCopiedMsg(false);
    setWhatsappPrompt({reg, message, url});
  };

  const handleStatus = async (reg: EventRegistration, next: RegistrationStatus) => {
    setBusyId(reg.id);
    try {
      const updated = await adminUpdateRegistrationStatus(reg.id, next);
      onToast(
        next === 'approved'
          ? `${reg.fullName} approved.`
          : next === 'declined'
          ? `${reg.fullName} declined.`
          : `${reg.fullName} set back to pending.`
      );
      await onChanged();
      if (next === 'approved' || next === 'declined') {
        openWhatsAppPrompt(updated);
      }
    } catch {
      onToast('Could not update status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    const target = confirmDelete;
    setDeleteBusy(true);
    setBusyId(target.id);
    try {
      await adminDeleteRegistration(target.id);
      setConfirmDelete(null);
      setDeletingId(target.id);
      await new Promise((resolve) => window.setTimeout(resolve, 380));
      onToast('Registration deleted.');
      await onChanged();
    } catch {
      setDeletingId(null);
      onToast('Could not delete registration.');
    } finally {
      setDeleteBusy(false);
      setBusyId(null);
      setDeletingId(null);
    }
  };

  const handleCopyMessage = async () => {
    if (!whatsappPrompt) return;
    try {
      await navigator.clipboard.writeText(whatsappPrompt.message);
      setCopiedMsg(true);
      onToast('Message copied.');
      window.setTimeout(() => setCopiedMsg(false), 2000);
    } catch {
      setCopiedMsg(false);
    }
  };

  const badgeStyle = (status: RegistrationStatus) => {
    if (status === 'approved') return 'border-[#BBD5B7] bg-[#EFF7EE] text-[#2E542B]';
    if (status === 'declined') return 'border-[#E6BEB8] bg-[#FBF0EE] text-[#963322]';
    return 'border-[#E5C59A] bg-[#FCF4E8] text-[#964918]';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-serif text-xl font-bold text-[#3D2112] sm:text-2xl">Registrations</h2>
          <p className="text-xs text-[#755E4D]">
            Tap Approve to confirm and open a pre-filled WhatsApp message.
          </p>
        </div>
        <button
          type="button"
          disabled={visible.length === 0}
          onClick={() => exportRegistrationsCsv(visible)}
          className="clay-btn-secondary inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 px-4 text-xs font-semibold disabled:opacity-50 sm:min-h-[40px] sm:w-auto"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Download CSV</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'pending', 'approved', 'declined'] as const).map((st) => {
            const count =
              st === 'all'
                ? registrations.length
                : registrations.filter((r) => r.status === st).length;
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-lg border px-3.5 text-xs font-semibold capitalize sm:min-h-[36px] sm:px-3 ${
                  active
                    ? 'border-[#B86128] bg-[#B86128] text-white'
                    : 'border-[#D6C3A5] bg-[#FAF5EC] text-[#5C3723] hover:border-[#B86128]'
                }`}
              >
                {st} ({count})
              </button>
            );
          })}
        </div>

        <select
          value={eventFilter}
          onChange={(e) => setEventFilter(e.target.value)}
          className="clay-input min-h-[44px] w-full px-3 text-base text-[#3D2112] sm:min-h-[38px] sm:w-auto sm:text-xs"
          aria-label="Filter by gathering"
        >
          <option value="all">All gatherings</option>
          {events.map((ev) => (
            <option key={ev.slug} value={ev.slug}>
              {ev.title}
            </option>
          ))}
        </select>
      </div>

      {visible.length === 0 ? (
        <div className="clay-surface px-6 py-12 text-center">
          <p className="font-serif text-xl font-bold text-[#3D2112]">No registrations yet</p>
          <p className="mt-1 text-sm text-[#755E4D]">
            Submissions from your open event forms will show up here as pending.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((reg) => {
            const disabled = busyId === reg.id || deletingId === reg.id;
            const isDeleting = deletingId === reg.id;
            return (
              <article
                key={reg.id}
                className={`clay-surface flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-start ${
                  isDeleting ? 'rogha-deleting-item' : ''
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-serif text-lg font-bold text-[#3D2112]">
                      {reg.fullName}
                    </span>
                    <span className="rounded-md border border-[#DFD0B8] bg-[#FAF5EC] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#5C3723]">
                      {reg.referenceCode}
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold capitalize ${badgeStyle(
                        reg.status
                      )}`}
                    >
                      {reg.status}
                    </span>
                    {reg.paymentCategory ? (
                      <span className="rounded-md border border-[#C9D8E8] bg-[#F1F6FB] px-2 py-0.5 text-[11px] font-semibold text-[#315779]">
                        {reg.paymentCategory === 'student' ? 'Student' : 'Regular'}
                      </span>
                    ) : null}
                  </div>

                  <p className="text-xs font-medium text-[#B86128]">{reg.eventTitle}</p>

                  <p className="text-xs text-[#5C3723]">
                    <span>{reg.email}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="tabular-nums">{reg.phone}</span>
                    {reg.createdAt ? (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span className="text-[#755E4D]">{formatRelativeDate(reg.createdAt)}</span>
                      </>
                    ) : null}
                  </p>

                  {reg.answers && reg.answers.length > 0 ? (
                    <dl className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1.5 rounded-lg bg-[#F5EDE0] px-3.5 py-2.5 text-xs sm:grid-cols-2">
                      {reg.answers.map((ans) => (
                        <div key={`${reg.id}-${ans.id}`} className="min-w-0">
                          <dt className="font-semibold text-[#755E4D]">{ans.label}</dt>
                          <dd className="break-words text-[#3D2112]">{ans.value}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : reg.note ? (
                    <p className="rounded-lg bg-[#F5EDE0] px-3 py-2 text-xs text-[#5C3723]">
                      {reg.note}
                    </p>
                  ) : null}
                </div>

                <div className="grid grid-cols-2 gap-2 border-t border-[#E6D9C3] pt-3 sm:flex sm:shrink-0 sm:flex-wrap sm:items-center sm:border-t-0 sm:pt-0">
                  {reg.status !== 'approved' ? (
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => void handleStatus(reg, 'approved')}
                      className="col-span-2 inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-[10px] bg-[#3D583E] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#314732] disabled:opacity-60 sm:col-span-1 sm:min-h-[40px] sm:text-xs"
                    >
                      <Check className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                      <span>Approve</span>
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => openWhatsAppPrompt(reg)}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border border-[#25A25A]/40 bg-[#EAF8EF] px-3.5 text-xs font-semibold text-[#186A3B] transition-colors hover:bg-[#D7F1E0] sm:min-h-[40px]"
                  >
                    <MessageCircle className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                    <span>WhatsApp</span>
                  </button>

                  {reg.paymentCategory === 'student' && reg.studentIdFile ? (
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxShot({
                          file: reg.studentIdFile,
                          name: reg.fullName,
                          label: 'Student ID',
                        })
                      }
                      className="clay-btn-secondary inline-flex min-h-[44px] items-center justify-center gap-1.5 px-3.5 text-xs font-semibold sm:min-h-[40px]"
                    >
                      <ImageIcon className="h-4 w-4 text-[#B86128] sm:h-3.5 sm:w-3.5" />
                      <span>Student ID</span>
                    </button>
                  ) : null}

                  {reg.screenshotFile ? (
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxShot({
                          file: reg.screenshotFile,
                          name: reg.fullName,
                          label: 'Payment',
                        })
                      }
                      className="clay-btn-secondary inline-flex min-h-[44px] items-center justify-center gap-1.5 px-3.5 text-xs font-semibold sm:min-h-[40px]"
                    >
                      <ImageIcon className="h-4 w-4 text-[#B86128] sm:h-3.5 sm:w-3.5" />
                      <span>Payment</span>
                    </button>
                  ) : null}

                  {reg.status === 'pending' ? (
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => void handleStatus(reg, 'declined')}
                      className="clay-btn-secondary inline-flex min-h-[44px] items-center justify-center gap-1.5 px-3.5 text-xs font-semibold text-[#963322] disabled:opacity-60 sm:min-h-[40px]"
                    >
                      <X className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                      <span>Decline</span>
                    </button>
                  ) : null}

                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => setConfirmDelete(reg)}
                    aria-label={`Delete ${reg.fullName}`}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-[10px] border border-[#DFD0B8] bg-[#FAF5EC] text-xs font-semibold text-[#755E4D] transition-colors hover:border-[#963322] hover:bg-[#FBF0EE] hover:text-[#963322] disabled:opacity-60 sm:h-[40px] sm:min-h-0 sm:w-[40px]"
                  >
                    <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                    <span className="sm:hidden">Delete</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* One-Tap WhatsApp Confirmation Sheet */}
      {whatsappPrompt ? (
        <div
          className="rogha-modal-backdrop fixed inset-0 z-50 flex items-end justify-center bg-[#241309]/80 p-3 sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          onClick={() => setWhatsappPrompt(null)}
        >
          <div
            className="rogha-sheet-panel clay-surface w-full max-w-lg rounded-[22px] px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#D6C3A5] sm:hidden" aria-hidden="true" />
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#186A3B]">WhatsApp ready</p>
                <h3 className="mt-0.5 font-serif text-xl font-bold text-[#3D2112]">
                  Notify {whatsappPrompt.reg.fullName}
                </h3>
                <p className="mt-0.5 text-xs text-[#755E4D] tabular-nums">
                  {whatsappPrompt.reg.phone || 'No phone number provided'} ·{' '}
                  <span className="font-mono">{whatsappPrompt.reg.referenceCode}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setWhatsappPrompt(null)}
                aria-label="Close WhatsApp message"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#755E4D] hover:bg-[#EFE4D0] hover:text-[#3D2112]"
              >
                <X className="h-5 w-5 sm:h-4 sm:w-4" />
              </button>
            </div>

            <pre className="mt-4 max-h-[40vh] overflow-auto whitespace-pre-wrap rounded-[12px] border border-[#DFD0B8] bg-[#FAF5EC] p-4 font-sans text-xs leading-relaxed text-[#3D2112]">
              {whatsappPrompt.message}
            </pre>

            <div className="mt-5 grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:justify-end">
              <a
                href={whatsappPrompt.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setWhatsappPrompt(null)}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[10px] bg-[#1F8A4C] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#186E3C] sm:order-2 sm:min-h-[42px] sm:text-xs"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Send on WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() => void handleCopyMessage()}
                className="clay-btn-secondary inline-flex min-h-[46px] items-center justify-center gap-1.5 px-4 text-sm font-semibold sm:order-1 sm:min-h-[42px] sm:text-xs"
              >
                {copiedMsg ? (
                  <Check className="h-4 w-4 text-[#2E542B] sm:h-3.5 sm:w-3.5" />
                ) : (
                  <Copy className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                )}
                <span>{copiedMsg ? 'Copied' : 'Copy text'}</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Private Screenshot Lightbox Sheet */}
      {lightboxShot ? (
        <div
          className="rogha-modal-backdrop fixed inset-0 z-50 flex items-end justify-center bg-[#241309]/90 p-3 sm:items-center sm:p-8"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxShot(null)}
        >
          <div
            className="rogha-sheet-panel clay-surface max-h-[86dvh] w-full max-w-2xl overflow-auto rounded-[22px] px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 sm:p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#D6C3A5] sm:hidden" aria-hidden="true" />
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="truncate font-serif text-base font-bold text-[#3D2112] sm:text-lg">
                {lightboxShot.name}{' '}
                <span className="font-sans text-xs font-semibold text-[#B86128]">
                  · {lightboxShot.label}
                </span>
              </p>
              <button
                type="button"
                onClick={() => setLightboxShot(null)}
                className="clay-btn-secondary inline-flex h-10 w-10 shrink-0 items-center justify-center"
                aria-label="Close screenshot"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <ProtectedScreenshot
              filename={lightboxShot.file}
              alt={`${lightboxShot.label} screenshot from ${lightboxShot.name}`}
              className="mx-auto max-h-[68dvh] w-auto rounded-[12px] object-contain"
            />
          </div>
        </div>
      ) : null}

      <ConfirmDeleteModal
        open={Boolean(confirmDelete)}
        title="Delete registration?"
        itemName={confirmDelete?.fullName || ''}
        description="This permanently removes their application details and uploaded screenshots."
        confirmLabel="Delete registration"
        busy={deleteBusy}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
