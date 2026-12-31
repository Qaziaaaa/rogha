import {useEffect, useRef, useState, type ChangeEvent, type FormEvent} from 'react';
import {Check, CheckCircle2, Copy, Trash2, UploadCloud} from 'lucide-react';
import {formatFee, submitGuestRegistration} from '../lib/api';
import {uploadPaymentScreenshot} from '../lib/uploads';
import {
  DEFAULT_FORM_FIELDS,
  type EventFormField,
  type PaymentCategory,
  type RoghaEvent,
} from '../types/rogha';

interface RegistrationFormCardProps {
  event: RoghaEvent;
  defaultPaymentNote?: string;
}

interface ScreenshotUploadFieldProps {
  label: string;
  attachedLabel: string;
  hint: string;
  preview: string;
  uploading: boolean;
  disabled: boolean;
  onPick: (e: ChangeEvent<HTMLInputElement>) => void;
  onRemove: () => void;
}

function ScreenshotUploadField({
  label,
  attachedLabel,
  hint,
  preview,
  uploading,
  disabled,
  onPick,
  onRemove,
}: ScreenshotUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={onPick}
        className="sr-only"
      />
      {preview ? (
        <div className="overflow-hidden rounded-[12px] border border-[#DFD0B8] bg-white">
          <img
            src={preview}
            alt={`${label} preview`}
            className="max-h-[180px] w-full object-contain p-2"
          />
          <div className="flex items-center justify-between gap-2 border-t border-[#DFD0B8] bg-[#FAF5EC] px-3.5 py-2">
            <span className="text-xs font-semibold text-[#2E542B]">{attachedLabel}</span>
            <button
              type="button"
              onClick={onRemove}
              disabled={disabled}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#963322] hover:underline disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Remove</span>
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={uploading || disabled}
          onClick={() => inputRef.current?.click()}
          className="flex min-h-[152px] w-full flex-col items-center justify-center rounded-[12px] border-2 border-dashed border-[#D6C3A5] bg-white px-4 py-5 text-center transition-colors hover:border-[#B86128] disabled:opacity-60"
        >
          {uploading ? (
            <div className="rogha-skeleton h-14 w-28 rounded-[10px]" />
          ) : (
            <UploadCloud className="h-6 w-6 text-[#B86128]" />
          )}
          <span className="mt-2 text-sm font-semibold text-[#3D2112]">
            {uploading ? 'Uploading screenshot...' : label}
          </span>
          <span className="mt-0.5 text-xs leading-snug text-[#755E4D]">{hint}</span>
        </button>
      )}
    </div>
  );
}

