import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';

export const analyzeTikTokTest = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ logs: z.string().min(2).max(30000) }))
  .handler(async ({ data, context }) => {
    const { data: admin, error } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    if (error || !admin) throw new Error('Acesso restrito ao administrador.');
    const { analyzeTestLogs } = await import('./tiktok-diagnostic.server');
    return analyzeTestLogs(data.logs);
  });