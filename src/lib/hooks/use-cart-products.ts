"use client";

import type { Product } from "@ominity/api-typescript/channel";
import { useCart, useOminitySdkQuery } from "@ominity/next/react";

/**
 * The products in the cart, by id. Cart items carry only `productId`, so the titles and SKUs come from
 * `GET commerce/products/{product}` with the publishable key, loaded again when the set of products changes.
 */
export function useCartProducts(): ReadonlyMap<number, Product> {
  const cart = useCart();
  const ids = [...new Set(cart.items.map((item) => item.productId))].sort((a, b) => a - b);
  const products = useOminitySdkQuery(
    async (sdk, { signal }) => {
      const loaded = await Promise.all(ids.map((id) => sdk.commerce.products.get(id, undefined, { signal }).catch(() => null)));
      return new Map(loaded.filter((product): product is NonNullable<typeof product> => product !== null).map((product) => [product.id, product as Product]));
    },
    { key: ids, client: "public", enabled: ids.length > 0 },
  );
  return products.data ?? EMPTY;
}

const EMPTY: ReadonlyMap<number, Product> = new Map();
