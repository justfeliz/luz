export function StoreLoading() {
  return (
    <div role="status" aria-live="polite" aria-label="Carregando" className="fixed inset-0 z-[100] flex items-center justify-center bg-background/70">
      <div className="store-loading-box">
        <div className="store-loading-dots" aria-hidden="true">
          <span className="store-loading-dot store-loading-dot-cyan" />
          <span className="store-loading-dot store-loading-dot-red" />
        </div>
        <span className="store-loading-text">Carregando...</span>
      </div>
    </div>
  );
}