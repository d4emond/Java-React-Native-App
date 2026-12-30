# PharmaCare

PharmaCare is a pharmacy workspace for tracking medicine batches and recording sales. It runs on
Android, iOS and the web with Expo, and every device shares one cloud database.

[Open the web app](https://java-react-native-app.vercel.app) · [Demo video](docs/PharmaCare-demo.mp4) · [Database and design notes](docs/README.md)

Design: [context diagram](docs/04-system-diagrams.md#42-context-diagram-dfd-level-0) · [processing diagram](docs/04-system-diagrams.md#43-processing-diagram-dfd-level-1) · [screen input and output](docs/09-screen-io-design.md)

![Daily overview with sales totals and stock alerts](docs/screenshots/desktop-overview.png)

| Inventory on a phone | Checkout receipt in dark mode |
| --- | --- |
| <img src="docs/screenshots/mobile-inventory.png" alt="Inventory batches and expiry filters on a phone" width="270"> | <img src="docs/screenshots/dark-mode-receipt.png" alt="Completed checkout receipt with payment and line items" width="510"> |

The screenshots use sample records. See also the [sign-in screen](docs/screenshots/sign-in.jpg).

## Architecture

```
Android / iOS / web app  ──HTTPS──▶  /api/rpc (Vercel function)  ──▶  Turso (libSQL) database
```

- The screens call service functions (`src/services/*`, `src/db/repository`). On the
  device those are thin stubs that send the call to `POST /api/rpc`; the real code (`*.impl.ts`) runs only on the server.
- The server signs you in (PBKDF2 password check), issues a 12-hour token, and re-reads your role from the
  database on every request, so permissions and deactivated accounts are enforced server-side. Cashiers receive only their own sales. The SQL
  console and database maintenance are administrator-only.
- Transactions (checkout, refunds, stock) run on the server next to the database, so two devices selling the
  same batch cannot oversell it; the schema's triggers and constraints still apply.
- Screens re-read the data every 20 seconds, so changes made on another device appear without reloading.
- The schema is created and upgraded automatically on the first request.

## Run locally

Use Node.js 24.3+ (recommended) or Node.js 22.13+ on the 22.x release line.

```sh
npm ci
npm run web
```

`npm run web` serves only the app. To run the API too, use the Vercel CLI, which also serves `/api`:

```sh
npx vercel dev
```

Without `TURSO_DATABASE_URL` the API uses a local file (`data/pharmacare.db`) when run outside Vercel.
Set `AUTH_SECRET` (any long random string) in `.env.local`; see [.env.example](.env.example).

For Android or iOS, set `EXPO_PUBLIC_API_URL` to your deployment's address (for example
`https://your-project.vercel.app`), run `npm start` and open the project in Expo Go or an emulator.
On a fresh database, create the first administrator. Set the pharmacy name under **More → Settings**,
then receive stock for the preloaded medicines or add your own products. Use **More → Staff accounts** to add a pharmacist or cashier.

Every database automatically receives 24 real product listings from [eMonos](https://emonos.mn/), including paracetamol, ibuprofen, amoxicillin and vitamins.
The snapshot includes listed package prices as of December 7, 2026 and starts each product at zero stock. Existing medicines and edited prices are preserved.
Each matching medicine's detail sheet links to the original listing. Administrators can also choose **Medicines → Import eMonos catalog** to add any missing entries.
The [catalog data](src/db/emonosCatalog.ts) records the eMonos product ID for each entry.

### Demo mode

For a throw-away demo database with sample inventory and sales, run the server with `DEMO_MODE=1` and the app with
`EXPO_PUBLIC_DEMO_MODE=1`, then choose **Use a sample account** on the sign-in screen. Never enable this on a real pharmacy's database.

| Sample staff | Role | Username | Demo password |
| --- | --- | --- | --- |
| Temuujin | Administrator | `temuujin` | `admin123` |
| Khosbayar | Pharmacist | `khosbayar` | `pharm123` |
| Munkhbileg | Cashier | `munkhbileg` | `cashier123` |

The same three accounts also work on the [live web app](https://java-react-native-app.vercel.app), from any device. It holds sample data only; change these passwords before real use.

## Workflows

| Screen | Actions |
| --- | --- |
| Overview | Review net sales and the 7-day trend, recent orders, and batches or medicines that need attention. |
| Medicines | Search by name or barcode, check stock, and manage the catalogue. |
| Sell | Build a cart, record prescriptions for Rx items, take payment, work out the change, and issue a receipt. |
| Inventory | Receive batches, check expiry dates, and view the stock movement log. |
| More | Open orders and refunds, reports, customers, suppliers, staff accounts, and settings. |

Language and theme can be switched from the app bar, desktop sidebar, or Settings. Mongolian is the default.
The interface also supports English, and choices are saved on the device.

## Deploy to Vercel

1. Create a database: `turso db create pharmacare`, then `turso db show pharmacare --url` and `turso db tokens create pharmacare`
   (or add Turso from the Vercel Marketplace, which sets the variables for you).
2. In the Vercel project, add the environment variables `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` and `AUTH_SECRET`.
3. Deploy: `npx vercel deploy --prod` (or push to the connected branch).

Vercel builds the web app into `dist/` and serves `api/rpc.ts` as the backend. Backups and point-in-time restore
are managed in the Turso dashboard.

## Checks

```sh
npm test
npm run typecheck
npm run lint
npx expo export --platform web
```

## Project layout

| Path | Contents |
| --- | --- |
| `App.tsx`, `src/screens/` | App shell, sign-in and pharmacy screens |
| `src/components/`, `src/theme.tsx` | Shared controls, typography and colour |
| `src/i18n/locales/` | Mongolian and English interface strings |
| `api/rpc.ts`, `server/` | Vercel function, sign-in tokens and the libSQL adapter |
| `src/db/` | SQLite schema, migrations, queries and sample data (`*.impl.ts` run on the server) |
| `src/rpc/` | Client that sends service calls to the API |
| `src/services/` | Checkout, inventory, permissions and accounts |
| `tests/` | Database, server, workflow and translation tests |

## Contributors

- [d4emond](https://github.com/d4emond)
- [hosooub703-ui](https://github.com/hosooub703-ui)
- [Mubi0414](https://github.com/Mubi0414)

Bundled blister-pack photo by [Melany](https://unsplash.com/photos/a-close-up-of-a-pack-of-pills-on-a-table-VK8-NUvKdqQ).
