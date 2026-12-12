// Dated factual excerpts. See README for provenance and label normalization.
const samples = {
  "localDate": "2026-11-07",
  "offerDate": "2026-11-22",
  "local": [
    {
      "id": "controller",
      "name": "Razer Kishi V2",
      "kind": "USB-C mobile controller",
      "sku": "3125541",
      "url": "https://www.staples.ca/products/3125541-en-razer-kishi-v2-usb-c-mobile-gaming-controller-ios-and-android",
      "price": "49.96",
      "stores": [
        "Store 67 · 1 unit"
      ],
      "ask": "119.99",
      "compareUrl": "https://www.amazon.ca/dp/B0CY2KVBS9",
      "compareName": "Razer Kishi V2 USB-C for iPhone and Android · Black",
      "check": "Verify the part number or UPC, USB-C connector, bundle and condition. Exclude the V3, Ultra and Pro models."
    },
    {
      "id": "printer",
      "name": "HP LaserJet M209dw",
      "kind": "Monochrome printer",
      "sku": "3002432",
      "url": "https://www.staples.ca/products/3002432-en-hp-laserjet-m209dw-monochrome-printer",
      "price": "129.97",
      "stores": [
        "Store 8 · 5 units",
        "Store 9 · 1 unit"
      ],
      "ask": "194.99",
      "compareUrl": "https://www.google.com/search?ibp=oshop&q=HP+LaserJet+M209dw+Printer&prds=catalogid%3A7092526886237786332%2Cgpcid%3A16609169678819456074%2CheadlineOfferDocid%3A9606581440398519077%2CimageDocid%3A81143019715834072%2CproductDocid%3A6875841246289731392%2Cpvt%3Ahg&hl=en&gl=ca&udm=28",
      "compareName": "HP LaserJet M209dw Printer",
      "check": "Check the M209dw suffix, condition, included toner and sale terms. Google Shopping named the model. The direct Amazon titles were ambiguous."
    }
  ],
  "offers": [
    {
      "id": "996250693948",
      "name": "In-ear earbuds",
      "city": "Dongguan",
      "url": "https://detail.1688.com/offer/996250693948.html",
      "min": 7.5,
      "max": 13.55,
      "moq": 1,
      "variants": [
        { "name": "Gen 5 至尊 · Black", "price": 13.55, "stock": 88221 },
        { "name": "Gen 5 旗舰 · Black", "price": 7.99, "stock": 88097 },
        { "name": "Gen 5 至尊 · White", "price": 13.55, "stock": 87529 },
        { "name": "Gen 5 旗舰 · White", "price": 7.99, "stock": 85804 },
        { "name": "Pro4 旗舰", "price": 7.5, "stock": 87905 }
      ]
    },
    {
      "id": "950407086235",
      "name": "P9 headset",
      "city": "Shantou",
      "url": "https://detail.1688.com/offer/950407086235.html",
      "min": 9.9,
      "max": 10.18,
      "moq": 1,
      "variants": [
        { "name": "Black", "price": null, "stock": 237 },
        { "name": "Blue", "price": null, "stock": 255 },
        { "name": "Green", "price": null, "stock": 688 },
        { "name": "Red", "price": null, "stock": 389 },
        { "name": "White", "price": null, "stock": 0 }
      ]
    },
    {
      "id": "1002727953172",
      "name": "Over-ear headset",
      "city": "Shenzhen",
      "url": "https://detail.1688.com/offer/1002727953172.html",
      "min": 102.9,
      "max": 133,
      "moq": 1,
      "variants": [
        { "name": "Max · Purple A", "price": 133, "stock": 482 },
        { "name": "Max · Silver", "price": 102.9, "stock": 159 },
        { "name": "Max · Orange", "price": 102.9, "stock": 492 },
        { "name": "Max · Blue", "price": 102.9, "stock": 461 },
        { "name": "Max · Starlight", "price": 102.9, "stock": 473 },
        { "name": "Max · Green", "price": 102.9, "stock": 485 },
        { "name": "Max · Black", "price": 102.9, "stock": 322 },
        { "name": "Max · Red", "price": 102.9, "stock": 489 },
        { "name": "Max · Purple B", "price": 102.9, "stock": 487 }
      ]
    },
    {
      "id": "1046181878942",
      "name": "Wireless headphones",
      "city": "Dongguan",
      "url": "https://detail.1688.com/offer/1046181878942.html",
      "min": 9.9,
      "max": 12.55,
      "moq": 1,
      "variants": [
        { "name": "Gen 6", "price": 11.55, "stock": 88613 },
        { "name": "i12", "price": 9.9, "stock": 88772 },
        { "name": "Pro5s", "price": 10.65, "stock": 88803 },
        { "name": "Gen 7", "price": 12.55, "stock": 86510 },
        { "name": "Pro6", "price": 10.65, "stock": 88673 },
        { "name": "Pro4", "price": 10.65, "stock": 88589 }
      ]
    },
    {
      "id": "972520539129",
      "name": "Clip-on headset",
      "city": "Huizhou",
      "url": "https://detail.1688.com/offer/972520539129.html",
      "min": 15.2,
      "max": 16,
      "moq": 1,
      "variants": [
        { "name": "Beige", "price": null, "stock": 9276 },
        { "name": "White", "price": null, "stock": 9392 },
        { "name": "Black", "price": null, "stock": 8898 }
      ]
    },
    {
      "id": "1037386646914",
      "name": "Clip-on headphones",
      "city": "Dongguan",
      "url": "https://detail.1688.com/offer/1037386646914.html",
      "min": 15.9,
      "max": 16.85,
      "moq": 1,
      "variants": [
        { "name": "Gen 10 · Beige", "price": 15.95, "stock": 88879 },
        { "name": "Gen 10 · White", "price": 15.95, "stock": 88875 },
        { "name": "Q71 · Purple", "price": 16.85, "stock": 88647 },
        { "name": "Purple", "price": 15.9, "stock": 88875 },
        { "name": "Black", "price": 15.9, "stock": 88831 },
        { "name": "Q71 · Beige", "price": 16.85, "stock": 88811 },
        { "name": "Q71 · Black", "price": 16.85, "stock": 88732 },
        { "name": "Beige", "price": 15.9, "stock": 88857 },
        { "name": "Gen 10 · Black", "price": 15.95, "stock": 88869 }
      ]
    }
  ]
};

if (typeof module !== 'undefined') module.exports = samples;
