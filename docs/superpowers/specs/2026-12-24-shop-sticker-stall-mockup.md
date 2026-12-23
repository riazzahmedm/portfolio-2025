# Shop as a sticker stall: mockup, not built yet

**Status (2026-12-24):** the owner asked to keep this as a mockup and build it later. The live Shop is unchanged. The look has not been approved for building, so confirm it first.

**Mockup:** [`assets/shop-sticker-stall-mockup.html`](assets/shop-sticker-stall-mockup.html). Open it in a browser. The top buttons switch width and screen. Product data was copied from the live shop on 2026-12-24; images and fonts load from the web. The payment QR, UPI ID and order are placeholders.

## What it shows

- **Stall:** striped awning, hanging sign, cardboard category tabs, a tag filter, a cardboard sign for the bundle deals. Stickers on a backing sheet with price dots; bookmarks pegged to a line, sold-out ones stamped.
- **One product:** a die-cut sticker with a peeled corner; adding it flies it into the bag.
- **Bag:** a till receipt with the bundle deal and coupon.
- **Checkout:** address as a parcel label, payment as a "scan to pay" stand, order status as rubber stamps.
- **Below the stall:** artist polaroid, "How to buy" in three steps, an Instagram photo strip.

## Changes from the current Shop

The slogan marquee goes, the rotating bundle card becomes the cardboard sign, and the draggable Instagram photos become one strip.

## When building

Restyle every Shop screen, keep the pricing in `lib/shop-pricing.ts` and the order flow as they are, and remove the styles and components left unused. The checkout verification screen is not drawn; style it to match.
