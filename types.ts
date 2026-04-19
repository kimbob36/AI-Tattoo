export type SubscriptionStatus = 'active' | 'inactive' | 'canceled' | 'past_due' | 'trialing';

export interface Profile {
  id: string;
  email: string;
  display_name: string | null;
  subscription_status: SubscriptionStatus;
  paypal_subscription_id: string | null;
  created_at: string;
}

export interface TattooProject {
  id: string;
  user_id: string;
  title: string;
  prompt: string;
  design_url: string | null;
  body_reference_url: string | null;
  fabric_json: string | null;
  mode: 'design' | 'stencil';
  created_at: string;
  updated_at: string;
}
