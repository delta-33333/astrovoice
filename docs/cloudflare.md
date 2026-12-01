# Callastral sur Cloudflare Workers

Depuis le 1er décembre 2026, callastral.com tourne sur Cloudflare Workers (plan gratuit) via
[vinext](https://github.com/cloudflare/vinext) (Next.js sur Vite). Le build Next.js classique
(`npm run build`, Vercel) fonctionne toujours.

## Build et déploiement

- Build : `npm run build:vinext` → `.cloudflare/output/v1/workers/default/` (bundle + assets).
- Déploiement : `npm run deploy:vinext` (CLI `cf`, nécessite `CLOUDFLARE_API_TOKEN` avec
  « Workers Scripts: Edit », « Workers KV: Edit », et `CLOUDFLARE_ACCOUNT_ID`).
- Deploy-on-push : Cloudflare dashboard → Workers → `callastral` → Settings → Builds →
  Connect to Git (`delta-33333/astrovoice`, branche `main`), build command `npm run build:vinext`,
  deploy command `npx vinext-cloudflare deploy`.
- Config du Worker : `cloudflare.config.ts` (nom, crons, bindings) ; entrée : `worker/entry.ts`.

## Différences avec Vercel

- `sweph` (addon natif) → `lib/cf/sweph-shim.ts` (astronomy-engine, écart < 0,3′ vs Moshier).
- `geo-tz` (71 Mo) → `lib/cf/geo-tz-shim.ts` (`@photostructure/tz-lookup`).
- Crons `vercel.json` → triggers Cloudflare (mêmes horaires UTC), appelés par `worker/entry.ts`
  avec `Authorization: Bearer $CRON_SECRET`.
- `/media/social/*` (≈860 Mo, exclu des assets via `public/.assetsignore`) → proxy vers le Worker
  `callastral-media`.
- `VERCEL_ENV=production` est défini sur le Worker pour garder le même comportement.
- Vercel Analytics / Speed Insights ne collectent rien hors Vercel.

## Variables

Publiques (inlinées au build) : `config/public-env.json` (NEXT_PUBLIC_APP_URL, NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY, NEXT_PUBLIC_SUPABASE_ANON_KEY, NEXT_PUBLIC_SUPABASE_URL).

Secrets du Worker (`cf secrets put` / dashboard → Settings → Variables and Secrets) :

- `ADMIN_PASSWORD_HASH`
- `AUTH_SECRET`
- `CRON_SECRET`
- `INDEXNOW_KEY`
- `RESEND_API_KEY`
- `SAME_AS_URLS`
- `STRIPE_COUPON_DECOUVERTE_WEEK1_CHF`
- `STRIPE_COUPON_DECOUVERTE_WEEK1_EUR`
- `STRIPE_COUPON_DECOUVERTE_WEEK1_GBP`
- `STRIPE_COUPON_DECOUVERTE_WEEK1_USD`
- `STRIPE_COUPON_WEEK1_50`
- `STRIPE_PORTAL_CONFIGURATION_ID`
- `STRIPE_PRICE_WEEKLY_DECOUVERTE_CHF`
- `STRIPE_PRICE_WEEKLY_DECOUVERTE_EUR`
- `STRIPE_PRICE_WEEKLY_DECOUVERTE_GBP`
- `STRIPE_PRICE_WEEKLY_DECOUVERTE_USD`
- `STRIPE_PRICE_WEEKLY_ESSENTIEL_CHF`
- `STRIPE_PRICE_WEEKLY_ESSENTIEL_EUR`
- `STRIPE_PRICE_WEEKLY_ESSENTIEL_GBP`
- `STRIPE_PRICE_WEEKLY_ESSENTIEL_USD`
- `STRIPE_PRICE_WEEKLY_PREMIUM_CHF`
- `STRIPE_PRICE_WEEKLY_PREMIUM_EUR`
- `STRIPE_PRICE_WEEKLY_PREMIUM_GBP`
- `STRIPE_PRICE_WEEKLY_PREMIUM_USD`
- `STRIPE_PUBLISHABLE_KEY`
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_URL`
- `XAI_API_KEY`

Non repris : `VERCEL_ANALYTICS_TOKEN` (inutile hors Vercel), `ASTROLOGY_API_KEY` (plus utilisé).

## Transfert vers un autre compte Cloudflare

1. Nouveau compte : créer le Worker en déployant (`npm run deploy:vinext`) avec un token du nouveau compte.
2. Recréer les secrets ci-dessus (valeurs : ancien compte / Vercel / Stripe / Supabase / Resend / xAI).
3. Déplacer la zone callastral.com (Cloudflare → « Move domain » ou re-ajout + nouveaux nameservers
   chez Hostinger), puis rattacher le domaine personnalisé `callastral.com` au Worker.
4. Mettre à jour `MEDIA_ORIGIN` dans `worker/entry.ts` si `callastral-media` change d'URL.
