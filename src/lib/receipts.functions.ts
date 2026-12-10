import { SITE_ORIGIN } from "@/lib/site-origin";
import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { accessSchema, hashToken } from './checkout-rules';
import { MAX_RECEIPT_BYTES, paidReminder, pendingReminder, receiptAccess, receiptType } from './receipt-rules';

export const prepareReceipt = createServerFn({ method: 'POST' }).inputValidator(accessSchema).handler(async ({ data }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: order, error } = await supabaseAdmin.from('payment_orders').select('id').eq('id', data.id).eq('access_hash', await hashToken(data.token)).maybeSingle();
  if (error || !order) throw new Error('Pedido não encontrado.');
  const token = Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2,'0')).join('');
  const { data: row, error: insertError } = await supabaseAdmin.from('payment_receipt_requests').insert({ order_id: order.id, access_hash: await hashToken(token), expires_at: new Date(Date.now()+7*864e5).toISOString() }).select('id').single();
  if (insertError || !row) throw new Error('Não foi possível preparar o envio.');
  return { id: row.id, token };
});

export const prepareReminder = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ id: z.string().uuid() })).handler(async ({ data, context }) => {
  const { data: admin, error: roleError } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
  if (roleError || !admin) throw new Error('Acesso negado.');
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: order, error } = await supabaseAdmin.from('payment_orders').select('id,customer,amount,pix_code,status,expires_at').eq('id',data.id).single();
  if (error || !order) throw new Error('Pedido não encontrado.');
  const buyer = z.object({ name: z.string(), phone: z.string() }).parse(order.customer);
  const phone = buyer.phone.replace(/\D/g,'');
  if (!/^\d{10,11}$/.test(phone)) throw new Error('Telefone do cliente inválido.');
  if (order.status === 'approved') return { phone:`55${phone}`, message:paidReminder({ name:buyer.name, amount:order.amount }) };
  if (!['pending','processing','under_review'].includes(order.status) || !order.pix_code) throw new Error('Este pedido não possui Pix pendente disponível.');
  // An expired Pix is renewed when the customer opens the link, so the reminder stays valid.
  const token = Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2,'0')).join('');
  const { data: row, error: insertError } = await supabaseAdmin.from('payment_receipt_requests').insert({ order_id:order.id, access_hash:await hashToken(token), expires_at:new Date(Date.now()+7*864e5).toISOString() }).select('id').single();
  if (insertError || !row) throw new Error('Não foi possível preparar a mensagem.');
  // Query form (not #) so WhatsApp highlights the whole link as clickable.
  const url = `${SITE_ORIGIN}/comprovante?c=${token}`;
  return { phone:`55${phone}`, message:pendingReminder({ name:buyer.name, amount:order.amount, code:order.pix_code },url) };
});

export const receiptInfo = createServerFn({ method:'POST' }).inputValidator(receiptAccess).handler(async ({ data }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: row, error } = await supabaseAdmin.from('payment_receipt_requests').select('id,order_id,uploaded_at').eq('access_hash',await hashToken(data.token)).gt('expires_at',new Date().toISOString()).maybeSingle();
  if (error || !row) throw new Error('Link inválido ou vencido. Solicite um novo link à loja.');
  const { data: order } = await supabaseAdmin.from('payment_orders').select('amount,pix_code,status,expires_at').eq('id',row.order_id).maybeSingle();
  const open = !!order && ['pending','processing','under_review'].includes(order.status);
  const { pixExpired, renewExpiredPix } = await import('./pix-renew.server');
  let pix = open && order?.pix_code && !pixExpired(order.expires_at) ? { code:order.pix_code, amount:order.amount } : null;
  if (open && !pix) pix = await renewExpiredPix(row.order_id).catch(error => { console.error('Pix renewal failed', { orderId: row.order_id, reason: error instanceof Error ? error.message : 'unknown' }); return null; });
  return { uploaded:!!row.uploaded_at, pix };
});

export const uploadReceipt = createServerFn({ method:'POST' }).inputValidator(receiptAccess.extend({ name:z.string().trim().min(1).max(120), base64:z.string().min(8).max(Math.ceil(MAX_RECEIPT_BYTES/3)*4).regex(/^[A-Za-z0-9+/]+={0,2}$/) })).handler(async ({ data }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: row, error } = await supabaseAdmin.from('payment_receipt_requests').select('id,uploaded_at').eq('access_hash',await hashToken(data.token)).gt('expires_at',new Date().toISOString()).maybeSingle();
  if (error || !row) throw new Error('Link inválido ou vencido.');
  if (row.uploaded_at) return { uploaded:true };
  const bytes = Uint8Array.from(atob(data.base64), c => c.charCodeAt(0));
  if (!bytes.length || bytes.length > MAX_RECEIPT_BYTES) throw new Error('O arquivo deve ter até 2 MB.');
  const type = receiptType(bytes);
  const path = `${row.id}/receipt.${type.ext}`;
  const { error: uploadError } = await supabaseAdmin.storage.from('payment-receipts').upload(path,bytes,{ contentType:type.mime, upsert:true });
  if (uploadError) throw new Error('Não foi possível salvar o comprovante. Tente novamente.');
  const { error: saveError } = await supabaseAdmin.from('payment_receipt_requests').update({ object_path:path, file_name:data.name, uploaded_at:new Date().toISOString() }).eq('id',row.id).is('uploaded_at',null);
  if (saveError) throw new Error('Falha ao registrar o comprovante. Tente novamente.');
  return { uploaded:true };
});

export const listReceipts = createServerFn({ method:'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ id:z.string().uuid() })).handler(async ({ data, context }) => {
  const { data: admin, error: roleError } = await context.supabase.rpc('has_role',{ _user_id:context.userId,_role:'admin' });
  if (roleError || !admin) throw new Error('Acesso negado.');
  const { data: rows, error } = await context.supabase.from('payment_receipt_requests').select('id,file_name,object_path,uploaded_at').eq('order_id',data.id).not('uploaded_at','is',null).order('created_at',{ ascending:false }).limit(50);
  if (error) throw new Error('Não foi possível consultar os comprovantes.');
  return rows;
});
// Admin-only manual approval after reviewing a received receipt; fires the same paid-order reports as bank confirmation.
export const markPaidByReceipt = createServerFn({ method:'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ id:z.string().uuid() })).handler(async ({ data, context }) => {
  const { data: admin, error: roleError } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
  if (roleError || !admin) throw new Error('Acesso negado.');
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: receipt } = await supabaseAdmin.from('payment_receipt_requests').select('id').eq('order_id',data.id).not('uploaded_at','is',null).limit(1).maybeSingle();
  if (!receipt) throw new Error('Este pedido ainda não tem comprovante enviado.');
  const { data: order, error } = await supabaseAdmin.from('payment_orders').update({ status:'approved', updated_at:new Date().toISOString() }).eq('id',data.id).in('status',['pending','processing','under_review']).select('id').maybeSingle();
  if (error) throw new Error('Não foi possível marcar como pago.');
  if (!order) throw new Error('Este pedido não está mais pendente.');
  const { reportPaidOrder } = await import('./tiktok-events.server');
  await reportPaidOrder(order.id).catch(() => {});
  return { ok:true };
});
