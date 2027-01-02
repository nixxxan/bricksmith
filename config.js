// Bricksmith website configuration.
// To enable hosted Stripe Checkout:
//   1) Set STRIPE_SECRET_KEY & STRIPE_WEBHOOK_SECRET in Cloudflare secrets, and replace the price_... IDs in cloud/accounts/wrangler.toml.
//   2) Flip STRIPE_CHECKOUT to true below and run `npm run site`.
// Or paste static Payment Links into BUY below instead.
window.BRICKSMITH = {
  API: 'https://bricksmith-accounts.riftbound-town-server.workers.dev',
  CLOUD: 'https://bricksmith-cloud.riftbound-town-server.workers.dev',
  STRIPE_CHECKOUT: true,
  BUY: {
    starter: '', // $4.99 / month
    creator: '', // $9.99 / month
    pro: '',     // $14.99 / month
    studio: '',  // $29.99 / month
  },
};
