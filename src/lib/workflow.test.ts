import { describe, it, expect, vi } from 'vitest';

import {
  recommendCampaigns
} from './campaigns';

import type { Campaign } from './campaigns';

import {
  donationReducer,
  initialDonationState
} from './donations';

vi.mock('../ml/riskModel', () => ({
  createRiskPredictor: vi.fn()
}));

const campaigns: Campaign[] = [
  {
    id: '1',
    name: 'Max',
    animal: 'Dog',
    goal: 300,
    raised: 40,
    verified: true,
    risk: 0.75
  },
  {
    id: '2',
    name: 'Luna',
    animal: 'Cat',
    goal: 150,
    raised: 100,
    verified: true,
    risk: 0.50
  },
  {
    id: '3',
    name: 'Coco',
    animal: 'Dog',
    goal: 250,
    raised: 0,
    verified: false,
    risk: 0.90
  }
];

function createState() {
  return donationReducer(initialDonationState, {
    type: 'load',
    campaigns
  });
}

const donation = {
  type: 'donate' as const,
  checkout: {
    id: 'transaction-1',
    campaignId: '2',
    amount: 50
  },
  completedAt: '2026-12-18T00:00:00Z'
};

describe('Campaign recommendations', () => {

  it('excludes unverified campaigns', () => {
    const result = recommendCampaigns(
      campaigns, 'Any', 50, 'priority'
    );

    expect(result.some(c => c.id === '3')).toBe(false);
  });

  it('respects animal preference', () => {
    const result = recommendCampaigns(
      campaigns, 'Cat', 50, 'priority'
    );

    expect(result.every(c => c.animal === 'Cat')).toBe(true);
  });

  it('prioritizes campaigns that can be completed', () => {
    const result = recommendCampaigns(
      campaigns, 'Any', 50, 'complete_goal'
    );

    expect(result[0].id).toBe('2');
  });

  it('caps suggested donations at the funding gap', () => {
    const result = recommendCampaigns(
      campaigns, 'Cat', 100, 'priority'
    );

    expect(result[0].suggestedDonation).toBe(50);
  });

});

describe('Donation and approval workflow', () => {

  it('completes funding and creates a receipt', () => {
    const state = donationReducer(createState(), donation);

    expect(state.campaigns.find(c => c.id === '2')?.raised)
      .toBe(150);

    expect(state.receipts).toHaveLength(1);
  });

  it('prevents duplicate transaction processing', () => {
    const state = donationReducer(createState(), donation);
    const repeated = donationReducer(state, donation);

    expect(repeated).toEqual(state);
  });

  it('prevents campaign overfunding', () => {
    const state = donationReducer(createState(), {
      ...donation,
      checkout: { ...donation.checkout, amount: 100 }
    });

    expect(state.error).toBeTruthy();
    expect(state.receipts).toHaveLength(0);
  });

  it('rejects donations to unverified campaigns', () => {
    const state = donationReducer(createState(), {
      ...donation,
      checkout: { ...donation.checkout, campaignId: '3' }
    });

    expect(state.error).toBeTruthy();
    expect(state.receipts).toHaveLength(0);
  });

  it.each([0, -10, NaN, Infinity])(
    'rejects invalid donation amount %s',
    amount => {
      const state = donationReducer(createState(), {
        ...donation,
        checkout: { ...donation.checkout, amount }
      });

      expect(state.error).toBeTruthy();
      expect(state.receipts).toHaveLength(0);
    }
  );

  it('removes fully funded campaigns from recommendations', () => {
    const state = donationReducer(createState(), donation);

    const result = recommendCampaigns(
      state.campaigns, 'Any', 50, 'priority'
    );

    expect(result.some(c => c.id === '2')).toBe(false);
  });

  it('makes approved campaigns available to donors', () => {
    const state = donationReducer(createState(), {
      type: 'approve',
      campaignId: '3'
    });

    const result = recommendCampaigns(
      state.campaigns, 'Any', 50, 'priority'
    );

    expect(result.some(c => c.id === '3')).toBe(true);
  });

});

describe('Monthly sponsorships', () => {

  const pledge = {
    type: 'pledge' as const,
    checkout: {
      id: 'monthly-1',
      campaignId: '2',
      amount: 30
    }
  };

  const month = {
    type: 'simulate_month' as const,
    pledgeId: 'monthly-1',
    completedAt: '2026-12-18T00:00:00Z'
  };

  it('creates a pledge without collecting funds', () => {
    const state = donationReducer(createState(), pledge);

    expect(state.pledges).toHaveLength(1);
    expect(state.pledges[0].status).toBe('active');
    expect(state.pledges[0].cycles).toBe(0);
    expect(state.receipts).toHaveLength(0);
  });

  it('caps the final contribution and completes sponsorship', () => {
    let state = donationReducer(createState(), pledge);

    state = donationReducer(state, month);
    state = donationReducer(state, month);

    expect(state.receipts.map(r => r.amount)).toEqual([30, 20]);
    expect(state.campaigns.find(c => c.id === '2')?.raised).toBe(150);
    expect(state.pledges[0].status).toBe('completed');
    expect(state.pledges[0].cycles).toBe(2);

    state = donationReducer(state, month);

    expect(state.receipts).toHaveLength(2);
  });

  it('prevents contributions after sponsorship is paused', () => {
    let state = donationReducer(createState(), pledge);

    state = donationReducer(state, {
      type: 'pause',
      pledgeId: 'monthly-1'
    });

    state = donationReducer(state, month);

    expect(state.pledges[0].status).toBe('paused');
    expect(state.receipts).toHaveLength(0);
    expect(state.pledges[0].cycles).toBe(0);
  });

  it('prevents duplicate pledge creation', () => {
    let state = donationReducer(createState(), pledge);

    state = donationReducer(state, pledge);

    expect(state.pledges).toHaveLength(1);
  });

  it('rejects pledges for unverified campaigns', () => {
    const state = donationReducer(createState(), {
      ...pledge,
      checkout: {
        ...pledge.checkout,
        campaignId: '3'
      }
    });

    expect(state.pledges).toHaveLength(0);
  });

  it('completes sponsorship when a one-time donation fills the goal', () => {
    let state = donationReducer(createState(), pledge);

    state = donationReducer(state, donation);

    expect(state.pledges[0].status).toBe('completed');
    expect(state.receipts).toHaveLength(1);
  });

});
