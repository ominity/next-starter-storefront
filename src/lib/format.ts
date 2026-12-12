import type { ProductOffer } from "@ominity/api-typescript/channel";
import { resolveCommerceProductPrice, type CurrencyAmount } from "@ominity/next/commerce";

export function formatMoney(value: string | number | undefined, currency: string | undefined): string {
  const amount = typeof value === "number" ? value : Number.parseFloat(value ?? "");
  if (!currency || !Number.isFinite(amount)) return "—";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: currency.toUpperCase() }).format(amount);
}

/** Formats an SDK amount such as `cart.totalAmount`. */
export function formatAmount(amount: CurrencyAmount | null | undefined): string {
  return formatMoney(amount?.value ?? amount?.amount, amount?.currency);
}

/** The display price of a product's offers (`include: "offers"`). */
export function formatPrice(offers: ReadonlyArray<ProductOffer> | undefined): string {
  const price = resolveCommerceProductPrice({ offers: offers ?? [] });
  return price ? formatAmount(price) : "—";
}

/** The URL of an SDK image: a URL string, or an object with `url`. */
export function imageUrl(image: unknown): string | undefined {
  if (typeof image === "string" && image !== "") return image;
  const url = (image as { url?: unknown } | null | undefined)?.url;
  return typeof url === "string" && url !== "" ? url : undefined;
}
