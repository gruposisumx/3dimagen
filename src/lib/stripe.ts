import { loadStripe } from '@stripe/stripe-js';

const stripePublishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_test_placeholder';

if (stripePublishableKey === 'pk_test_placeholder') {
  console.warn('Using placeholder Stripe configuration. Please update your .env file with real Stripe credentials for payment functionality.');
}

export const stripePromise = loadStripe(stripePublishableKey);

// Credit packages
export const CREDIT_PACKAGES = [
  {
    id: 'starter',
    name: 'Starter Pack',
    credits: 100,
    price: 999, // $9.99 in cents
    description: 'Perfect for trying out AI generation',
    popular: false,
  },
  {
    id: 'pro',
    name: 'Pro Pack',
    credits: 500,
    price: 3999, // $39.99 in cents
    description: 'Great for regular users',
    popular: true,
  },
  {
    id: 'premium',
    name: 'Premium Pack',
    credits: 1500,
    price: 9999, // $99.99 in cents
    description: 'Best value for power users',
    popular: false,
  },
];

// Credit costs per generation type
export const CREDIT_COSTS = {
  image: {
    'STABILITY_AI': 4,
    'REPLICATE': 2,
    'HUGGINGFACE': 1,
  },
  video: {
    'REPLICATE': 20,
  },
};

export function formatPrice(priceInCents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(priceInCents / 100);
}