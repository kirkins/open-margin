# Open Margin

Open Margin helps you compare clearance prices and supplier offers in your browser. Check a model match, estimate your maximum buy price and export a shortlist.

**Planned demo · not yet live** — [kirkins.github.io/open-margin/](https://kirkins.github.io/open-margin/)

Once published, open the link and choose **Try demo · London, ON** for the November 7, 2026 examples. No installation, account or API key is required for the demo. The first successful load caches the desk for offline use at the same address.

The demo uses dated examples, your manual entries and files you choose. Calculations and imports run locally. The welcome screen offers an optional paid Staples Canada lookup using your own Apify account. Opening the app, reviewing a search and using the calculators never start a run.

## Try the desk

**Open desk** skips setup for manual entry, local JSON import and supplier comparison. Returning visitors go directly to their last desk when browser storage is available. Select the **Open Margin** logo or **Search Staples** to reopen the welcome screen. **Resume desk** keeps your current selection. **Try demo** selects the first London sample without deleting saved items or estimates. Only Staples Canada supports live search.

- **Local clearance** opens a dated London, Ontario sample. Compare the Razer controller or HP printer with the linked asking price. Inspect the comparison evidence, then accept, reject or leave the model uncertain. Reject hides the gap. Accept records only your judgment. The gap is the asking price less the Staples online price, before costs. No completed sale or current stock is established.
- **Add item** lets you evaluate a product of your own in CAD. Use the actual checkout price when available. Enter a resale estimate and flat amounts per item for fees, shipping, purchase tax, travel, returns and any other costs. Blank means unknown. The zero-fill button explicitly sets remaining blank expenses to zero. Estimated net subtracts expenses and buy price from expected resale. Maximum buy price subtracts expenses and target profit from expected resale. A negative ceiling means even a free item misses the target.
- **Import sourcing** compares 1688 offers using one quantity. Select a variant and check its historical stock and minimum order. Listings without SKU prices require a manual CNY quote. No offer-level range or tier substitutes for a missing SKU price. Enter total CNY freight, agent fees, duty and tax, and other costs for the order. Each offer, variant and quantity keeps its own inputs. Goods plus those costs gives order cash required. Divide by quantity for landed unit cost. An optional shared CAD-per-CNY rate converts total cash before dividing. Amounts round to the nearest cent. Verify quantity pricing and terms directly.
- **Shortlist** tracks the latest state of each item or offer, including the currently selected variant and quantity. Export CSV to preserve a point-in-time comparison. Text cells are quoted, line breaks normalized and formula prefixes guarded. Keep exports private if they contain your notes.

## Optional Staples search

1. Open the welcome screen on HTTPS or localhost. From the desk, choose **Local clearance → Search Staples**. Expand **Sign up or get a limited Apify token** for the setup guide.
2. Use a trusted copy. If you need an account, [sign up for Apify](https://apify.com/sign-up?fpr=automatic&fp_sid=open-margin). This optional referral may earn us a commission. We also earn from paid use of our actor.
3. In [Apify Console → Settings → API & Integrations](https://console.apify.com/settings/integrations), choose **Create a new token**. Enable [Limit token permissions](https://docs.apify.com/account/api-tokens/limited-permissions). Under resource-specific permissions grant **Run** only for `automatic/staples-ca-store-stock`. Under **Running Actors**, choose **Restricted access**. Enable **Allow this token to access default run storages** to read results. This also grants write access to those storages. Create and copy the dedicated token.
4. Paste it in **Apify API token**. Enter a Canadian postal code, choose a radius and select **Review search cost**. Expand **Exact request to Apify** to inspect the input and limits. Review is free. To authorize the search, check the consent box and choose **Start one run**. The actor uses your postal code for the Staples lookup. Apify retains the run, input and dataset according to your account settings.
5. Review the returned rows and add only the ones you want. The app keeps the newest valid observation per SKU and store within that response, requires explicit clearance and positive stock, and excludes missing or non-CAD prices. A result is a dated observation. A limited or empty search cannot establish that nothing is available. Verify the in-store price. Selected items carry run and dataset IDs into the desk and CSV. Treat those IDs as private. Revoke the token after use.

### Charges and interruption

The [Staples actor](https://apify.com/automatic/staples-ca-store-stock/input-schema) checks up to 40 products at up to five stores and returns up to 20 product-store rows. At the [Free event rates](https://apify.com/automatic/staples-ca-store-stock/pricing) checked December 12, 2026, one start at 512 MB costs US$0.005 even if empty. Each delivered row adds US$0.00075, for US$0.02 at 20 rows. Prices and plan discounts can change.

The [run request](https://docs.apify.com/api/v2/actors-runs-post) fixes `maxTotalChargeUsd=0.02`, a 300-second timeout and `restartOnError=false`. **The cap covers the actor run only.** After success the app reads the dataset once. Apify bills [post-run dataset access](https://docs.apify.com/actors/store#pricing-models) separately. Filtering or discarding results does not undo charges. See [Apify runs](https://console.apify.com/actors/runs) for actual usage.

A confirmation permits one start request, status checks for that run, and one result read on success. There are no schedules or automatic retries. **Stop waiting & clear token** cancels browser requests. A submitted run can continue and incur charges. Check or abort it in Console before deciding whether to start another run, including after a connection error.

### Token handling

The token stays in memory for one search. **Clear token**, **Try demo**, opening the desk, editing or dismissing the review, and reloading all clear the token. Submission clears the field immediately. Requests use only the Authorization header at `https://api.apify.com`, omit cookies, refuse redirects and bypass caching. The service worker handles only listed static assets. The app excludes the token from URLs, logs, storage and exports. Extensions, compromised scripts and password managers can observe browser input. Use a dedicated limited token on a copy you trust, and decline any offer to save it.

## Load your Staples export

Choose **Load JSON** and select a JSON array exported from [Staples Canada Store Stock](https://apify.com/automatic/staples-ca-store-stock). The file importer works entirely locally and needs no credentials.

Each accepted row becomes a separate item under **My items**, including separate stores for the same SKU. Use a file up to 5 MB with up to 500 valid rows. Review the accepted and skipped counts before adding.

| Fields | Required values |
| --- | --- |
| `title`, `city`, `sku`, `storeId` | Nonempty text and simple identifiers |
| `currency`, `priceScope` | `CAD`, `retailer_online` |
| `salePrice` | Positive online price, up to two decimals |
| `quantity`, `stockStatus` | Nonnegative integer and matching `in_stock` or `out_of_stock` |
| `observedAt` | ISO date or timestamp |

URLs, images, addresses and other extra fields are discarded. Imported text is displayed literally. A stock record never establishes the store’s checkout price.

## Evidence and limits

The bundled facts in `samples.js` come from these archived observations. Illustrations are original SVGs for orientation. Product and variant labels are shortened or translated, with SKU order preserved within each 1688 offer. The two purple Max variants are labeled A and B in source order.

| Observation | Source record |
| --- | --- |
| London, Ontario · 2026-11-07 · CAD | `clearance-london-2026-11-07.json`, revision `0257060543304e857cf2869b8f50523b0d4c57f9`, Staples SKUs `3125541` and `3002432`. Amazon.ca supplied the controller title candidate. Google Shopping surfaced the printer offer attributed to Amazon CA. Neither has a confirmed shared product identifier. |
| 1688 Bluetooth audio · 2026-11-22 · CNY | `1688-supplier-vetting-2026-11-22.json`, revision `21ec8dc20f62e0434c3ea7a2ef063e918056539c`, run `JchNeYpzCFs23wFfi`, dataset `bAY055crEZpwrIFwi`. Offers `950407086235` and `972520539129` lack SKU-level prices. |

The samples do not establish resale demand, product equivalence, quality, authenticity or current availability. Product links open external sites only when clicked. There are no analytics or background marketplace requests. Desk entries and shortlists use browser local storage when available, accessible to other scripts on the same origin. Prefer a private device and a dedicated origin. Use **Data & privacy → Clear desk** to remove saved entries. Downloaded CSVs remain on disk.

## Local development and offline fallback

From the repository root, run `python3 -m http.server 8000 --bind 127.0.0.1` and open [the local desk](http://127.0.0.1:8000/). For a fully offline fallback, extract the repository ZIP and open `index.html` directly. Browser storage for local files varies. Live search is disabled on local files.

## Publishing to GitHub Pages

The [Pages workflow](.github/workflows/pages.yml) runs only on public repositories from `main`. It archives the [listed app files](site-files.txt) directly from the triggering Git commit and adds `revision.txt` with the full commit ID. No build step runs. Keep paths relative to `/open-margin/`.

1. Review the app, sample data and repository history before making the repository public. Run the tests below. When runtime files change, update the cache revision in `sw.js` and keep its shell list and `site-files.txt` in sync.
2. After the owner approves publication and the repository is public, select **Settings → Pages → Source → GitHub Actions**. Run **Deploy Open Margin to Pages** manually on `main`. Subsequent pushes to `main` trigger the workflow automatically.
3. Confirm a successful `github-pages` deployment. Check that `/open-margin/revision.txt` matches the deployed commit. Open the demo in a fresh browser, test both workflows, then reload offline. Update the demo status above after verification.

Existing visitors can pick up a new cache by loading online, closing all tabs for the app and reopening it.

## Tests

Run unit checks with a current Node.js release. The optional browser suite needs Python 3, Python Playwright and installed Google Chrome. It uses an isolated headless profile and an ephemeral loopback server under `/open-margin/`. It disconnects after the initial load and checks offline reload, storage migration, calculator flows, JSON validation, escaping and CSV download on desktop and mobile layouts.

```sh
node --test tests/*.test.js
python3 -B tests/browser.py
python3 -B tests/search_browser.py
```

The search suite intercepts API requests, blocks external DNS and uses a generated test string. It checks first-visit setup, saved desk access, the cap, request counts, cancellation, credential handling, filtering, deduplication and export. Live Apify execution and billing have not been tested. Pass an existing directory to either browser script to save screenshots. Test-only inputs exercise arithmetic and validation. They are separate from the shipped observations.
