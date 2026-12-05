export function GuestSplash({ label = "Setting your table" }: { label?: string }) {
  return (
    <div className="grid min-h-dvh flex-1 place-items-center bg-canvas">
      <div className="flex flex-col items-center gap-4">
        <div className="relative size-14">
          <span className="absolute inset-0 animate-ping rounded-2xl bg-brand/20" />
          <span className="absolute inset-0 rounded-2xl bg-brand" />
          <span className="absolute inset-[30%] rounded-full bg-accent" />
        </div>
        <p className="text-sm font-medium text-ink-3">{label}…</p>
      </div>
    </div>
  );
}
