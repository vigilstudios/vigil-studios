import { createAdminClient } from '@/lib/supabase/admin';
import { productTestConfig, productTestStripe, receiveProductTestPayment } from '@/lib/vigil/products/test-checkout';

export async function POST(request: Request) {
  const config = productTestConfig();
  if (!config) return new Response(null, { status: 404 });
  const signature = request.headers.get('stripe-signature');
  if (!signature) return Response.json({ error: 'missing_signature' }, { status: 400 });

  const stripe = productTestStripe(config);
  let event;
  try {
    event = stripe.webhooks.constructEvent(await request.text(), signature, config.webhookSecret);
  } catch {
    return Response.json({ error: 'invalid_signature' }, { status: 400 });
  }
  try {
    const recorded = await receiveProductTestPayment(createAdminClient(), stripe, event);
    return Response.json({ received: true, recorded });
  } catch {
    return Response.json({ error: 'order_reconciliation_failed' }, { status: 500 });
  }
}
