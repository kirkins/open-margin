# Open Margin

Find products at nearby Staples and Best Buy stores in Canada, browse clearance or check Walmart.ca online offers. See the reported store units and online price before you decide whether to make the trip.

**[Open the stock finder](https://kirkins.github.io/open-margin/)** · Choose **Try demo · London, ON** to browse the November 7, 2026 examples. No installation, token or account needed. Open an item, filter the list or try the optional margin calculator. After a successful first load you can reopen the app offline at the same address.

## What are you looking for?

- **Browse clearance** checks nearby stores for clearance items. Choose **Staples**, **Best Buy** or both and set a Canadian postal code and radius. Best Buy covers regular stores only. The unit count is per store. The CAD price is the retailer’s online price. Verify the checkout price and pickup before travelling.
- **Find an item** searches by keywords such as “school glue” and includes regular prices. For an exact store SKU, choose one retailer. Staples accepts 3–12 digits. Best Buy accepts 6–10 digits with an optional leading letter. A retailer SKU belongs to that retailer.
- **Walmart** is optional and online only. Browse its online clearance page or search by keyword. Walmart.ca chooses the site location. A page appearance alone cannot verify an individual clearance label. No local units, pickup checks, SKU lookups or product detail requests. A Walmart-only lookup needs no postal code.
- **Load JSON / CSV** opens a [previous stock export](#load-your-stock-export-offline) locally for free. If an older version kept only the item you selected, download the original dataset from [your Apify runs](https://console.apify.com/actors/runs) while it’s available. Apify may bill for downloads. There’s no need to start a new run to open a file.

## Get back to your results for free

**Filter this list** searches the current results by product, brand or SKU. Narrow by retailer or availability. Open a row for store details, pickup information and source links when available. Use **Back to results** from the calculator or **View last results** from the search screen. Opening, filtering and returning never start a new search. The sample list stays separate.

The latest nonempty search or import replaces the previous list. An empty or failed refresh leaves the list intact. A partial search can still return usable rows. **Clear last results** removes that list. With session storage enabled, this tab retains a reduced list across reloads, including titles, validated public branch numbers and SKUs, city, distance, price, units and observation times. It excludes addresses, postal codes, submitted keywords, private run, dataset and user IDs, remote links, credentials and raw responses. If storage is blocked the list lasts only until reload. Items you choose to add to the desk and opt-in saved searches are separate.

The demo, file imports, browsing and calculations run locally. **New search** and **Compare asks** use your Apify account only after cost review and consent. For live lookups, use a dedicated scoped token on a [local copy](#local-development-and-offline-fallback) you trust. [GitHub advises against sensitive transactions on Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits). Never paste an unrestricted account token.

## Optional buying desk

Choose **Add to desk & calculate** on a result or select multiple rows and add them together. **Sample desk** opens the tools without a search. Return with **Resume desk** when browser storage is available. Choose the **Open Margin** logo or **New search** to open the finder.

- **Local clearance** shows your selected item. In the London demo, open either sample and select **Try calculator**. Compare the Razer controller or HP printer with the linked asking price. Inspect the comparison evidence, then accept, reject or leave the model uncertain. Reject hides the gap. Accept records only your judgment. The gap is the asking price less the Staples online price, before costs. No completed sale or current stock is established.
- **Add item** lets you evaluate a product of your own in CAD. Use the actual checkout price when available. Enter a resale estimate and flat amounts per item for fees, shipping, purchase tax, travel, returns and any other costs. Blank means unknown. The zero-fill button explicitly sets remaining blank expenses to zero. Estimated net subtracts expenses and buy price from expected resale. Maximum buy price subtracts expenses and target profit from expected resale. A negative ceiling means even a free item misses the target.
- **Import sourcing** compares 1688 offers using one quantity. Select a variant and check its historical stock and minimum order. Listings without SKU prices require a manual CNY quote. No offer-level range or tier substitutes for a missing SKU price. Enter total CNY freight, agent fees, duty and tax, and other costs for the order. Each offer, variant and quantity keeps its own inputs. Goods plus those costs gives order cash required. Divide by quantity for landed unit cost. An optional shared CAD-per-CNY rate converts total cash before dividing. Amounts round to the nearest cent. Verify quantity pricing and terms directly.
- **Shortlist** tracks the latest state of each item or offer, including the currently selected variant and quantity. Export CSV to preserve a point-in-time comparison. Text cells are quoted, line breaks normalized and formula prefixes guarded. Keep exports private if they contain your notes.

## Search Canada with Apify

1. **Choose a search.** Select your retailers in the finder. For a separate price check, select one item on the buying desk and choose **Compare asks**. Review the model keywords and choose Amazon.ca, Google Shopping Canada or both. Adding an item never starts a comparison.
2. **Set up Apify.** Apify runs the small search programs called *actors*. [Sign up for Apify](https://apify.com/sign-up?fpr=automatic&fp_sid=open-margin) if you need an account. This referral may earn us a commission. We also earn from paid use of these actors.
3. **Create a dedicated token.** In [Apify Console → Settings → API & Integrations](https://console.apify.com/settings/integrations), select **Create a new token** and enable [Limit token permissions](https://docs.apify.com/account/api-tokens/limited-permissions). Grant **Run** only for the actors shown in **Sign up or get a limited Apify token**. Choose **Restricted access** under **Running Actors**. Enable **Allow this token to access default run storages** to read results. This also grants write access to those storages. Use a short expiry and revoke the token after use.
4. **Review before spending.** Paste the token on a trusted copy and choose **Review search cost**. Expand **Exact requests to Apify** to inspect each input. Review is free. Check the consent box and press **Start** to authorize one run per selected source and separate result reads. Apify retains inputs, runs and datasets according to your account settings. Staples and Best Buy use your postal code for local searches. Walmart receives no postal code. A comparison sends the reviewed keywords and Canadian market settings. Leave personal information out of keywords.
5. **Inspect the evidence.** Check the provider, timestamp and model before relying on a price. Expand the source name in results for the run, dataset and excluded counts. Live local results require positive store stock and a positive CAD online price. Browsing local clearance also requires the retailer’s clearance flag. The newest valid row per retailer, store and SKU wins. Add only the rows you want. Confirm the checkout price and pickup availability with the store.

### What can a search cost?

These Free plan event prices were recorded from Apify’s public actor metadata on December 12, 2026. Each price link identifies the actor to grant access to. Amounts are in **US dollars**, separate from the CAD buying desk.

| Source and pricing | Actor under `automatic/` | Start | Per row | Row limit | Run cap |
| --- | --- | ---: | ---: | ---: | ---: |
| [Staples](https://apify.com/automatic/staples-ca-store-stock/pricing) | `staples-ca-store-stock` | $0.005 | $0.00075 | 20 | $0.020 |
| [Best Buy](https://apify.com/automatic/bestbuy-ca-store-stock/pricing) | `bestbuy-ca-store-stock` | $0.005 | $0.00050 | 20 | $0.015 |
| [Walmart.ca online](https://apify.com/automatic/walmart-ca-clearance/pricing) | `walmart-ca-clearance` | $0.005 | $0.00050 | 20 | $0.015 |
| [Amazon.ca](https://apify.com/automatic/amazon-search-scraper/pricing) | `amazon-search-scraper` | $0.015 | $0.00100 | 5 | $0.020 |
| [Google Shopping](https://apify.com/automatic/google-shopping-scraper/pricing) | `google-shopping-scraper` | $0.005 | $0.00220 | 5 | $0.016 |

Both store runs together are capped at **US$0.035** (0.70% of a US$5 monthly Free reference). Adding Walmart to those stores brings the combined cap to **US$0.050** (1%). Its single listing page excludes product-detail events. Both comparison runs for one item are capped at **US$0.036** (0.72%). Your balance, plan and current rates can differ. A start can cost money even when empty. Each store actor checks up to 40 products across up to five stores. Best Buy checks regular stores only. Amazon searches one page. These limited results cannot establish that stock or offers are unavailable.

**Dataset reads cost extra.** Each [run request](https://docs.apify.com/api/v2/actors-runs-post) sets its own `maxTotalChargeUsd`, 512 MB memory, 300-second timeout and `restartOnError=false`. The app starts the selected runs concurrently, checks status and reads each successful dataset once. Apify bills [post-run dataset access](https://docs.apify.com/actors/store#pricing-models) outside the caps. Filtering or discarding rows cannot reverse charges. Check [Apify runs](https://console.apify.com/actors/runs) for actual usage.

**Stop waiting & clear token** cancels browser requests. A submitted run may continue and incur charges even after you leave the page or lose your connection. Check or abort it in Console before considering another search. Completed results remain available for review if a second source fails or you stop waiting. No automatic retries or schedules.

### Check a model match

Amazon results must identify `amazon.ca`. Google Shopping results must identify Canada. Both require a timestamp and a positive CAD asking price. Check the product link, variant, condition, seller and bundle where available. A sponsored listing or an asking price cannot establish demand or a completed sale. Select one result and choose **Confirm model match** to keep that evidence on the item, or discard the results. A later confirmation replaces that item’s previous live comparison. **Expected resale** always stays yours to enter. CSV exports separate your estimates, archived comparisons and personally confirmed asking prices.

### Save a search for a return visit

Opt in at the local store cost review to keep a postal code, radius, search terms, selected sources and local store observations in this browser. Open **Saved searches → Use search** to load the same criteria. Repeating requires a new token entry, cost review and consent. Uncheck **Update saved search** to leave its history alone.

Walmart offers have no local store history. Each saved search keeps the last two distinct observation times for up to 200 matches, with a maximum of 10 searches. Comparisons use the same retailer, SKU, store and online price scope. Older or repeated observations do not establish a change. A missing result leaves the previous reading dated and the current value unknown. Failed searches with no readable dataset leave history unchanged. An absent result or unit decrease cannot establish a stockout or sale.

**Delete search** removes its local criteria and history. Items you explicitly added remain on your desk. **Data & privacy → Clear desk** removes both. Neither action deletes Apify records or downloaded files.

### Token handling

The token stays in memory for one confirmed search. Clearing the field, leaving the screen, editing or dismissing the review and reloading clear it. Submission clears the field immediately. Requests use only the Authorization header at `https://api.apify.com`, omit cookies, refuse redirects and bypass caching. The service worker handles only listed static assets. The app excludes the token from URLs, logs, storage and exports. Extensions, compromised scripts and password managers can observe browser input. Use a dedicated limited token on a copy you trust, and decline any offer to save it.

## Load your stock export offline

Choose **Load JSON / CSV** to import a JSON array or comma-separated CSV exported from [Staples Canada Store Stock](https://apify.com/automatic/staples-ca-store-stock) or [Best Buy Canada Store Stock](https://apify.com/automatic/bestbuy-ca-store-stock). The importer runs locally without credentials. Use the original field names and a file up to 5 MB with up to 500 valid rows. Review the accepted and skipped counts. Choose **Browse results** to see valid observations, including zero stock. Select the ones you want to keep on the desk. A shortlist CSV is a report with different columns.

| Fields | Required values |
| --- | --- |
| `title`, `city`, `sku`, `storeId` | Nonempty text and simple identifiers |
| `currency`, `salePrice` | `CAD` and a positive online price with up to two decimals |
| Staples `priceScope`, `quantity` | `retailer_online` and a nonnegative integer |
| Best Buy `priceScope`, `stockQuantity` | `national_online` and a nonnegative integer |
| `stockStatus` | Matching `in_stock` or `out_of_stock` |
| `observedAt` | ISO date or timestamp with time zone |

Where available, the desk shows brand, model, UPC, store details, distance, pickup, regular price and discount. Imported text displays literally. Only recognized HTTPS product and store links are retained. Images are ignored. Treat exported notes, store locations, run IDs and dataset IDs as private.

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

Pushes to `main` trigger deployment. Review the changes and run the tests below first. When runtime files change, update the cache revision in `sw.js` and keep its shell list and `site-files.txt` in sync.

After a [successful deployment](https://github.com/kirkins/open-margin/actions/workflows/pages.yml), compare [revision.txt](https://kirkins.github.io/open-margin/revision.txt) with the deployed commit. Open the site in a fresh browser, test both demo workflows and reload offline.

Existing visitors can pick up a new cache by loading online, closing all tabs for the app and reopening it.

## Tests

Run unit checks with a current Node.js release. The optional browser suite needs Python 3, Python Playwright and installed Google Chrome. It uses an isolated headless profile and an ephemeral loopback server under `/open-margin/`. It disconnects after the initial load and checks offline reload, storage migration, calculator flows, JSON validation, escaping and CSV download on desktop and mobile layouts.

```sh
node --test tests/*.test.js
python3 -B tests/browser.py
python3 -B tests/search_browser.py
python3 -B tests/sources_browser.py
python3 -B tests/finder_browser.py
```

The search suites intercept API requests, block external DNS and use generated test strings. They cover onboarding, all five sources, returning to a list without a new charge, session storage, keyword and SKU searches, per-run caps, request counts, cancellation, partial responses, credential handling, saved searches, model confirmation, filtering and export. Live Apify execution and billing have not been tested. Pass an existing directory to any browser script to save screenshots. Test-only inputs exercise arithmetic and validation. They are separate from the shipped observations.
