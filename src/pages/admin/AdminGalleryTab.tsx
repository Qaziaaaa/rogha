import {useMemo, useRef, useState, type ChangeEvent, type DragEvent} from 'react';
import {Star, Trash2, UploadCloud} from 'lucide-react';
import {
  adminCreateGalleryPhoto,
  adminDeleteGalleryPhoto,
  adminUpdateGalleryPhoto,
} from '../../lib/api';
import {cleanTitleFromFilename, uploadOrganizerImage} from '../../lib/uploads';
import {ConfirmDeleteModal} from '../../components/ConfirmDeleteModal';
import type {GalleryPhoto, RoghaEvent} from '../../types/rogha';

interface AdminGalleryTabProps {
  gallery: GalleryPhoto[];
  events: RoghaEvent[];
  onChanged: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function AdminGalleryTab({
  gallery,
  events,
  onChanged,
  onToast,
}: AdminGalleryTabProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedEventSlug, setSelectedEventSlug] = useState('');
  const [albumFilter, setAlbumFilter] = useState('all');
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<GalleryPhoto | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const pastEvents = useMemo(() => events.filter((e) => e.status === 'done'), [events]);
  const doneSlugs = useMemo(() => new Set(pastEvents.map((e) => e.slug)), [pastEvents]);
  const archivePhotos = useMemo(
    () => gallery.filter((p) => !p.eventSlug || !doneSlugs.has(p.eventSlug)),
    [gallery, doneSlugs]
  );
  const albumOptions = useMemo(
    () => [
      ...pastEvents.map((ev) => ({
        key: ev.slug,
        title: ev.title,
        photos: gallery.filter((p) => p.eventSlug === ev.slug),
      })),
      ...(archivePhotos.length > 0
        ? [{key: 'rogha-archive', title: 'Rogha archive', photos: archivePhotos}]
        : []),
    ],
    [pastEvents, gallery, archivePhotos]
  );
  const visiblePhotos =
    albumFilter === 'all'
      ? gallery
      : albumFilter === 'rogha-archive'
        ? archivePhotos
        : gallery.filter((p) => p.eventSlug === albumFilter);
  const activeAlbumTitle =
    albumOptions.find((a) => a.key === albumFilter)?.title || 'All photographs';

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError(null);
    setUploading(true);
    const linkedEvent = events.find((e) => e.slug === selectedEventSlug);
    try {
      let count = 0;
      for (const file of Array.from(files)) {
        const url = await uploadOrganizerImage(file);
        await adminCreateGalleryPhoto({
          title: cleanTitleFromFilename(file.name) || 'Gathering photo',
          caption: '',
          imageUrl: url,
          eventSlug: linkedEvent?.slug || '',
          eventTitle: linkedEvent?.title || '',
          takenDate: linkedEvent?.date || new Date().toISOString().slice(0, 10),
          featured: true,
        });
        count += 1;
      }
      onToast(count === 1 ? 'Photo added to gallery.' : `${count} photos added to gallery.`);
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload photo.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    void handleFiles(e.dataTransfer.files);
  };

  const onInput = (e: ChangeEvent<HTMLInputElement>) => {
    void handleFiles(e.target.files);
  };

