# Commerce

## Pages

Paths come from `src/locales/routes/{lang}.json` and follow the locale strategy:

| Key | Default | Component |
|---|---|---|
| `products` | `products` | `CommerceProductsPage`: search, category, sort and pages through the products API |
| `product` | `p/{sku}-{slug}` | `CommerceProductPage` |
| `category` | `c/{slug}` | `CommerceCategoryPage` |
| `cart` | `cart` | `CommerceCartPage` |
| `wishlist` | `wishlist` | `CommerceWishlistPage` |
| `checkout` | `checkout` | `CommerceCheckoutPage` |
| `payment` | `payment` | `CommercePaymentPage` (may be nested, e.g. `checkout/payment`) |

Catalog pages load straight from the SDK in their views (`_views/commerce.tsx`), e.g.

```ts
const products = await ominity(locale).commerce.products.list({ filter: { category: id }, include: "offers", page, limit: 24 });
```

`include: "offers"` returns each product's offers in the same request; the price shown is the default offer's
`terms.total` (the price for this visitor, in the request's currency), read by `resolveCommerceProductPrice`. Product URLs are matched by SKU;
a product URL with an outdated slug redirects to the current one.

## Cart, checkout and payment

The browser side uses `useCart`, `useWishlist` and `useCheckout` from `@ominity/next/react`, provided by the single
`OminityProvider` in `src/components/providers.tsx`. They call the Channel API straight from the browser with the
publishable key.

The cart is identified by its id and cart token, kept in a first-party cookie; checkout sends one idempotency key per
cart, so a retried order is not placed twice, and the order is built from the cart by Ominity. Everything the
components render is the Channel API type (`Cart`, `CartItem`, `ShippingMethod`, `PaymentMethod`, `Order`,
`Payment`); amounts are formatted with `formatAmount` from `src/lib/format.ts`, never recalculated. Cart items carry
only `productId`; `useCartProducts` (`src/lib/hooks/use-cart-products.ts`) loads their titles and SKUs.

- **Product page** (`product-actions.tsx`): `cart.add(product)` and `wishlist.toggle(product)`, plus the
  `product_viewed` event.
- **Cart page** (`cart-page.tsx`): quantities with `cart.setQuantity(item.id, quantity)`, `cart.remove(item.id)` and
  `cart.clear()`; the header's cart drawer (`src/components/site/cart-drawer.tsx`) shows the same items.
  Cart actions reject when a change fails and keep the error in `cart.error`, and the cart reloads so it shows what
  Ominity really holds. The buttons catch the rejection and `CartError` (`cart-error.tsx`) shows the message.
- **Wishlist page** (`wishlist-page.tsx`): `useWishlist()` items, kept in this browser's storage, with "Add to cart".
- **Cart summary** (`cart-summary.tsx`): subtotal, discount, shipping, tax and total from `cart.cart`, and promotion
  codes. `cart.applyPromotionCode(code)` rejects with `PROMOTION_CODE_NOT_APPLIED` when Ominity does not keep the
  code (it drops unknown codes silently); the summary shows that message under the field. Applied codes are listed
  from `cart.promotionCodes` and removed with `cart.removePromotionCode(code)`. The discount comes from
  `cart.cart.discountAmount` and each item's `discountAmount`; the API does not expose the promotion behind a code.
- **Checkout** (`checkout-page.tsx`) runs four steps, each saving its fields on the cart with `checkout.update(...)`
  so Ominity validates them and a returning shopper continues where they left off:
  1. **details**: email, company name and VAT number;
  2. **address**: billing address, picked from the signed-in customer's address book (`useAddresses`) or typed in,
     and an optional separate shipping address;
  3. **shipping**: `checkout.shippingMethods` and `checkout.selectShippingMethod(id)`; skipped when
     `checkout.shippingRequired` is `false`;
  4. **review**: order notes, then `checkout.placeOrder({ notes })` and on to the payment page with `?order={id}`.
- **Payment** (`payment-page.tsx`): loads the order with `checkout.getOrder(id)` and `checkout.listPayments(id)`,
  offers `checkout.paymentMethods` and their issuers (`checkout.issuers(methodId)`), and starts the payment with
  `checkout.pay(orderId, { paymentMethodId, issuerId, redirectUrl })`. The shopper is sent to
  `payment._links.checkout.href`; the provider returns them to the same page, which then shows the payment status.
  Only the browser that placed the order, or the signed-in customer, can open it.

`OMINITY_CHECKOUT_ALLOW_GUEST=false` makes the cart, product and checkout pages ask shoppers to sign in first. Whether
Ominity accepts guest orders is the channel's setting.
