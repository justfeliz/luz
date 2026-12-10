import { beforeEach,describe,expect,it,vi } from 'vitest';
import { MAX_RECEIPT_BYTES,paidReminder,pendingReminder,receiptType } from '@/lib/receipt-rules';
const mocks=vi.hoisted(() => ({ from:vi.fn(),upload:vi.fn(),row:vi.fn(),save:vi.fn(),order:vi.fn(),request:vi.fn() }));
vi.mock('@tanstack/react-start',() => ({createServerFn:() => {const builder:any={inputValidator:()=>builder,middleware:()=>builder,handler:(fn:any)=>fn};return builder;},createMiddleware:() => ({})}));
vi.mock('@/integrations/supabase/auth-middleware',() => ({requireSupabaseAuth:{}}));
vi.mock('@/integrations/supabase/client.server',() => ({supabaseAdmin:{from:mocks.from,storage:{from:()=>({upload:mocks.upload})}}}));
import { prepareReminder,uploadReceipt } from '@/lib/receipts.functions';
const access={id:'11111111-1111-4111-8111-111111111111',token:'a'.repeat(64)};
describe('Private payment receipts',() => {
  beforeEach(() => {
    vi.clearAllMocks();
    const read:any={eq:()=>read,gt:()=>read,maybeSingle:mocks.row};
    const write:any={eq:()=>write,is:mocks.save};
    mocks.from.mockReturnValue({select:()=>read,update:()=>write});
    mocks.row.mockResolvedValue({data:{id:access.id,uploaded_at:null},error:null});
    mocks.upload.mockResolvedValue({error:null});mocks.save.mockResolvedValue({error:null});
  });
  it('rejects an invalid order capability before any upload',async() => {
    mocks.row.mockResolvedValue({data:null,error:null});
    await expect((uploadReceipt as any)({data:{...access,name:'receipt.pdf',base64:btoa('%PDF-1.4')}})).rejects.toThrow('Link inválido');
    expect(mocks.upload).not.toHaveBeenCalled();
  });
  it('stores a receipt privately without changing payment orders',async() => {
    await (uploadReceipt as any)({data:{...access,name:'receipt.pdf',base64:btoa('%PDF-1.4')}});
    expect(mocks.upload).toHaveBeenCalledWith(`${access.id}/receipt.pdf`,expect.any(Uint8Array),{contentType:'application/pdf',upsert:true});
    expect(mocks.from.mock.calls.every(([table]) => table==='payment_receipt_requests')).toBe(true);
    expect(mocks.save).toHaveBeenCalled();
  });
  it('rejects files above the 2 MB limit',async() => {
    const base64=btoa('%PDF-'+ 'a'.repeat(MAX_RECEIPT_BYTES));
    await expect((uploadReceipt as any)({data:{...access,name:'receipt.pdf',base64}})).rejects.toThrow('2 MB');
    expect(mocks.upload).not.toHaveBeenCalled();
  });
  it('rejects disguised HTML files',() => {expect(() => receiptType(new TextEncoder().encode('<html>receipt</html>'))).toThrow('válido');});
  it('does not report success when persistence fails',async() => {
    mocks.save.mockResolvedValue({error:{message:'unavailable'}});
    await expect((uploadReceipt as any)({data:{...access,name:'receipt.pdf',base64:btoa('%PDF-1.4')}})).rejects.toThrow('Falha ao registrar');
  });
});
describe('WhatsApp order messages',() => {
  it('pending message carries the real Pix code and the receipt link',() => {
    const url='https://maxforca1.lovable.app/comprovante#x.y';
    const message=pendingReminder({ name:'Maria Silva', amount:7879, code:'PIXCODE123' },url);
    expect(message).toContain('Maria');
    expect(message).toContain('78,79');
    expect(message).not.toContain('PIXCODE123');
    expect(message).toContain(url);
  });
  it('paid message confirms payment without Pix or receipt link',() => {
    const message=paidReminder({ name:'Maria Silva', amount:7879 });
    expect(message).toContain('78,79');
    expect(message).not.toContain('Pix Copia');
    expect(message).not.toContain('/comprovante');
  });
  const ctx={ userId:'u1', supabase:{ rpc:vi.fn().mockResolvedValue({data:true,error:null}) } };
  function orderMock(order:unknown) {
    const read:any={ eq:() => ({ single:mocks.order }) };
    const insert:any={ select:() => ({ single:mocks.request }) };
    mocks.from.mockImplementation((table:string) => table==='payment_orders'?{select:() => read}:{insert:() => insert});
  }
  beforeEach(() => { vi.clearAllMocks(); ctx.supabase.rpc.mockResolvedValue({data:true,error:null}); });
  it('pending order returns a WhatsApp reminder with Pix and creates a receipt capability',async() => {
    orderMock(null);
    mocks.order.mockResolvedValue({data:{customer:{name:'Maria Silva',phone:'11987654321'},amount:7879,pix_code:'PIXCODE123',status:'pending',expires_at:new Date(Date.now()+864e5).toISOString()},error:null});
    mocks.request.mockResolvedValue({data:{id:access.id},error:null});
    const result=await (prepareReminder as any)({data:{id:access.id},context:ctx});
    expect(result.phone).toBe('5511987654321');
    expect(result.message).not.toContain('PIXCODE123');
    expect(result.message).toContain('comprovante');
  });
  it('paid order returns a confirmation message and does not create a receipt capability',async() => {
    orderMock(null);
    mocks.order.mockResolvedValue({data:{customer:{name:'Maria Silva',phone:'11987654321'},amount:7879,pix_code:'PIXCODE123',status:'approved',expires_at:null},error:null});
    const result=await (prepareReminder as any)({data:{id:access.id},context:ctx});
    expect(result.message).toContain('Confirmamos o recebimento');
    expect(result.message).not.toContain('PIXCODE123');
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it('still prepares a reminder for a pending order whose Pix expired, since the link renews it',async() => {
    orderMock(null);
    mocks.order.mockResolvedValue({data:{customer:{name:'Maria Silva',phone:'11987654321'},amount:7879,pix_code:'PIXCODE123',status:'pending',expires_at:new Date(Date.now()-1000).toISOString()},error:null});
    mocks.request.mockResolvedValue({data:{id:access.id},error:null});
    const result=await (prepareReminder as any)({data:{id:access.id},context:ctx});
    expect(result.message).toContain('comprovante?c=');
  });
});