  const handleToggleFeatured = async (photo: GalleryPhoto) => {
    try {
      await adminUpdateGalleryPhoto(photo.id, {featured: !photo.featured});
      await onChanged();
    } catch {
      onToast('Could not update photo.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    const target = confirmDelete;
    setDeleteBusy(true);
    try {
      await adminDeleteGalleryPhoto(target.id);
      setConfirmDelete(null);
      setDeletingId(target.id);
      await new Promise((resolve) => window.setTimeout(resolve, 380));
      onToast('Photo deleted.');
      await onChanged();
    } catch {
      setDeletingId(null);
      onToast('Could not delete photo.');
    } finally {
      setDeleteBusy(false);
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="clay-surface p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-serif text-xl font-bold text-[#3D2112] sm:text-2xl">Gallery</h2>
            <p className="text-xs text-[#755E4D]">
              Tap below to pick photos right from your phone gallery.
            </p>
          </div>
          <select
            value={selectedEventSlug}
            onChange={(e) => setSelectedEventSlug(e.target.value)}
            className="clay-input min-h-[44px] w-full px-3 text-base text-[#3D2112] sm:min-h-[38px] sm:w-auto sm:text-xs"
            aria-label="Link upload to past event album"
          >
            <option value="">Rogha archive (no specific event)</option>
            {pastEvents.length > 0 ? (
              <optgroup label="Past event albums">
                {pastEvents.map((ev) => (
                  <option key={ev.slug} value={ev.slug}>
                    {ev.title}
                  </option>
                ))}
              </optgroup>
            ) : null}
          </select>
        </div>

        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          onChange={onInput}
          className="sr-only"
        />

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
          className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-[14px] border-2 border-dashed px-5 py-9 text-center transition-colors active:bg-[#EFE4D0]/70 sm:py-10 ${
            dragging
              ? 'border-[#B86128] bg-[#B86128]/8'
              : 'border-[#D6C3A5] bg-[#FAF5EC] hover:border-[#B86128] hover:bg-[#FFFBF4]'
          }`}
        >
          {uploading ? (
            <div className="grid w-full max-w-xs grid-cols-3 gap-2">
              <div className="rogha-skeleton aspect-[4/3] w-full rounded-md" />
              <div className="rogha-skeleton aspect-[4/3] w-full rounded-md" />
              <div className="rogha-skeleton aspect-[4/3] w-full rounded-md" />
            </div>
          ) : (
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#B86128]/12 text-[#B86128]">
              <UploadCloud className="h-7 w-7" />
            </span>
          )}
          <p className="mt-3 text-sm font-bold text-[#3D2112]">
            {uploading ? 'Uploading photos...' : 'Tap to pick photos from phone'}
          </p>
          <p className="mt-1 text-xs text-[#755E4D]">
            Select one or many photos at once (JPG, PNG, WebP). Photos assigned to a past event
            appear together in that event's album.
          </p>
        </div>

        {error ? (
          <p className="mt-3 text-xs font-medium text-[#963322]" role="alert">
            {error}
          </p>
        ) : null}
      </div>

      {gallery.length === 0 ? (
        <p className="clay-surface px-6 py-10 text-center text-sm text-[#755E4D]">
          No photos in the gallery yet.
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAlbumFilter('all')}
              className={`min-h-[36px] rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                albumFilter === 'all'
                  ? 'border-[#B86128] bg-[#B86128] text-white'
                  : 'border-[#D6C3A5] bg-[#FAF5EC] text-[#5C3723] hover:border-[#B86128]'
              }`}
            >
              All photographs ({gallery.length})
            </button>
            {albumOptions.map((album) => (
              <button
                key={album.key}
                type="button"
                onClick={() => setAlbumFilter(album.key)}
                className={`min-h-[36px] max-w-full truncate rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                  albumFilter === album.key
                    ? 'border-[#B86128] bg-[#B86128] text-white'
                    : 'border-[#D6C3A5] bg-[#FAF5EC] text-[#5C3723] hover:border-[#B86128]'
                }`}
              >
                {album.title} ({album.photos.length})
              </button>
            ))}
          </div>
          <div className="flex items-baseline justify-between gap-3 border-b border-[#D6C3A5] pb-2.5">
            <h3 className="truncate font-serif text-lg font-bold text-[#3D2112]">
              {activeAlbumTitle}
            </h3>
            <span className="shrink-0 text-xs tabular-nums text-[#755E4D]">
              {visiblePhotos.length} {visiblePhotos.length === 1 ? 'photo' : 'photos'}
            </span>
          </div>
          {visiblePhotos.length === 0 ? (
            <p className="clay-surface px-6 py-10 text-center text-sm text-[#755E4D]">
              No photographs in this album yet.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
              {visiblePhotos.map((photo) => {
                const isDeleting = deletingId === photo.id;
                return (
                  <figure
                    key={photo.id}
                    className={`clay-surface overflow-hidden p-2.5 sm:p-3.5 ${
                      isDeleting ? 'rogha-deleting-item' : ''
                    }`}
                  >
                    <img
                      src={photo.imageUrl}
                      alt={photo.title}
                      className="aspect-[4/3] w-full rounded-[10px] bg-[#E8DAC2] object-cover"
                    />
                    <figcaption className="mt-2.5 space-y-2 sm:mt-3 sm:flex sm:items-start sm:justify-between sm:gap-2 sm:space-y-0">
                      <div className="min-w-0">
                        <p className="truncate font-serif text-sm font-bold text-[#3D2112] sm:text-base">
                          {photo.title}
                        </p>
                        {photo.eventTitle ? (
                          <p className="truncate text-[11px] text-[#755E4D] sm:text-xs">{photo.eventTitle}</p>
                        ) : null}
                      </div>
                      <div className="grid shrink-0 grid-cols-2 gap-1.5 sm:flex sm:items-center">
                        <button
                          type="button"
                          onClick={() => void handleToggleFeatured(photo)}
                          title={photo.featured ? 'Featured on home page' : 'Show on home page'}
                          aria-label="Toggle featured"
                          className={`inline-flex h-10 w-full items-center justify-center rounded-lg border sm:h-8 sm:w-8 ${
                            photo.featured
                              ? 'border-[#B86128] bg-[#B86128]/10 text-[#B86128]'
                              : 'border-[#DFD0B8] bg-[#FAF5EC] text-[#755E4D]'
                          }`}
                        >
                          <Star className={`h-4 w-4 sm:h-3.5 sm:w-3.5 ${photo.featured ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => setConfirmDelete(photo)}
                          aria-label={`Delete ${photo.title}`}
                          className="inline-flex h-10 w-full items-center justify-center rounded-lg border border-[#DFD0B8] bg-[#FAF5EC] text-[#755E4D] transition-colors hover:border-[#963322] hover:bg-[#FBF0EE] hover:text-[#963322] disabled:opacity-40 sm:h-8 sm:w-8"
                        >
                          <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                        </button>
                      </div>
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          )}
        </>
      )}

      <ConfirmDeleteModal
        open={Boolean(confirmDelete)}
        title="Delete photo?"
        itemName={confirmDelete?.title || ''}
        description="This permanently removes the photo from the gallery."
        confirmLabel="Delete photo"
        busy={deleteBusy}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
