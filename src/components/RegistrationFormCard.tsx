import {useEffect, useRef, useState, type ChangeEvent, type FormEvent} from 'react';
import {Check, CheckCircle2, Copy, Trash2, UploadCloud} from 'lucide-react';
import {formatFee, submitGuestRegistration} from '../lib/api';
import {uploadPaymentScreenshot} from '../lib/uploads';
import {DEFAULT_FORM_FIELDS, type EventFormField, type RoghaEvent} from '../types/rogha';

interface RegistrationFormCardProps {
  event: RoghaEvent;
  defaultPaymentNote?: string;
}

export function RegistrationFormCard({
  event,
  defaultPaymentNote = '',
}: RegistrationFormCardProps) {
  const fields: EventFormField[] =
    event.formFields && event.formFields.length > 0 ? event.formFields : DEFAULT_FORM_FIELDS;

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [screenshotFile, setScreenshotFile] = useState('');
  const [screenshotPreview, setScreenshotPreview] = useState('');
  const [uploadingShot, setUploadingShot] = useState(false);
  const shotInputRef = useRef<HTMLInputElement>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<{name: string; code: string} | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    setAnswers({});
    setScreenshotFile('');
    setScreenshotPreview('');
    setError(null);
    setSubmitted(null);
  }, [event.slug]);

  const isPaid = event.feeAmount > 0;

  const handleScreenshotPick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploadingShot(true);
    try {
      const uploaded = await uploadPaymentScreenshot(file);
      setScreenshotFile(uploaded.file);
      setScreenshotPreview(uploaded.previewDataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload screenshot.');
    } finally {
      setUploadingShot(false);
      if (shotInputRef.current) shotInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    for (const field of fields) {
      const val = (answers[field.id] || '').trim();
      if (field.required && !val) {
        setError(`Please fill in "${field.label}".`);
        return;
      }
      if (val && field.type === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val)) {
        setError(`Please enter a valid email for "${field.label}".`);
        return;
      }
      if (val && field.type === 'phone' && val.length < 7) {
        setError(`Please enter a valid phone number for "${field.label}".`);
        return;
      }
    }

    if (isPaid && !screenshotFile) {
      setError('Please upload your payment screenshot before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitGuestRegistration({
        eventSlug: event.slug,
        answers,
        screenshotFile,
      });
      setSubmitted({name: res.fullName, code: res.referenceCode});
      setAnswers({});
      setScreenshotFile('');
      setScreenshotPreview('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit registration.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCode = async () => {
    if (!submitted) return;
    try {
      await navigator.clipboard.writeText(submitted.code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      setCopiedCode(false);
    }
  };

  if (submitted) {
    return (
      <div className="clay-surface p-7 sm:p-10 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#EFF7EE] text-[#2E542B] border border-[#CFE0CC]">
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <h2 className="mt-5 font-serif text-2xl sm:text-3xl font-bold text-[#3D2112]">
          Application received
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#5C3723]">
          Thank you, <span className="font-semibold text-[#3D2112]">{submitted.name}</span>.{' '}
          {isPaid
            ? 'Your payment screenshot is pending review. You will be notified once an organizer approves it.'
            : 'Your registration is pending approval.'}
        </p>

        <div className="mx-auto mt-6 max-w-xs rounded-[14px] border border-[#DFD0B8] bg-[#FAF5EC] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#755E4D]">
            Your pass code
          </p>
          <p className="mt-1 font-mono text-2xl font-bold tracking-wider text-[#3D2112]">
            {submitted.code}
          </p>
          <button
            type="button"
            onClick={() => void handleCopyCode()}
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#B86128] hover:text-[#3D2112]"
          >
            {copiedCode ? <Check className="h-3.5 w-3.5 text-[#2E542B]" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copiedCode ? 'Copied' : 'Copy pass code'}</span>
          </button>
        </div>

        <p className="mt-4 text-xs text-[#755E4D]">
          Save this code to check your approval status anytime on{' '}
          <span className="font-semibold text-[#3D2112]">/register</span>.
        </p>

        <button
          type="button"
          onClick={() => setSubmitted(null)}
          className="clay-btn-secondary mt-6 inline-flex min-h-[42px] items-center justify-center px-5 text-xs font-semibold"
        >
          Submit another registration
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="clay-surface space-y-5 p-6 sm:p-9" noValidate>
      <div className="border-b border-[#DFD0B8] pb-4">
        <p className="text-xs font-semibold text-[#B86128]">Application form</p>
        <h2 className="mt-1 font-serif text-2xl sm:text-[28px] font-bold text-[#3D2112]">
          Reserve your seat
        </h2>
      </div>

      {/* Dynamic custom fields in a clean, airy 2-column desktop / 1-column mobile grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {fields.map((field) => {
          const isWide = field.type === 'textarea' || field.id === 'full_name';
          const value = answers[field.id] || '';
          const setValue = (v: string) => setAnswers((prev) => ({...prev, [field.id]: v}));

          return (
            <div key={field.id} className={isWide ? 'sm:col-span-2' : ''}>
              <label
                htmlFor={`field-${field.id}`}
                className="block text-xs font-semibold text-[#5C3723]"
              >
                {field.label}
                {field.required ? (
                  <span className="ml-0.5 text-[#B86128]">*</span>
                ) : (
                  <span className="ml-1 font-normal text-[#8A735E]">(optional)</span>
                )}
              </label>

              {field.type === 'textarea' ? (
                <textarea
                  id={`field-${field.id}`}
                  rows={3}
                  required={field.required}
                  maxLength={1000}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder={field.placeholder}
                  className="clay-input mt-1.5 w-full px-3.5 py-2.5 text-sm text-[#3D2112] placeholder:text-[#96816D]"
                />
              ) : field.type === 'select' ? (
                <select
                  id={`field-${field.id}`}
                  required={field.required}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  className="clay-input mt-1.5 w-full px-3.5 py-2.5 text-sm text-[#3D2112]"
                >
                  <option value="">{field.placeholder || 'Select an option'}</option>
                  {field.options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id={`field-${field.id}`}
                  type={field.type === 'phone' ? 'tel' : field.type}
                  required={field.required}
                  maxLength={200}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder={field.placeholder}
                  className={`clay-input mt-1.5 w-full px-3.5 py-2.5 text-sm text-[#3D2112] placeholder:text-[#96816D] ${
                    field.type === 'phone' ? 'tabular-nums' : ''
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Payment instructions & screenshot placed cleanly inside the form flow */}
      {isPaid ? (
        <div className="space-y-3 rounded-[14px] border border-[#DFD0B8] bg-[#FAF5EC] p-4 sm:p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-serif text-lg font-bold text-[#3D2112]">Payment proof</h3>
            <span className="text-sm font-semibold text-[#B86128] tabular-nums">
              {formatFee(event.feeAmount, event.feeCurrency)}
            </span>
          </div>

          {event.paymentInstructions ? (
            <p className="whitespace-pre-line text-xs leading-relaxed text-[#5C3723]">
              {event.paymentInstructions}
            </p>
          ) : null}
          {defaultPaymentNote ? (
            <p className="text-xs leading-relaxed text-[#755E4D]">{defaultPaymentNote}</p>
          ) : null}

          <input
            ref={shotInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleScreenshotPick}
            className="sr-only"
          />

          {screenshotPreview ? (
            <div className="overflow-hidden rounded-[12px] border border-[#DFD0B8] bg-white">
              <img
                src={screenshotPreview}
                alt="Payment screenshot preview"
                className="max-h-[220px] w-full object-contain p-2"
              />
              <div className="flex items-center justify-between border-t border-[#DFD0B8] bg-[#FAF5EC] px-3.5 py-2">
                <span className="text-xs font-semibold text-[#2E542B]">Screenshot attached</span>
                <button
                  type="button"
                  onClick={() => {
                    setScreenshotFile('');
                    setScreenshotPreview('');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#963322] hover:underline"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              disabled={uploadingShot}
              onClick={() => shotInputRef.current?.click()}
              className="flex w-full flex-col items-center justify-center rounded-[12px] border-2 border-dashed border-[#D6C3A5] bg-white px-4 py-6 text-center transition-colors hover:border-[#B86128] disabled:opacity-60"
            >
              {uploadingShot ? (
                <div className="rogha-skeleton h-16 w-28 rounded-[10px]" />
              ) : (
                <UploadCloud className="h-6 w-6 text-[#B86128]" />
              )}
              <span className="mt-2 text-sm font-semibold text-[#3D2112]">
                {uploadingShot ? 'Uploading screenshot...' : 'Upload payment screenshot *'}
              </span>
              <span className="mt-0.5 text-xs text-[#755E4D]">
                JPG, PNG, or WebP (private to organizers)
              </span>
            </button>
          )}
        </div>
      ) : null}

      {error ? (
        <p className="text-xs font-medium text-[#963322]" role="alert">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={submitting || uploadingShot}
        className="clay-btn-primary inline-flex min-h-[48px] w-full items-center justify-center px-6 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? 'Submitting application...' : 'Submit registration'}
      </button>
    </form>
  );
}