export function RegistrationFormCard({
  event,
  defaultPaymentNote = '',
}: RegistrationFormCardProps) {
  const fields: EventFormField[] =
    event.formFields && event.formFields.length > 0 ? event.formFields : DEFAULT_FORM_FIELDS;

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [paymentCategory, setPaymentCategory] = useState<PaymentCategory>('');
  const [screenshotFile, setScreenshotFile] = useState('');
  const [screenshotPreview, setScreenshotPreview] = useState('');
  const [studentIdFile, setStudentIdFile] = useState('');
  const [studentIdPreview, setStudentIdPreview] = useState('');
  const [uploadingShot, setUploadingShot] = useState<'' | 'payment' | 'studentId'>('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<{name: string; code: string} | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    setAnswers({});
    setPaymentCategory('');
    setScreenshotFile('');
    setScreenshotPreview('');
    setStudentIdFile('');
    setStudentIdPreview('');
    setUploadingShot('');
    setError(null);
    setSubmitted(null);
  }, [event.slug]);

  const isPaid = event.feeAmount > 0;

  const handleScreenshotPick = async (
    kind: 'payment' | 'studentId',
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setError(null);
    setUploadingShot(kind);
    try {
      const uploaded = await uploadPaymentScreenshot(file);
      if (kind === 'studentId') {
        setStudentIdFile(uploaded.file);
        setStudentIdPreview(uploaded.previewDataUrl);
      } else {
        setScreenshotFile(uploaded.file);
        setScreenshotPreview(uploaded.previewDataUrl);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload screenshot.');
    } finally {
      setUploadingShot('');
      input.value = '';
    }
  };

  const selectPaymentCategory = (category: 'regular' | 'student') => {
    setPaymentCategory(category);
    setError(null);
    if (category === 'regular') {
      setStudentIdFile('');
      setStudentIdPreview('');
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

    if (isPaid && !paymentCategory) {
      setError('Please choose a payment category (Regular or Student).');
      return;
    }
    if (isPaid && !screenshotFile) {
      setError('Please upload your payment screenshot before submitting.');
      return;
    }
    if (isPaid && paymentCategory === 'student' && !studentIdFile) {
      setError('Please upload your student ID screenshot before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitGuestRegistration({
        eventSlug: event.slug,
        answers,
        paymentCategory,
        screenshotFile,
        studentIdFile: paymentCategory === 'student' ? studentIdFile : '',
      });
      setSubmitted({name: res.fullName, code: res.referenceCode});
      setAnswers({});
      setPaymentCategory('');
      setScreenshotFile('');
      setScreenshotPreview('');
      setStudentIdFile('');
      setStudentIdPreview('');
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
            ? paymentCategory === 'student'
              ? 'Your student ID and payment screenshots are pending review. You will be notified once an organizer approves it.'
              : 'Your payment screenshot is pending review. You will be notified once an organizer approves it.'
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

      {/* Payment instructions & categorized proof inside the form flow */}
      {isPaid ? (
        <div className="space-y-4 rounded-[14px] border border-[#DFD0B8] bg-[#FAF5EC] p-4 sm:p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-serif text-lg font-bold text-[#3D2112]">Payment &amp; verification</h3>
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

          <div>
            <p className="text-xs font-semibold text-[#5C3723]">
              Payment category <span className="text-[#B86128]">*</span>
            </p>
            <div
              role="radiogroup"
              aria-label="Payment category"
              className="mt-2 grid grid-cols-2 gap-2.5"
            >
              <button
                type="button"
                role="radio"
                aria-checked={paymentCategory === 'regular'}
                onClick={() => selectPaymentCategory('regular')}
                className={`rounded-[12px] border px-3.5 py-3 text-left transition-colors ${
                  paymentCategory === 'regular'
                    ? 'border-[#B86128] bg-[#B86128] text-white'
                    : 'border-[#D6C3A5] bg-white text-[#3D2112] hover:border-[#B86128]'
                }`}
              >
                <span className="block text-sm font-semibold">Regular</span>
                <span
                  className={`mt-0.5 block text-[11px] ${
                    paymentCategory === 'regular' ? 'text-white/85' : 'text-[#755E4D]'
                  }`}
                >
                  Standard attendee
                </span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={paymentCategory === 'student'}
                onClick={() => selectPaymentCategory('student')}
                className={`rounded-[12px] border px-3.5 py-3 text-left transition-colors ${
                  paymentCategory === 'student'
                    ? 'border-[#B86128] bg-[#B86128] text-white'
                    : 'border-[#D6C3A5] bg-white text-[#3D2112] hover:border-[#B86128]'
                }`}
              >
                <span className="block text-sm font-semibold">Student</span>
                <span
                  className={`mt-0.5 block text-[11px] ${
                    paymentCategory === 'student' ? 'text-white/85' : 'text-[#755E4D]'
                  }`}
                >
                  Student ID + payment required
                </span>
              </button>
            </div>
          </div>

          {paymentCategory ? (
            <div
              className={`grid grid-cols-1 gap-3 ${
                paymentCategory === 'student' ? 'sm:grid-cols-2' : ''
              }`}
            >
              {paymentCategory === 'student' ? (
                <ScreenshotUploadField
                  label="Student ID screenshot *"
                  attachedLabel="Student ID attached"
                  hint="Clear photo of your student card"
                  preview={studentIdPreview}
                  uploading={uploadingShot === 'studentId'}
                  disabled={uploadingShot !== '' || submitting}
                  onPick={(e) => void handleScreenshotPick('studentId', e)}
                  onRemove={() => {
                    setStudentIdFile('');
                    setStudentIdPreview('');
                  }}
                />
              ) : null}
              <ScreenshotUploadField
                label="Payment screenshot *"
                attachedLabel="Payment attached"
                hint="Proof of your transfer (private)"
                preview={screenshotPreview}
                uploading={uploadingShot === 'payment'}
                disabled={uploadingShot !== '' || submitting}
                onPick={(e) => void handleScreenshotPick('payment', e)}
                onRemove={() => {
                  setScreenshotFile('');
                  setScreenshotPreview('');
                }}
              />
            </div>
          ) : (
            <p className="rounded-[10px] border border-dashed border-[#D6C3A5] bg-white/60 px-3.5 py-3 text-xs text-[#755E4D]">
              Choose Regular or Student to see the required screenshot uploads.
            </p>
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
        disabled={submitting || uploadingShot !== ''}
        className="clay-btn-primary inline-flex min-h-[48px] w-full items-center justify-center px-6 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? 'Submitting application...' : 'Submit registration'}
      </button>
    </form>
  );
}
