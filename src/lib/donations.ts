import type { Campaign } from './campaigns';

export interface Checkout {
  id: string;
  campaignId: string;
  amount: number;
}

export interface Receipt {
  id: string;
  pet: string;
  amount: number;
  completedAt: string;
}

export interface Pledge {
  id: string;
  campaignId: string;
  amount: number;
  cycles: number;
  status: 'active' | 'paused' | 'completed';
}

export interface DonationState {
  campaigns: Campaign[];
  receipts: Receipt[];
  pledges: Pledge[];
  error: string;
}

export type DonationAction =
  | { type: 'load'; campaigns: Campaign[] }
  | { type: 'reset'; campaigns: Campaign[] }
  | { type: 'create'; campaign: Campaign }
  | { type: 'approve'; campaignId: string }
  | { type: 'pledge'; checkout: Checkout }
  | { type: 'pause'; pledgeId: string }
  | { type: 'simulate_month'; pledgeId: string; completedAt: string }
  | { type: 'donate'; checkout: Checkout; completedAt: string };

export const initialDonationState: DonationState = {
  campaigns: [],
  receipts: [],
  pledges: [],
  error: ''
};

export function donationReducer(
  state: DonationState,
  action: DonationAction
): DonationState {

  if (action.type === 'reset') {
    return {
      campaigns: action.campaigns,
      receipts: [],
      pledges: [],
      error: ''
    };
  }

  if (action.type === 'load') {
    return {
      ...state,
      campaigns: [
        ...action.campaigns.filter(campaign =>
          !state.campaigns.some(item => item.id === campaign.id)
        ),
        ...state.campaigns
      ]
    };
  }

  if (action.type === 'create') {
    const campaign = action.campaign;

    if (
      !campaign.name.trim() ||
      !campaign.careNeed?.trim() ||
      !Number.isFinite(campaign.goal) ||
      campaign.goal <= 0 ||
      !Number.isFinite(campaign.risk) ||
      campaign.risk < 0 ||
      campaign.risk > 1 ||
      state.campaigns.some(item => item.id === campaign.id)
    ) {
      return { ...state, error: 'Invalid campaign' };
    }

    return {
      ...state,
      campaigns: [
        ...state.campaigns,
        { ...campaign, verified: false, raised: 0 }
      ],
      error: ''
    };
  }

  if (action.type === 'approve') {
    return {
      ...state,
      campaigns: state.campaigns.map(campaign =>
        campaign.id === action.campaignId
          ? { ...campaign, verified: true }
          : campaign
      ),
      error: ''
    };
  }

  if (action.type === 'pledge') {
    const { checkout } = action;

    const campaign = state.campaigns.find(
      item => item.id === checkout.campaignId
    );

    if (
      !campaign ||
      !campaign.verified ||
      !Number.isFinite(checkout.amount) ||
      checkout.amount <= 0 ||
      checkout.amount > campaign.goal - campaign.raised ||
      state.pledges.some(p => p.id === checkout.id)
    ) {
      return { ...state, error: 'Invalid or duplicate sponsorship' };
    }

    return {
      ...state,
      pledges: [
        ...state.pledges,
        {
          id: checkout.id,
          campaignId: checkout.campaignId,
          amount: checkout.amount,
          cycles: 0,
          status: 'active'
        }
      ],
      error: ''
    };
  }

  if (action.type === 'pause') {
    return {
      ...state,
      pledges: state.pledges.map(pledge =>
        pledge.id === action.pledgeId && pledge.status === 'active'
          ? { ...pledge, status: 'paused' }
          : pledge
      )
    };
  }

  if (action.type === 'simulate_month') {
    const pledge = state.pledges.find(
      item => item.id === action.pledgeId
    );

    if (!pledge || pledge.status !== 'active') return state;

    const campaign = state.campaigns.find(
      item => item.id === pledge.campaignId
    );

    if (!campaign || !campaign.verified) {
      return { ...state, error: 'Campaign unavailable' };
    }

    const amount = Math.min(
      pledge.amount,
      campaign.goal - campaign.raised
    );

    if (amount <= 0) {
      return {
        ...state,
        pledges: state.pledges.map(p =>
          p.id === pledge.id ? { ...p, status: 'completed' } : p
        )
      };
    }

    const next = donationReducer(state, {
      type: 'donate',
      checkout: {
        id: pledge.id + ':' + (pledge.cycles + 1),
        campaignId: pledge.campaignId,
        amount
      },
      completedAt: action.completedAt
    });

    if (next.receipts.length === state.receipts.length) {
      return next;
    }

    return {
      ...next,
      pledges: next.pledges.map(p =>
        p.id === pledge.id
          ? { ...p, cycles: p.cycles + 1 }
          : p
      )
    };
  }

  const { checkout } = action;

  if (state.receipts.some(receipt => receipt.id === checkout.id)) {
    return state;
  }

  const campaign = state.campaigns.find(
    item => item.id === checkout.campaignId
  );

  if (!campaign || !campaign.verified) {
    return { ...state, error: 'Campaign unavailable' };
  }

  const remaining = campaign.goal - campaign.raised;

  if (
    !Number.isFinite(checkout.amount) ||
    checkout.amount <= 0 ||
    checkout.amount > remaining
  ) {
    return { ...state, error: 'Invalid donation amount' };
  }

  const updatedRaised = campaign.raised + checkout.amount;

  return {
    campaigns: state.campaigns.map(item =>
      item.id === campaign.id
        ? { ...item, raised: updatedRaised }
        : item
    ),

    pledges: state.pledges.map(pledge =>
      pledge.campaignId === campaign.id &&
      pledge.status === 'active' &&
      updatedRaised >= campaign.goal
        ? { ...pledge, status: 'completed' }
        : pledge
    ),

    receipts: [
      ...state.receipts,
      {
        id: checkout.id,
        pet: campaign.name,
        amount: checkout.amount,
        completedAt: action.completedAt
      }
    ],

    error: ''
  };
}
