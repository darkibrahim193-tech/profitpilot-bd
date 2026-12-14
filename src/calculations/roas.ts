export interface AdsInput {
  adSpend: number;
  impressions: number;
  clicks: number;
  orders: number;
  revenue: number;
  profitBeforeAds: number;
}

export interface AdsResult {
  roas: number;
  breakEvenRoas: number;
  cpa: number;
  cpc: number;
  ctrPercent: number;
  conversionPercent: number;
  averageOrderValue: number;
  netAfterAds: number;
  verdict: 'profitable' | 'break-even' | 'losing' | 'no-data';
}

export function calculateAds(input: AdsInput): AdsResult {
  const roas = input.adSpend > 0 ? input.revenue / input.adSpend : 0;
  const breakEvenRoas =
    input.profitBeforeAds > 0 ? input.revenue / input.profitBeforeAds : 0;
  const netAfterAds = input.profitBeforeAds - input.adSpend;
  let verdict: AdsResult['verdict'] = 'no-data';
  if (input.adSpend > 0 && input.revenue > 0) {
    verdict = netAfterAds > 0 ? 'profitable' : netAfterAds === 0 ? 'break-even' : 'losing';
  }
  return {
    roas,
    breakEvenRoas,
    cpa: input.orders > 0 ? input.adSpend / input.orders : 0,
    cpc: input.clicks > 0 ? input.adSpend / input.clicks : 0,
    ctrPercent: input.impressions > 0 ? (input.clicks / input.impressions) * 100 : 0,
    conversionPercent: input.clicks > 0 ? (input.orders / input.clicks) * 100 : 0,
    averageOrderValue: input.orders > 0 ? input.revenue / input.orders : 0,
    netAfterAds,
    verdict,
  };
}
