import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { prepareReminder } from '@/lib/receipts.functions';

export function AdminOrderWhatsApp({ id, status }: { id: string; status: string }) {
  const prepare = useServerFn(prepareReminder);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fallback, setFallback] = useState('');
  if (!['pending', 'processing', 'under_review'].includes(status)) return null;

  async function openWhatsApp() {
    if (busy) return;
    setBusy(true); setError('');
    try {
      const message = await prepare({ data: { id } });
      const url = `https://api.whatsapp.com/send?phone=${message.phone}&text=${encodeURIComponent(message.message)}`;
      // Always keep a real link visible: embedded previews and popup blockers can stop automatic opening.
      setFallback(url);
      const tab = window.open(url, '_blank');
      if (tab) tab.opener = null;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível abrir o WhatsApp.');
    } finally { setBusy(false); }
  }

  return <div className="min-w-0 space-y-2">
    {fallback
      ? <Button asChild size="sm" className="w-full"><a href={fallback} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden="true"/>Abrir conversa no WhatsApp</a></Button>
      : <Button size="sm" variant="outline" disabled={busy} onClick={() => void openWhatsApp()} className="w-full">
          <MessageCircle aria-hidden="true"/>{busy ? 'Preparando…' : 'WhatsApp'}
        </Button>}
    {error && <p role="alert" className="break-words text-xs text-destructive">{error}</p>}
  </div>;
}