import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';

export const analyzeCheckoutFailures = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ report: z.string().trim().min(5).max(4000), days: z.number().int().min(1).max(30) }))
  .handler(async ({ data, context }) => {
    const { data: admin, error } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    if (error || !admin) throw new Error('Acesso restrito ao administrador.');
    const { analyzeFailures } = await import('./checkout-failures.server');
    return analyzeFailures(context.supabase, data.report, data.days);
  });
