# Open Margin

Open Margin is an offline buying desk for local clearance and import sourcing. Check a model match, work back from your own resale estimate or compare the delivered cost of supplier variants. Shortlist an item to export the evidence and your assumptions.

## Run locally

Open `index.html` directly from the unzipped folder. No build, account, key or package installation is needed. Browser storage for local files varies. For persistent local use, serve the repository from its root.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the local desk](http://127.0.0.1:8000/). The static files also work at a relative path such as `/open-margin/`. Keep the trailing slash. On localhost or HTTPS, a service worker caches the app after the first successful online load. Reopen the same address offline. When changing the app shell, update the revision in `sw.js`. Existing visitors should load once online, close all tabs for the app and reopen to activate the new cache.

## Try the desk

- **Local clearance** opens a dated London, Ontario sample. Compare the Razer controller or HP printer with the linked asking price. Inspect the comparison evidence, then accept, reject or leave the model uncertain. Reject hides the gap. Accept records only your judgment. The gap is the asking price less the Staples online price, before costs. No completed sale or current stock is established.
- **Add item** lets you evaluate a product of your own in CAD. Use the actual checkout price when available. Enter a resale estimate and flat amounts per item for fees, shipping, purchase tax, travel, returns and any other costs. Blank means unknown. The zero-fill button explicitly sets remaining blank expenses to zero. Estimated net subtracts expenses and buy price from expected resale. Maximum buy price subtracts expenses and target profit from expected resale. A negative ceiling means even a free item misses the target.
- **Import sourcing** compares 1688 offers using one quantity. Select a variant and check its historical stock and minimum order. Listings without SKU prices require a manual CNY quote. No offer-level range or tier substitutes for a missing SKU price. Enter total CNY freight, agent fees, duty and tax, and other costs for the order. Each offer, variant and quantity keeps its own inputs. Goods plus those costs gives order cash required. Divide by quantity for landed unit cost. An optional shared CAD-per-CNY rate converts total cash before dividing. Amounts round to the nearest cent. Verify quantity pricing and terms directly.
- **Shortlist** tracks the latest state of each item or offer, including the currently selected variant and quantity. Export CSV to preserve a point-in-time comparison. Text cells are quoted, line breaks normalized and formula prefixes guarded. Keep exports private if they contain your notes.

## Load your Staples export

Choose **Load JSON** and select a JSON array exported from [Staples Canada Store Stock](https://apify.com/automatic/staples-ca-store-stock). The app reads an existing file locally. It never starts an actor or requests credentials.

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

The samples do not establish resale demand, product equivalence, quality, authenticity or current availability. Product links open external sites only when clicked. There are no analytics or background marketplace requests. Inputs and shortlists use browser local storage when available, accessible to other scripts on the same origin. Prefer a private device and a dedicated origin. Use **Data & privacy → Clear desk** to remove saved entries. Downloaded CSVs remain on disk.

## Tests

Run unit checks with a current Node.js release. The optional browser suite needs Python 3, Python Playwright and installed Google Chrome. It uses an isolated headless profile and an ephemeral loopback server under `/open-margin/`. It disconnects after the initial load and checks offline reload, storage migration, calculator flows, JSON validation, escaping and CSV download on desktop and mobile layouts.

```sh
node --test tests/logic.test.js
python3 tests/browser.py
```

Pass an existing directory as the final argument to `tests/browser.py` to save screenshots. Test-only inputs exercise arithmetic and validation. They are separate from the shipped observations.
