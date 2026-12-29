import Stripe from 'stripe';

/**
 * Vérifie une signature Stripe dans un runtime Web Crypto (Cloudflare Workers /
 * vinext) où `constructEvent` synchrone échoue avec SubtleCryptoProvider.
 * Compatible aussi avec Node (tests, `npm run build` Vercel).
 */
const subtleCrypto = Stripe.createSubtleCryptoProvider();

export async function constructStripeWebhookEvent(
  body: string,
  signature: string,
  webhookSecret: string,
): Promise<Stripe.Event> {
  return Stripe.webhooks.constructEventAsync(
    body,
    signature,
    webhookSecret,
    undefined,
    subtleCrypto,
  );
}
