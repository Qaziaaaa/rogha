export function AdminAuthSkeleton() {
  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md flex-col justify-center px-6 py-16">
      <div className="clay-surface space-y-5 p-8 sm:p-10">
        <div className="flex flex-col items-center gap-3">
          <div className="rogha-skeleton h-[74px] w-[74px] rounded-full" />
          <div className="rogha-skeleton h-7 w-48" />
          <div className="rogha-skeleton h-4 w-64 max-w-full" />
        </div>
        <div className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <div className="rogha-skeleton h-3.5 w-16" />
            <div className="rogha-skeleton h-11 w-full" />
          </div>
          <div className="space-y-1.5">
            <div className="rogha-skeleton h-3.5 w-20" />
            <div className="rogha-skeleton h-11 w-full" />
          </div>
          <div className="rogha-skeleton mt-2 h-11 w-full rounded-[12px]" />
        </div>
      </div>
    </div>
  );
}

export function AdminTabSkeleton({
  tab,
}: {
  tab: 'events' | 'registrations' | 'gallery' | 'settings';
}) {
  if (tab === 'gallery') {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading gallery">
        <div className="clay-surface space-y-4 p-6">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="rogha-skeleton h-7 w-28" />
              <div className="rogha-skeleton h-3.5 w-60 max-w-full" />
            </div>
            <div className="rogha-skeleton h-9 w-40" />
          </div>
          <div className="rogha-skeleton h-36 w-full rounded-[12px]" />
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="clay-surface space-y-3 p-3.5">
              <div className="rogha-skeleton aspect-[4/3] w-full rounded-[10px]" />
              <div className="flex items-center justify-between gap-3">
                <div className="flex-1 space-y-1.5">
                  <div className="rogha-skeleton h-4 w-3/4" />
                  <div className="rogha-skeleton h-3 w-1/2" />
                </div>
                <div className="flex gap-1.5">
                  <div className="rogha-skeleton h-8 w-8 rounded-lg" />
                  <div className="rogha-skeleton h-8 w-8 rounded-lg" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (tab === 'registrations') {
    return (
      <div className="space-y-5" aria-busy="true" aria-label="Loading registrations">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="rogha-skeleton h-7 w-40" />
            <div className="rogha-skeleton h-3.5 w-64 max-w-full" />
          </div>
          <div className="rogha-skeleton h-10 w-32 rounded-[10px]" />
        </div>
        <div className="flex flex-wrap gap-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="rogha-skeleton h-9 w-24 rounded-lg" />
          ))}
        </div>
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="clay-surface flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-start"
            >
              <div className="flex-1 space-y-2.5">
                <div className="flex items-center gap-2">
                  <div className="rogha-skeleton h-5 w-36" />
                  <div className="rogha-skeleton h-5 w-16 rounded-md" />
                  <div className="rogha-skeleton h-5 w-16 rounded-md" />
                </div>
                <div className="rogha-skeleton h-3.5 w-44" />
                <div className="rogha-skeleton h-3 w-64 max-w-full" />
                <div className="rogha-skeleton h-14 w-full rounded-lg" />
              </div>
              <div className="flex gap-2 sm:shrink-0">
                <div className="rogha-skeleton h-10 w-24 rounded-[10px]" />
                <div className="rogha-skeleton h-10 w-24 rounded-[10px]" />
                <div className="rogha-skeleton h-10 w-10 rounded-[10px]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (tab === 'settings') {
    return (
      <div className="clay-surface max-w-2xl space-y-5 p-6 sm:p-8" aria-busy="true" aria-label="Loading settings">
        <div className="rogha-skeleton h-7 w-36" />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="space-y-1.5">
            <div className="rogha-skeleton h-3.5 w-28" />
            <div className="rogha-skeleton h-11 w-full" />
          </div>
        ))}
        <div className="rogha-skeleton h-11 w-36 rounded-[12px]" />
      </div>
    );
  }

  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading gatherings">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="rogha-skeleton h-7 w-36" />
          <div className="rogha-skeleton h-3.5 w-72 max-w-full" />
        </div>
        <div className="rogha-skeleton h-11 w-36 rounded-[12px]" />
      </div>
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="clay-surface flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
          >
            <div className="flex-1 space-y-2.5">
              <div className="rogha-skeleton h-3.5 w-56 max-w-full" />
              <div className="rogha-skeleton h-6 w-2/3" />
              <div className="flex gap-2 pt-1">
                <div className="rogha-skeleton h-8 w-24 rounded-lg" />
                <div className="rogha-skeleton h-8 w-28 rounded-lg" />
              </div>
            </div>
            <div className="flex gap-2 sm:shrink-0">
              <div className="rogha-skeleton h-9 w-16 rounded-[10px]" />
              <div className="rogha-skeleton h-9 w-24 rounded-[10px]" />
              <div className="rogha-skeleton h-9 w-16 rounded-[10px]" />
              <div className="rogha-skeleton h-9 w-9 rounded-[10px]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
