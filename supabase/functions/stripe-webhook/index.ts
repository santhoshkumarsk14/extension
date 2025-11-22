import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import Stripe from 'https://esm.sh/stripe@12.0.0?target=deno'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '', {
      apiVersion: '2023-10-16',
    })

    const signature = req.headers.get('stripe-signature')
    const body = await req.text()

    let event: Stripe.Event

    try {
      event = stripe.webhooks.constructEvent(
        body,
        signature ?? '',
        Deno.env.get('STRIPE_WEBHOOK_SECRET') ?? ''
      )
    } catch (err) {
      console.error('Webhook signature verification failed:', err)
      return new Response('Webhook signature verification failed', { status: 400 })
    }

    // Initialize Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    console.log('Processing webhook event:', event.type)

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session

        if (session.customer && session.subscription) {
          // Find user by customer ID
          const { data: profile, error: profileError } = await supabaseClient
            .from('profiles')
            .select('id')
            .eq('stripe_customer_id', session.customer)
            .single()

          if (profileError) {
            console.error('Profile lookup error:', profileError)
            break
          }

          // Update user to Pro plan
          const { error: updateError } = await supabaseClient
            .from('profiles')
            .update({
              plan: 'pro',
              stripe_subscription_id: session.subscription
            })
            .eq('id', profile.id)

          if (updateError) {
            console.error('Profile update error:', updateError)
          } else {
            console.log('User upgraded to Pro:', profile.id)
          }
        }
        break
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription

        // Find user by subscription ID
        const { data: profile, error: profileError } = await supabaseClient
          .from('profiles')
          .select('id')
          .eq('stripe_subscription_id', subscription.id)
          .single()

        if (profileError) {
          console.error('Profile lookup error:', profileError)
          break
        }

        // Update subscription status
        const plan = subscription.status === 'active' ? 'pro' : 'free'
        const { error: updateError } = await supabaseClient
          .from('profiles')
          .update({ plan })
          .eq('id', profile.id)

        if (updateError) {
          console.error('Profile update error:', updateError)
        }
        break
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription

        // Find user by subscription ID
        const { data: profile, error: profileError } = await supabaseClient
          .from('profiles')
          .select('id')
          .eq('stripe_subscription_id', subscription.id)
          .single()

        if (profileError) {
          console.error('Profile lookup error:', profileError)
          break
        }

        // Downgrade to free plan
        const { error: updateError } = await supabaseClient
          .from('profiles')
          .update({
            plan: 'free',
            stripe_subscription_id: null
          })
          .eq('id', profile.id)

        if (updateError) {
          console.error('Profile update error:', updateError)
        } else {
          console.log('User downgraded to Free:', profile.id)
        }
        break
      }

      case 'invoice.payment_succeeded': {
        const invoice = event.data.object as Stripe.Invoice
        console.log('Payment succeeded for invoice:', invoice.id)
        // Could send notification to user here
        break
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice
        console.log('Payment failed for invoice:', invoice.id)
        // Could send warning to user here
        break
      }

      default:
        console.log('Unhandled event type:', event.type)
    }

    return new Response(
      JSON.stringify({ received: true }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    )

  } catch (error) {
    console.error('Webhook error:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      },
    )
  }
})