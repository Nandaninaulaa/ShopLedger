# ShopLedger Agent Guide

## Stack
- Node.js application using CommonJS modules and Express 4 (`^4.17.1`).
- `body-parser` (`^1.19.0`) parses JSON request bodies.
- Browser UI is static HTML, CSS and vanilla JavaScript under `public/`.
- Persistence is a JSON file at `data/db.json`, accessed through `lib/store.js`.
- Shop, GST/HSN slab, coupon, port and inventory defaults are in `config.js`.

## Module map
- `routes/customers.js` — customer listing and Khata settlement endpoints.
- `routes/orders.js` — order listing, lookup, creation and cancellation endpoints.
- `routes/products.js` — product listing and active coupon endpoints.
- `routes/reports.js` — dashboard, GST reconciliation, pricing preview and admin export endpoints.
- `lib/coupons.js` — coupon normalization, lookup, validation, discount calculation and active-coupon listing.
- `lib/dates.js` — today's date, date-key normalization and fiscal-year calculation.
- `lib/inventory.js` — product lookup, sellable stock, stock checks, deductions, release and summaries.
- `lib/invoice.js` — invoice figure calculation and printable HTML rendering.
- `lib/ledger.js` — customer lookup/listing, Khata charges, debit reversal and settlements.
- `lib/orders.js` — order creation, lookup, cancellation and filtered listing.
- `lib/pricing.js` — rounding, subtotal, coupon discount delegation and checkout totals.
- `lib/reports.js` — dashboard summary and invoice-versus-ledger GST reconciliation.
- `lib/store.js` — read/write the JSON store and append audit entries.
- `lib/tax.js` — GST rate resolution from item rate/HSN with configured fallback, and CGST/SGST split.

## Commands
- Start the app: `npm start` (runs `node server.js`; default port is 3000 unless `PORT` is set).
- Run tests: `node --test` (Node's built-in test runner).
- No test files are currently present in the repository tree; `package.json`'s current `npm test` script is a placeholder that exits with an error.

## Rules
1. Write characterization tests before changing behaviour.
2. Change only the module(s) the ticket is about.
3. Tests never read or write `data/db.json`; use in-memory data.
4. Add no dependencies.
5. Make the smallest fix that works.

## Current ticket
- Problem: printable invoice total and GST breakdown do not match what the customer was billed at checkout.
- Allowed files: `lib/invoice.js`; `lib/tax.js` only if a change there is truly needed.
- Keep checkout, routes, configuration, frontend and persistence outside this ticket's scope.
- Current implementation detail: `lib/invoice.js` calculates invoice figures independently; `routes/orders.js` stores HSN on order items but does not store `gstRate`. Existing `lib/tax.js` exposes `getRateForItem()` for GST rate resolution.
