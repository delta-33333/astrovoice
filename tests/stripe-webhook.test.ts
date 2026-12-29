import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import Stripe from 'stripe';
import { constructStripeWebhookEvent } from '../lib/stripe-webhook.ts';

const SECRET = 'whsec_test_callastral_webhook';

function samplePayload(type = 'checkout.session.completed') {
  return JSON.stringify({
    id: 'evt_test_webhook',
    object: 'event',
    api_version: '2026-07-29.dahlia',
    created: Math.floor(Date.now() / 1000),
    type,
    livemode: false,
    pending_webhooks: 1,
    request: { id: null, idempotency_key: null },
    data: {
      object: {
        id: 'cs_test_webhook',
        object: 'checkout.session',
        payment_status: 'paid',
        metadata: { purpose: 'prepaid', userId: 'user_test' },
      },
    },
  });
}

test('constructStripeWebhookEvent accepte une signature HMAC valide', async () => {
  const payload = samplePayload();
  const signature = await Stripe.webhooks.generateTestHeaderStringAsync({
    payload,
    secret: SECRET,
    cryptoProvider: Stripe.createSubtleCryptoProvider(),
  });
  const event = await constructStripeWebhookEvent(payload, signature, SECRET);
  assert.equal(event.id, 'evt_test_webhook');
  assert.equal(event.type, 'checkout.session.completed');
});

test('constructStripeWebhookEvent rejette une signature invalide', async () => {
  const payload = samplePayload();
  await assert.rejects(
    () => constructStripeWebhookEvent(payload, 't=1,v1=deadbeef', SECRET),
    /No signatures found matching the expected signature/,
  );
});

test('constructStripeWebhookEvent rejette un corps altéré après signature', async () => {
  const payload = samplePayload();
  const signature = await Stripe.webhooks.generateTestHeaderStringAsync({
    payload,
    secret: SECRET,
    cryptoProvider: Stripe.createSubtleCryptoProvider(),
  });
  const tampered = payload.replace('prepaid', 'subscription');
  await assert.rejects(
    () => constructStripeWebhookEvent(tampered, signature, SECRET),
    /No signatures found matching the expected signature/,
  );
});

test('runtime Workers : constructEvent sync échoue, constructEventAsync réussit', async () => {
  const workerEntry = path.resolve('node_modules/stripe/esm/stripe.esm.worker.js');
  const { default: WorkerStripe } = await import(pathToFileURL(workerEntry).href);
  const payload = samplePayload('invoice.paid');
  const cryptoProvider = WorkerStripe.createSubtleCryptoProvider();
  const signature = await WorkerStripe.webhooks.generateTestHeaderStringAsync({
    payload,
    secret: SECRET,
    cryptoProvider,
  });
  const client = new WorkerStripe('sk_test_unused', {
    httpClient: WorkerStripe.createFetchHttpClient(),
  });

  assert.throws(
    () => client.webhooks.constructEvent(payload, signature, SECRET),
    /SubtleCryptoProvider cannot be used in a synchronous context/,
  );

  const event = await client.webhooks.constructEventAsync(
    payload,
    signature,
    SECRET,
    undefined,
    cryptoProvider,
  );
  assert.equal(event.type, 'invoice.paid');
});

test('la route webhook utilise constructStripeWebhookEvent (async Web Crypto)', () => {
  const route = fs.readFileSync('app/api/stripe/webhook/route.ts', 'utf8');
  assert.match(route, /constructStripeWebhookEvent/);
  assert.match(route, /await constructStripeWebhookEvent/);
  assert.doesNotMatch(route, /\.constructEvent\(/);
  const helper = fs.readFileSync('lib/stripe-webhook.ts', 'utf8');
  assert.match(helper, /constructEventAsync/);
  assert.match(helper, /createSubtleCryptoProvider/);
});
