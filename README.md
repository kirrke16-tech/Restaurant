
# VS Grand

[Open the live menu](https://vs-grand-qr.singingwaterlily256.chatgpt.site) · [Short link for sharing](https://da.gd/vsgrand)

Restaurant table ordering with QR codes, waiter calls, dining or takeaway, preparation times, cash and UPI checkout, WhatsApp receipts, and daily sales in Indian Standard Time.

## Local setup

Use Node.js 24 and npm. Run these commands from the directory containing package.json. Apply the initial schema only once per new database.

```sh
npm ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_init.sql
npm start
```

Open the local address printed in the terminal. Append `/?table=3` to test a table. Use a separate browser profile to simulate a customer.

## Configuration

- The server uses a Cloudflare Worker and the D1 binding `DB`. Static GitHub Pages alone cannot run this application.
- Replace the project placeholder in .openai/hosting.json for a new Sites deployment. Apply the SQL schema in drizzle to the new database.
- Set a unique, private `OWNER_SETUP_CODE` in the Worker environment before first use. Never commit the value. Create the first PIN with the username `owner`. Existing users can link their mobile number with their existing PIN. Mobile numbers are login identifiers without SMS verification.
- Configure the UPI ID in the dashboard. Staff must confirm payment manually after checking receipt. WhatsApp opens a draft that requires pressing Send.

## Source

- app/page.tsx and app/globals.css contain the customer and staff interfaces.
- app/OwnerLogin.tsx and app/api/auth.ts handle mobile and PIN sign-in and invitations.
- app/menu.ts contains the initial dishes. Images are in public.
- app/api/route.ts handles orders, waiter calls, settings and earnings.

No production database, PINs, or server secrets are included.
