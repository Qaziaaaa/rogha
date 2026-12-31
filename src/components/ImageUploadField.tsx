import {useRef, useState, type ChangeEvent, type DragEvent} from 'react';
import {ImagePlus, Link2, Trash2, UploadCloud} from 'lucide-react';
import {uploadOrganizerImage} from '../lib/uploads';

interface ImageUploadFieldProps {
  value: string;
  onChange: (url: string) => void;
  label?: string;
  hint?: string;
  aspectClassName?: string;
  fitClassName?: string;
  allowLink?: boolean;
}

export function ImageUploadField({
  value,
  onChange,
  label = 'Cover photo',
  hint = 'JPG, PNG, or WebP. Resized automatically.',
  aspectClassName = 'aspect-[16/9]',
  fitClassName = 'object-cover',
  allowLink = true,
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showLinkInput, setShowLinkInput] = useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const url = await uploadOrganizerImage(file);
      onChange(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload photo.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const onInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    void handleFile(e.target.files?.[0]);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    void handleFile(e.dataTransfer.files?.[0]);
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#5C3723]">{label}</span>
        {allowLink ? (
          <button
            type="button"
            onClick={() => setShowLinkInput((prev) => !prev)}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#755E4D] hover:text-[#B86128]"
          >
            <Link2 className="h-3 w-3" />
            <span>{showLinkInput ? 'Hide link option' : 'Or paste link'}</span>
          </button>
        ) : null}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={onInputChange}
        className="sr-only"
      />

      {value ? (
        <div className="relative mt-2 overflow-hidden rounded-[12px] border border-[#DFD0B8] bg-[#EDE2CE]">
          <img
            src={value}
            alt="Uploaded preview"
            className={`${aspectClassName} max-h-[220px] w-full ${fitClassName}`}
          />
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DFD0B8] bg-[#FAF5EC] px-3.5 py-2.5">
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#D6C3A5] bg-white px-3.5 text-xs font-semibold text-[#3D2112] hover:border-[#B86128] hover:text-[#B86128] disabled:opacity-60 sm:min-h-[36px]"
            >
              <ImagePlus className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
              <span>{uploading ? 'Uploading...' : 'Change photo'}</span>
            </button>
            <button
              type="button"
              onClick={() => onChange('')}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-[#755E4D] hover:text-[#963322] sm:min-h-[36px]"
            >
              <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
              <span>Remove</span>
            </button>
          </div>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`mt-2 flex cursor-pointer flex-col items-center justify-center rounded-[12px] border-2 border-dashed px-5 py-8 text-center transition-colors active:bg-[#EFE4D0]/60 sm:py-6 ${
            dragging
              ? 'border-[#B86128] bg-[#B86128]/8'
              : 'border-[#D6C3A5] bg-[#FAF5EC] hover:border-[#B86128]/70 hover:bg-[#FFFBF4]'
          }`}
        >
          {uploading ? (
            <div className="rogha-skeleton h-16 w-28 rounded-[10px]" />
          ) : (
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#B86128]/10 text-[#B86128]">
              <UploadCloud className="h-6 w-6" />
            </span>
          )}
          <p className="mt-2.5 text-sm font-semibold text-[#3D2112]">
            {uploading ? 'Uploading photo...' : 'Tap to choose photo from phone'}
          </p>
          <p className="mt-1 text-xs text-[#755E4D]">{hint}</p>
        </div>
      )}

      {allowLink && showLinkInput ? (
        <input
          type="url"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://example.com/photo.jpg"
          className="clay-input mt-2.5 min-h-[44px] w-full px-3.5 py-2.5 text-base text-[#3D2112] placeholder:text-[#96816D] sm:text-sm"
        />
      ) : null}

      {error ? (
        <p className="mt-2 text-xs font-medium text-[#963322]" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
