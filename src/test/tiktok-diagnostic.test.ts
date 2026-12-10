import { describe, expect, it } from 'vitest';
import { sanitizeTestLogs, PURCHASE_EVENT, paidEventId, tikTokResponseSummary } from '@/lib/tiktok-diagnostic';

describe('TikTok diagnostic safety', () => {
  it('removes private values and remains safe through both sanitization passes', () => {
    const raw = JSON.stringify({access_token:'secret-test-value',user:{email:'private@example.com'},event_id:'private-reference',response:{code:40002,message:'private-test-message'},events:[{event:'Purchase',properties:{currency:'BRL',value:81.23}}]});
    const safe = sanitizeTestLogs(raw);
    expect(safe).not.toContain('secret-test-value'); expect(safe).not.toContain('private@example.com'); expect(safe).not.toContain('private-test-message');
    expect(sanitizeTestLogs(safe)).toContain('has_event_id'); expect(sanitizeTestLogs(safe)).toContain('40002');
  });
  it('rejects malformed JSON and primitive input', () => {
    expect(() => sanitizeTestLogs('not json')).toThrow(); expect(() => sanitizeTestLogs('"text"')).toThrow();
  });
  it('shares the purchase name and deterministic id', () => { expect(PURCHASE_EVENT).toBe('Purchase'); expect(paidEventId('order-1')).toBe('paid-order-1'); });
  it('does not count test events as production acceptance', () => {
    expect(tikTokResponseSummary(JSON.stringify({accepted:true,mode:'test',http:200,code:0})).accepted).toBe(false);
    expect(tikTokResponseSummary(JSON.stringify({accepted:true,mode:'live',http:200,code:0})).accepted).toBe(true);
  });
});