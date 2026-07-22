export default function Footer() {
  return (
    <footer className="mt-24 border-t border-white/5">
      <div className="mx-auto max-w-7xl px-6 py-10 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-2 font-bold">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-background text-sm">
            🥗
          </span>
          FoodBridge AI
        </div>
        <p className="text-sm text-text-secondary">
          Built to rescue surplus food and connect it with the people who need it — before it's too late.
        </p>
        <p className="text-xs text-text-secondary">© {new Date().getFullYear()} FoodBridge AI</p>
      </div>
    </footer>
  );
}
