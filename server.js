const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const stripe  = require('stripe')(process.env.STRIPE_SECRET_KEY);

const app = express();
app.use(express.json());

const RETURN_URL = process.env.RETURN_URL || 'https://subscriptions.wodbodmethod.com';

// ── ROUTES ──────────────────────────────────────────

// Serve the portal UI
app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'portal.html'));
});

// Redirect customer to Stripe hosted billing portal
app.get('/billing-portal', async (req, res) => {
  try {
    const { customerId } = req.query;
    if (!customerId) throw new Error('customerId required');

    const session = await stripe.billingPortal.sessions.create({
      customer:   customerId,
      return_url: RETURN_URL,
    });

    res.redirect(session.url);
  } catch (err) {
    console.error('billing-portal error:', err.message);
    res.status(400).send(`
      <!DOCTYPE html>
      <html><head>
        <meta charset="UTF-8"/>
        <title>Error — WOD BOD</title>
        <style>
          body { font-family: sans-serif; background: #080808; color: #888;
                 display: flex; align-items: center; justify-content: center;
                 min-height: 100vh; margin: 0; }
          .box { text-align: center; max-width: 420px; padding: 40px 24px; }
          h2 { color: #fff; margin-bottom: 12px; }
          a { color: #fb5000; }
        </style>
      </head><body>
        <div class="box">
          <h2>Couldn't open portal</h2>
          <p>${err.message}</p>
          <p style="margin-top:20px;">
            Need help? <a href="mailto:support@wodbodmethod.com">support@wodbodmethod.com</a>
          </p>
        </div>
      </body></html>
    `);
  }
});

// Look up a Stripe customer by email
app.get('/lookup-customer', async (req, res) => {
  try {
    const { email } = req.query;
    if (!email) return res.json({ found: false });

    const list = await stripe.customers.list({ email: email.trim(), limit: 1 });
    if (!list.data.length) return res.json({ found: false });

    res.json({ found: true, customerId: list.data[0].id });
  } catch (err) {
    console.error('lookup-customer error:', err.message);
    res.status(400).json({ error: err.message });
  }
});

// ── START ────────────────────────────────────────────
const PORT = process.env.PORT || 3458;
app.listen(PORT, () => {
  console.log(`✅  Subscription portal → http://localhost:${PORT}`);
});
