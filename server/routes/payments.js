const express = require('express');
const router = express.Router();
const stripe = require('../lib/stripe');
const supabase = require('../lib/supabase');

// Create payment intent
router.post('/create-payment-intent', async (req, res) => {
  try {
    const { amount, currency = 'usd', userId } = req.body;

    if (!amount || !userId) {
      return res.status(400).json({ error: 'Amount and userId are required' });
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Convert to cents
      currency,
      metadata: {
        userId
      }
    });

    res.json({
      clientSecret: paymentIntent.client_secret
    });
  } catch (error) {
    console.error('Payment intent creation error:', error);
    res.status(500).json({ error: 'Failed to create payment intent' });
  }
});

// Handle successful payment
router.post('/payment-success', async (req, res) => {
  try {
    const { paymentIntentId, userId, credits } = req.body;

    if (!paymentIntentId || !userId || !credits) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Verify payment with Stripe
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    
    if (paymentIntent.status !== 'succeeded') {
      return res.status(400).json({ error: 'Payment not successful' });
    }

    // Add credits to user account using the add_credits RPC function
    const { error } = await supabase.rpc('add_credits', {
      user_id: userId,
      credits_to_add: credits
    });

    if (error) {
      console.error('Database error:', error);
      return res.status(500).json({ error: 'Failed to update credits' });
    }

    // Record the payment in the payments table
    const { error: paymentError } = await supabase
      .from('payments')
      .insert({
        user_id: userId,
        stripe_payment_intent_id: paymentIntentId,
        amount: paymentIntent.amount,
        currency: paymentIntent.currency,
        credits_purchased: credits,
        status: 'succeeded'
      });

    if (paymentError) {
      console.error('Error recording payment:', paymentError);
      // Don't fail the request since credits were already added
    }
    res.json({ success: true });
  } catch (error) {
    console.error('Payment success handler error:', error);
    res.status(500).json({ error: 'Failed to process payment success' });
  }
});

module.exports = router;