// NOVA store backend: Cfx.re (FiveM) login and checkout through the Tebex Headless API.
// Needs Node 18+.  Install:  npm i express cors cookie-parser
// Run:  TEBEX_PUBLIC_TOKEN=... TEBEX_PRIVATE_KEY=... SITE_URL=https://your-site node nova-server.js
// The private key stays on this server. Never put it in the website code.
// Serve this over HTTPS: the session cookie is Secure and SameSite=None.
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const crypto = require('crypto');

const { TEBEX_PUBLIC_TOKEN: TOKEN, TEBEX_PRIVATE_KEY: KEY, SITE_URL, PORT = 3001 } = process.env;
if (!TOKEN || !KEY || !SITE_URL) throw new Error('Set TEBEX_PUBLIC_TOKEN, TEBEX_PRIVATE_KEY and SITE_URL');

// Site product id (from the website) -> Tebex package id. Fill in your real package ids.
const PACKAGES = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0 };

const BASE = `https://headless.tebex.io/api/accounts/${TOKEN}`;
const AUTH = 'Basic ' + Buffer.from(`${TOKEN}:${KEY}`).toString('base64');
const sessions = new Map(); // session id -> Tebex basket ident (use Redis or a database in production)

async function tebex(path, opts = {}) {
  const r = await fetch(BASE + path, {
    ...opts,
    headers: { Authorization: AUTH, 'Content-Type': 'application/json', Accept: 'application/json' },
  });
  if (!r.ok) throw new Error(`Tebex ${r.status} on ${path}`);
  return r.json();
}

const app = express();
app.set('trust proxy', 1);
app.use(cors({ origin: SITE_URL.replace(/\/$/, ''), credentials: true }));
app.use(express.json());
app.use(cookieParser());

// 1. Create a basket and return the Tebex sign-in link (FiveM / Cfx.re).
app.post('/api/login', async (req, res) => {
  try {
    const basket = (await tebex('/baskets', {
      method: 'POST',
      body: JSON.stringify({
        complete_url: SITE_URL + '#home',
        cancel_url: SITE_URL + '#store',
        complete_auto_redirect: true,
        ip_address: req.ip, // required by Tebex when the basket is created on a backend
      }),
    })).data;
    const sid = crypto.randomUUID();
    sessions.set(sid, basket.ident);
    res.cookie('sid', sid, { httpOnly: true, secure: true, sameSite: 'none', maxAge: 864e5 });
    const links = await tebex(`/baskets/${basket.ident}/auth?returnUrl=${encodeURIComponent(SITE_URL + '#home')}`);
    const fivem = links.find((l) => l.name === 'FiveM') || links[0];
    res.json({ url: fivem.url });
  } catch (e) {
    console.error(e);
    res.status(502).json({ error: 'tebex' });
  }
});

// 2. Who is logged in? The basket has a username once the player has signed in with Cfx.re.
app.get('/api/me', async (req, res) => {
  const ident = sessions.get(req.cookies.sid);
  if (!ident) return res.json({});
  try {
    const basket = (await tebex('/baskets/' + ident)).data;
    res.json({ username: basket.username || null });
  } catch {
    res.json({});
  }
});

// 3. Add the cart to the authorized basket and return the Tebex checkout link.
app.post('/api/checkout', async (req, res) => {
  const ident = sessions.get(req.cookies.sid);
  if (!ident) return res.status(401).json({ login: true });
  try {
    let basket = (await tebex('/baskets/' + ident)).data;
    if (!basket.username) return res.status(401).json({ login: true });
    const ids = [...new Set((req.body.ids || []).map(Number))].filter((i) => PACKAGES[i]);
    if (!ids.length) return res.status(400).json({ error: 'empty' });
    for (const i of ids) {
      await tebex(`/baskets/${ident}/packages`, {
        method: 'POST',
        body: JSON.stringify({ package_id: PACKAGES[i], quantity: 1 }),
      });
    }
    basket = (await tebex('/baskets/' + ident)).data;
    res.json({ url: basket.links.checkout });
  } catch (e) {
    console.error(e);
    res.status(502).json({ error: 'tebex' });
  }
});

app.listen(PORT, () => console.log('NOVA server on :' + PORT));
