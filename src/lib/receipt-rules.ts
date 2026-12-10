import { z } from 'zod';
export const MAX_RECEIPT_BYTES = 2 * 1024 * 1024;
export const receiptAccess = z.object({ token: z.string().regex(/^[a-f0-9]{64}$/) });
export function receiptType(bytes: Uint8Array) {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { mime: 'image/jpeg', ext: 'jpg' };
  if ([137,80,78,71,13,10,26,10].every((v,i) => bytes[i] === v)) return { mime: 'image/png', ext: 'png' };
  if (new TextDecoder().decode(bytes.slice(0,5)) === '%PDF-') return { mime: 'application/pdf', ext: 'pdf' };
  throw new Error('Envie uma imagem JPG, PNG ou um PDF válido.');
}
export function pendingReminder(order: { name: string; amount: number; code: string }, url: string) {
  const name = order.name.trim().split(/\s+/)[0] || 'cliente';
  const amount = (order.amount / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  return `Olá, ${name}! Aqui é a Luzevela. Seu pedido no valor de *${amount}* via Pix ainda está aguardando confirmação.\n\n*COPIAR PIX* - toque no link abaixo e depois no botão Copiar Pix:\n\n${url}\n\n*Se você já pagou, envie o comprovante pelo mesmo link.*`;
}
export function paidReminder(order: { name: string; amount: number }) {
  const name = order.name.trim().split(/\s+/)[0] || 'cliente';
  const amount = (order.amount / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  return `Olá, ${name}! Aqui é a Luzevela. Confirmamos o recebimento do seu pagamento de *${amount}* via Pix e seu pedido já está em preparação para envio.\n\nVocê pode acompanhar tudo por aqui. Se precisar de qualquer ajuda, responda esta mensagem.`;
}