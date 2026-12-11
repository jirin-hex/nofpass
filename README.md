# NOFPASS — Night of Feast '26

NOFPASS is the registration and raffle administration platform for Night of Feast '26, Foursquare Gospel Church, Warri Central Missionary District.

## Stack

- Node.js and Express 5
- MongoDB and Mongoose
- HTML, CSS and vanilla JavaScript
- Manrope for interface text; Cormorant Garamond for editorial/event headings

## Setup

1. Install Node.js 20 or later and MongoDB.
2. Copy `.env.example` to `.env`.
3. Set `MONGO_URI`, `JWT_SECRET`, `ADMIN_USERNAME` and `ADMIN_PASSWORD` in `.env`.
   - Use a long, unique random value for `JWT_SECRET`.
   - Use an administrator password of at least 12 characters.
   - Never commit `.env` or share it in a ZIP.
4. Install dependencies:

   ```bash
   npm install
   ```

5. Start the development server:

   ```bash
   npm run dev
   ```

6. Open `http://localhost:3000/register` for public registration or `http://localhost:3000/admin/login` for the administrator portal.

The administrator account is created on application startup if it does not already exist. Changing `ADMIN_PASSWORD` after the account has been created does not automatically change the existing administrator's password.

## Main pages

- `/register` — public attendee registration
- `/registration/confirmation?token=...` — private registration confirmation page
- `/admin/login` — administrator sign-in
- `/admin` — dashboard overview and registration QR
- `/admin/attendees` — attendee search, details and assisted registration
- `/admin/raffle` — one-winner-at-a-time raffle draw
- `/admin/winners` — winners history

## API endpoints

### Public

- `POST /api/attendees/register`
- `GET /api/attendees/confirmation/:token`
- `GET /health`

### Administrator authentication

- `POST /api/admin/login`
- `POST /api/admin/logout`
- `GET /api/admin/me`

### Administrator-protected

- `POST /api/attendees/admin-register`
- `GET /api/dashboard/stats`
- `GET /api/dashboard/attendees?page=1&limit=20&search=`
- `GET /api/dashboard/attendees/:id`
- `POST /api/raffle/draw`
- `GET /api/raffle/winners`

## Registration confirmation security

Each registration receives a cryptographically random 256-bit confirmation token. Only its SHA-256 hash is stored in MongoDB. The raw token is returned once to the browser and is used by the confirmation page to retrieve only the attendee's name, registration code and registration date. The token expires after 30 days. Phone number and email are not returned by the public confirmation endpoint.

## Raffle database requirement

The raffle controller uses a MongoDB transaction so that marking an attendee as a winner and recording the winner happen together. Transactions require a replica set or MongoDB Atlas. A standalone local MongoDB server will return an error similar to:

`Transaction numbers are only allowed on a replica set member or mongos`

Do not remove the transaction to work around this. Use MongoDB Atlas or configure local MongoDB as a single-node replica set for raffle testing. The normal registration and dashboard functions can be tested against a standalone local MongoDB instance.

## Registration QR code

The dashboard generates a QR code from the current site origin plus `/register`. Deploy the application first, open the deployed admin dashboard, and print the QR code from there. A QR code generated while using `localhost` will point to that local computer and must not be used on event posters.

The QR code generator is loaded from the cdnjs-hosted QRCode.js library, so the dashboard needs an internet connection when creating/printing the code.

## Deployment checklist

- Set `NODE_ENV=production`.
- Set a production MongoDB connection string for a replica-set deployment (MongoDB Atlas is suitable).
- Set a strong, unique `JWT_SECRET`.
- Set a strong administrator username and password before the first deployment/startup.
- Ensure the host provides HTTPS; secure admin cookies are enabled in production.
- Confirm `/health` reports a connected database.
- Test public registration, confirmation refresh, administrator login/logout, assisted registration, attendee search and details.
- Test the raffle on the replica-set database before the live event.
- Print the QR code only from the deployed site.

## Notes

- Public and administrator-assisted registrations use the same attendee model and unique-code generator. Both are raffle-eligible.
- Registration codes are random four-digit strings from `1000` to `9999`.
- There is no attendee login or check-in feature.
- SMS campaigns and bulk messaging are not included.

## Branding asset

The supplied ZIP did not contain an official Foursquare Gospel Church logo. The interface currently uses the NOFPASS monogram/wordmark and the church/district name as text. Replace or supplement the monogram with the approved church logo when that image file is available; no unofficial church logo has been fabricated.

## Separate raffle TV presentation

The raffle page supports a second, full-screen display for a TV or projector connected to the administrator's laptop.

1. Sign in to the administrator portal and open **Raffle draw**.
2. Click **Open TV presentation**. If the browser blocks the new window, allow pop-ups for the NOFPASS site and click again.
3. Move the presentation window to the TV/projector screen. Use an extended desktop display rather than mirroring if you want to keep the controls on the laptop.
4. Click **Enter full screen** on the TV page (or press F11).
5. Return to the laptop's raffle page and click **Draw a winner**. The server selects and records the winner immediately; the TV then runs a 20-second reveal countdown and displays the exact winner returned by the server.
6. Use **Draw next winner** on the laptop for subsequent draws. The TV remains on the revealed winner until the next draw begins.

The two pages synchronize through the browser's `BroadcastChannel` API, with a same-origin local-storage event fallback. Open both pages in the same browser and browser profile. The TV page verifies the administrator session and contains no draw controls. It displays only the winner's name and registration code. If the TV page is refreshed, it can restore the most recent presentation message from that browser's local storage.
