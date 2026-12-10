import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';

export const analyzePaymentDivergence = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ description: z.string().trim().min(10).max(2000), hours: z.number().int().min(1).max(168) }))
  .handler(async ({ data, context }) => {
    const { data: admin, error } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    if (error || !admin) throw new Error('Acesso restrito ao administrador.');
    const { analyzeDivergence } = await import('./payment-divergence.server');
    return analyzeDivergence(data.description, data.hours);
  });
