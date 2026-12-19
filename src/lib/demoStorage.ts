import {
  initialDonationState
} from './donations';

import type { DonationState } from './donations';

const STORAGE_KEY = 'furbridge-demo-v1';

export function restoreDemoState(): DonationState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);

    if (!raw) return initialDonationState;

    const data = JSON.parse(raw);

    if (
      !Array.isArray(data.campaigns) ||
      !Array.isArray(data.receipts)
    ) {
      return initialDonationState;
    }

    const validCampaigns = data.campaigns.every((campaign: unknown) => {
      if (typeof campaign !== 'object' || campaign === null) return false;

      const c = campaign as Record<string, unknown>;

      return (
        typeof c.id === 'string' &&
        typeof c.name === 'string' &&
        typeof c.goal === 'number' &&
        Number.isFinite(c.goal) &&
        c.goal > 0 &&
        typeof c.raised === 'number' &&
        Number.isFinite(c.raised) &&
        c.raised >= 0 &&
        c.raised <= c.goal &&
        typeof c.risk === 'number' &&
        c.risk >= 0 &&
        c.risk <= 1 &&
        typeof c.verified === 'boolean' &&
        (c.animal === 'Dog' || c.animal === 'Cat') &&
        (c.careNeed === undefined || typeof c.careNeed === 'string')
      );
    });

    const validReceipts = data.receipts.every((receipt: unknown) => {
      if (typeof receipt !== 'object' || receipt === null) return false;

      const r = receipt as Record<string, unknown>;

      return (
        typeof r.id === 'string' &&
        typeof r.pet === 'string' &&
        typeof r.amount === 'number' &&
        Number.isFinite(r.amount) &&
        r.amount > 0 &&
        typeof r.completedAt === 'string'
      );
    });

    if (!validCampaigns || !validReceipts) {
      return initialDonationState;
    }

    return {
      campaigns: data.campaigns,
      receipts: data.receipts,
      pledges: Array.isArray(data.pledges) ? data.pledges : [],
      error: ''
    };
  } catch {
    return initialDonationState;
  }
}

export function saveDemoState(state: DonationState) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        campaigns: state.campaigns,
        receipts: state.receipts,
        pledges: state.pledges
      })
    );
  } catch {
    console.warn('Local demo storage unavailable');
  }
}
