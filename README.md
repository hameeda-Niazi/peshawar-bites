# Peshawar Food House

A responsive restaurant storefront and REST API. The frontend is React, Vite, Tailwind CSS and React Router; the API is Express and MongoDB/Mongoose.

## Restaurant setup before launch

- Replace `WHATSAPP_NUMBER`, `CONTACT_PHONE`, `CONTACT_ADDRESS`, and `CONTACT_EMAIL` in `frontend/src/data/restaurant.js` with verified restaurant contact details. `WHATSAPP_NUMBER` must be digits only and include the country code.
- The centralized 58-item menu, category list, pizza sizes, images and demo PKR prices are in `frontend/src/data/products.js`. Prices are estimates, not verified restaurant prices.
- Homepage reviews are sample/demo content in `frontend/src/data/restaurant.js`; replace them with reviews you have permission to publish.
- The storefront uses a warm yellow, orange, red, cream and dark-brown palette. Food imagery is illustrative Unsplash content with a local fallback image.
- WhatsApp orders include the customer's name, selected sizes, quantities and estimated total. Replace the demo WhatsApp number before launch.
- Food photos are illustrative remote Unsplash images with a local fallback image.

## Run locally

### API

1. In `backend`, copy `.env.example` to `.env` and set `MONGODB_URI`, a random `JWT_SECRET` of at least 32 characters, `CLIENT_URL`, and the admin account values. Keep `.env` private.
2. Install dependencies and start the API:

   ```powershell
   Set-Location backend
   npm install
   npm run dev
   ```

`npm run seed` is optional and writes products, categories, an admin account, and the `FIRSTBITE` coupon to the MongoDB database in `MONGODB_URI`. Inspect that database and set a strong admin password before running it; do not run it against an existing or production database unless you intend to change that data.

To create or repair only the configured admin account without touching customers, orders, products, categories, or coupons, set `ADMIN_EMAIL` and an `ADMIN_PASSWORD` of at least 12 characters in `backend/.env`, then run `npm run seed:admin` from `backend`. If the configured email differs and exactly one admin exists, it updates that admin in place so the user ID and order references remain intact. If multiple unmatched admins exist, it stops rather than guessing.

### Frontend

Start the API first in a separate terminal using the API instructions above. Local frontend requests use Vite's `/api` proxy to reach `http://localhost:5000`; no local `VITE_API_URL` is needed. Then run:

```powershell
Set-Location frontend
npm install
npm run dev
```

The menu can show clearly-labelled sample dishes while the API is offline. Cart items persist in the browser and can be sent to WhatsApp with a prefilled order. Orders, account actions, contact messages and newsletter subscriptions require the API and MongoDB to be available. Cash on delivery is always available. Hosted Safepay card checkout is shown only when the backend has all required merchant, webhook, and environment settings. Card data is entered on Safepay and is never sent to or stored by this API. Card payments must be verified by the backend before an order can enter the kitchen workflow.

## Production deployment

The frontend is configured for Vercel through `frontend/vercel.json`; no production backend URL is committed in this project. Deploy the Express API separately to a Node.js host and configure:

- API service root: `backend`
- Install/build command: `npm install`
- Start command: `npm start`
- Backend environment: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET` (at least 32 characters), and `CLIENT_URL` set to the exact deployed frontend origin. Comma-separate allowed origins only if needed.
- Vercel frontend environment: `VITE_API_URL=https://<your-api-host>/api`. Vite reads this at build time, so redeploy after changing it. The production frontend intentionally does not fall back to `localhost`; the local `.env` value is blank so it cannot direct deployed users to their own computer.
- Confirm `https://<your-api-host>/api/health` returns `{"status":"ok","database":"connected"}` and test the deployed frontend after setting the API URL.

### Safepay hosted card checkout

Create and verify a Safepay merchant account before enabling cards. Obtain these values from Safepay:

- `SAFEPAY_SECRET_KEY`: merchant secret API key.
- `SAFEPAY_MERCHANT_API_KEY`: merchant API key used to create the payment tracker.
- `SAFEPAY_WEBHOOK_SECRET`: shared signing secret under the Safepay Dashboard Developer / Endpoints settings.
- `SAFEPAY_ENVIRONMENT`: `sandbox` for test credentials or `production` for approved live credentials.

Set those variables on the backend, set `CLIENT_URL` to the frontend origin, and register `https://<your-api-host>/api/orders/payment/webhook` as the Safepay webhook endpoint for payment events. Test with sandbox credentials first. Visa/Mastercard availability depends on Safepay merchant onboarding and the payment methods enabled for the account; do not enable production payments until Safepay has approved the account and a real sandbox flow has been verified. Never collect card numbers or CVV in this application.

## Included API areas

- `/api/auth` — registration, sign-in/out, profile and password changes
- `/api/products`, `/api/categories` — searchable menu and administrator CRUD
- `/api/orders` — guest checkout, customer order history/details, tracking, payment options and verified payment returns
- `/api/admin` — dashboard aggregates, order status and customer management
- `/api/contact`, `/api/reviews`, `/api/coupons`, `/api/newsletter` — inquiries, verified-purchase reviews, coupon validation and opt-in subscriptions

Administrator routes require a JWT for a user with the `admin` role. Passwords are hashed with bcrypt; credentials and secrets are read from environment variables.
