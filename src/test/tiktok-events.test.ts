import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock("@/lib/dialog.server", () => ({ reportDialog: vi.fn().mockResolvedValue(undefined) }));
import { reportPaidOrder } from '@/lib/tiktok-events.server';

const mocks = vi.hoisted(() => ({ from:vi.fn(),claim:vi.fn(),persist:vi.fn(),lead:vi.fn(),eq:vi.fn(),not:vi.fn() }));
vi.mock('@/integrations/supabase/client.server', () => ({supabaseAdmin:{from:mocks.from}}));
vi.mock('@/lib/trackfinder.server', () => ({ reportTrackfinder: vi.fn().mockResolvedValue(undefined) }));
vi.mock('@/lib/pushcut.server', () => ({ notifyPushcut: vi.fn().mockResolvedValue(undefined) }));

describe('Authoritative TikTok purchase reporting', () => {
  beforeEach(() => {
    vi.clearAllMocks();vi.stubEnv('TIKTOK_ACCESS_TOKEN','test');vi.stubEnv('TIKTOK_PIXEL_ID','TESTPIXEL');
    const chain:any={eq:mocks.eq,not:mocks.not,is:()=>chain,select:()=>chain,maybeSingle:mocks.claim};
    mocks.eq.mockReturnValue(chain);mocks.not.mockReturnValue(chain);
    let updates=0;
    mocks.from.mockImplementation((table:string)=>table==='leads'?{select:()=>({eq:()=>({maybeSingle:mocks.lead})})}:{update:(value:unknown)=>{updates++; if(updates===1)return chain;const p:any=mocks.persist(value);return {eq:()=>p};}});
    mocks.persist.mockResolvedValue({error:null});mocks.lead.mockResolvedValue({data:{advertising_blocked:false,country:'BR',landing:'/',user_agent:'Test browser',ttp:'ttp_test.1',ttclid:'click_test'}});
    vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(JSON.stringify({code:0,request_id:'request_test'}),{status:200})));
  });
  it('sends nothing when approved order claim is not available',async()=>{mocks.claim.mockResolvedValue({data:null});await reportPaidOrder('order-1');expect(fetch).not.toHaveBeenCalled();expect(mocks.eq).toHaveBeenCalledWith('status','approved');expect(mocks.not).toHaveBeenCalledWith('paid_at','is',null);});
  it('sends first approval time and shared id and stores provider response',async()=>{
    mocks.claim.mockResolvedValue({data:{advertising_blocked:false,id:'order-1',paid_at:'2026-10-15T00:00:00Z',amount:8123,quantity:1}});
    await reportPaidOrder('order-1');
    const call=vi.mocked(fetch).mock.calls.at(0);if(!call)throw new Error('Missing request');const options=call[1] as RequestInit | undefined;const body=JSON.parse(String(options?.body));
    expect(body.data[0]).toMatchObject({event:'Purchase',event_id:'paid-order-1',event_time:1792022400,properties:{value:81.23,currency:'BRL'}});
    expect(body.test_event_code).toBeUndefined(); expect(body.data[0].user).toMatchObject({ttp:'ttp_test.1',ttclid:'click_test',user_agent:'Test browser'});
    const saved=mocks.persist.mock.calls.at(0)?.[0];expect(JSON.parse(saved.tiktok_result)).toMatchObject({http:200,code:0,accepted:true,request_id:'request_test'});
  });
  it('releases the sending claim when response persistence fails', async () => {
    mocks.claim.mockResolvedValue({data:{advertising_blocked:false,id:'order-1',paid_at:'2026-10-15T00:00:00Z',amount:8123,quantity:1}});
    mocks.persist.mockResolvedValueOnce({error:new Error('Database unavailable')}).mockResolvedValueOnce({error:null});
    await expect(reportPaidOrder('order-1')).rejects.toThrow('TikTok response persistence failed');
    expect(mocks.persist).toHaveBeenLastCalledWith({tiktok_sent_at:null});
  });
  it('keeps an unknown-region order retryable without sending advertising data', async () => {
    mocks.claim.mockResolvedValue({data:{id:'order-1',paid_at:'2026-10-15T00:00:00Z',amount:8123,quantity:1}});
    mocks.lead.mockResolvedValue({data:{country:null}});
    await reportPaidOrder('order-1');
    expect(fetch).not.toHaveBeenCalled();
    expect(mocks.persist).toHaveBeenCalledWith({tiktok_result:'skipped: region',tiktok_sent_at:null});
  });
  it('does not send when advertising was blocked at order creation', async () => {
    mocks.claim.mockResolvedValue({data:{advertising_blocked:true,id:'order-1',paid_at:'2026-10-15T00:00:00Z',amount:8123,quantity:1}});
    await reportPaidOrder('order-1');
    expect(fetch).not.toHaveBeenCalled();
  });
  it('does not send after the visitor blocks advertising later', async () => {
    mocks.claim.mockResolvedValue({data:{advertising_blocked:false,id:'order-1',paid_at:'2026-10-15T00:00:00Z',amount:8123,quantity:1}});
    mocks.lead.mockResolvedValue({data:{country:'BR',advertising_blocked:true}});
    await reportPaidOrder('order-1');
    expect(fetch).not.toHaveBeenCalled();
  });
  it('reports the actual standalone product and amount', async () => {
    mocks.claim.mockResolvedValue({data:{advertising_blocked:false,id:'order-2',paid_at:'2026-10-15T00:00:00Z',amount:7678,quantity:1,option_name:'produto:lavadora'}});
    await reportPaidOrder('order-2');
    const call = vi.mocked(fetch).mock.calls.at(0);
    const body = JSON.parse(String(call?.[1]?.body));
    expect(body.data[0].properties).toMatchObject({value:76.78,contents:[{content_id:'lavadora',content_name:'Lavadora de Alta Pressão Vonder LAV 1600',quantity:1}]});
  });
  it('sends hashed email, E.164 phone and order external_id, never raw contact data', async () => {
    mocks.claim.mockResolvedValue({data:{advertising_blocked:false,id:'order-3',paid_at:'2026-10-15T00:00:00Z',amount:6800,quantity:1,customer:{email:' Cliente@Gmail.com ',phone:'(51) 99490-2908'}}});
    await reportPaidOrder('order-3');
    const raw = String(vi.mocked(fetch).mock.calls.at(0)?.[1]?.body);
    const { sha256 } = await import('@/lib/tiktok-hash');
    expect(JSON.parse(raw).data[0].user).toMatchObject({ email: await sha256('cliente@gmail.com'), phone: await sha256('+5551994902908'), external_id: await sha256('order-3') });
    expect(raw).not.toContain('Cliente'); expect(raw).not.toContain('99490');
  });
});
import { trackerEnabled } from '@/lib/integration-settings';
describe('active tracker choice', () => {
  it('sends only to the chosen tracker, both when unset', () => {
    expect(trackerEnabled('trackfinder', 'trackfinder')).toBe(true);
    expect(trackerEnabled('trackfinder', 'dialog')).toBe(false);
    expect(trackerEnabled('dialog', 'trackfinder')).toBe(false);
    expect(trackerEnabled('nenhum', 'dialog')).toBe(false);
    expect(trackerEnabled(undefined, 'dialog')).toBe(true);
  });

});
