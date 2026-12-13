# NOVA DEVELOPMENT

FiveM scripts store. Sajt je običan HTML/CSS/JS (bez build koraka), pa radi na GitHub Pages.

## Postavljanje na GitHub Pages
1. Napravi novi repozitorijum na GitHubu i otpremi sadržaj ovog foldera (`index.html`, `assets/`, `server/`, ...).
2. Idi na **Settings > Pages**.
3. Pod **Build and deployment** izaberi **Deploy from a branch**, granu `main` i folder `/ (root)`.
4. Sačuvaj. Sajt će biti na `https://TVOJ-USERNAME.github.io/TVOJ-REPO/`.

## Šta treba da izmeniš u `index.html`
- `var P=[...]` su demo proizvodi. Zameni ih svojim.
- `var PARTNERS=[]` su partneri u podnožju, npr. `{name:"Ime",url:"https://..."}`.
- Discord link je `https://discord.gg/uEme5pYr2` (pretraži ga u fajlu ako ga menjaš).
- `var API=""` upiši adresu servera kad ga pokreneš (vidi niže).

## Cfx.re login i checkout (Tebex)
GitHub Pages hostuje samo statične fajlove, pa `server/nova-server.js` mora da radi na drugom mestu (Render, Railway, VPS...). Potreban je HTTPS i Node 20.6+.

1. U `server/` kopiraj `.env.example` u `.env` i popuni Tebex public token i private key. `SITE_URL` je adresa tvog sajta.
2. U `nova-server.js` upiši Tebex ID paketa u `PACKAGES` (ključ je id proizvoda sa sajta).
3. `npm install` pa `npm start`.
4. U `index.html` postavi `var API="https://adresa-tvog-servera"`.

Privatni Tebex ključ nikad ne stavljaj u `index.html` ni u repozitorijum.

## Napomena
NOVA DEVELOPMENT je nezavisan brend i nije povezan sa Rockstar Games, Cfx.re ili FiveM.
