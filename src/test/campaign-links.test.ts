import { describe, it, expect } from 'vitest';
import { buildCampaignLink, defaultCampaignPreset, storeCampaignTargets } from '@/lib/campaign-links';

const ORIGIN = 'https://dingobel.lovable.app';
const PRESET = { utm_source: 'tiktok', utm_medium: 'cpc', utm_campaign: 'natal', src: 'tt' };

describe('campaign links', () => {
  it('generates the complete dynamic TikTok preset from just a link', () => {
    const r = buildCampaignLink('https://www.hodingobel.site/', defaultCampaignPreset());
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.warnings).toEqual([]);
    expect(Object.fromEntries(new URL(r.url).searchParams)).toEqual({
      utm_source: 'tiktok',
      utm_campaign: '__CAMPAIGN_NAME__|__CAMPAIGN_ID__',
      utm_medium: '__AID_NAME__|__AID__',
      utm_content: '__CID_NAME__|__CID__',
      utm_term: '__PLACEMENT__',
      utm_id: '__CAMPAIGN_ID__',
      cname: '__CAMPAIGN_NAME__|__CAMPAIGN_ID__',
      adname: '__AID_NAME__|__AID__',
      search: '__CID_NAME__|__CID__',
    });
  });

  it('preserves supplied identities, click ID and product option with the automatic preset', () => {
    const r = buildCampaignLink('https://www.hodingobel.site/produto/arvore-natal-kit?utm_campaign=Natal%7C123&ttclid=real-click&src=tt&sck=abc&option=120cm#foto', defaultCampaignPreset());
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const url = new URL(r.url);
    expect(url.searchParams.getAll('utm_campaign')).toEqual(['Natal|123']);
    expect(url.searchParams.get('ttclid')).toBe('real-click');
    expect(url.searchParams.get('src')).toBe('tt');
    expect(url.searchParams.get('sck')).toBe('abc');
    expect(url.searchParams.get('option')).toBe('120cm');
    expect(url.hash).toBe('#foto');
  });

  it('adds missing campaign parameters and keeps the fragment', () => {
    const r = buildCampaignLink(`${ORIGIN}/produto/arvore-natal-kit#topo`, PRESET);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.url).toBe(`${ORIGIN}/produto/arvore-natal-kit?utm_source=tiktok&utm_medium=cpc&utm_campaign=natal&src=tt#topo`);
    expect(r.added).toEqual(['utm_source', 'utm_medium', 'utm_campaign', 'src']);
  });

  it('keeps parameters already in the link instead of duplicating them', () => {
    const r = buildCampaignLink(`${ORIGIN}/?utm_source=facebook&utm_campaign=outro`, PRESET, 'keep');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.url).toBe(`${ORIGIN}/?utm_source=facebook&utm_campaign=outro&utm_medium=cpc&src=tt`);
    expect(r.kept).toEqual(['utm_source', 'utm_campaign']);
    expect(r.added).toEqual(['utm_medium', 'src']);
  });

  it('replaces only the chosen parameters and leaves the rest untouched', () => {
    const r = buildCampaignLink(`${ORIGIN}/?utm_source=facebook&next=https%3A%2F%2Fexemplo.com%2Fa%2Fb`, PRESET, 'replace');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.url).toBe(`${ORIGIN}/?utm_source=tiktok&next=https%3A%2F%2Fexemplo.com%2Fa%2Fb&utm_medium=cpc&utm_campaign=natal&src=tt`);
    expect(r.replaced).toEqual(['utm_source']);
  });

  it('rejects links that are not a web page', () => {
    expect(buildCampaignLink('javascript:alert(1)', PRESET).ok).toBe(false);
    expect(buildCampaignLink('produto/arvore', PRESET).ok).toBe(false);
    expect(buildCampaignLink('', PRESET).ok).toBe(false);
  });

  it('warns about unresolved macros and repeated parameters', () => {
    const r = buildCampaignLink(`${ORIGIN}/?utm_source=facebook&utm_source=google`, { utm_campaign: '{{campaign.name}}' });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.warnings.some(w => w.includes('utm_source'))).toBe(true);
    expect(r.warnings.some(w => w.includes('macro'))).toBe(true);
  });

  it('lists the storefront pages for a batch run', () => {
    const targets = storeCampaignTargets(ORIGIN);
    expect(targets[0]).toEqual({ label: 'Página inicial', url: `${ORIGIN}/` });
    expect(targets.map(t => t.url)).toContain(`${ORIGIN}/produto/lanterna-ultra-brilho`);
    expect(targets).toHaveLength(2);
  });
});
