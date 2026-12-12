"use client";

import type { OminityDevToolSnapshot } from "@ominity/next/dev-tool";
import { OminityProvider } from "@ominity/next/react";
import type { ReactNode } from "react";

export interface ProvidersProps {
  readonly children: ReactNode;
  /** The installation and the channel's publishable key, both public (see `src/lib/ominity/config.ts`). */
  readonly ominity: { readonly url: string; readonly publishableKey: string };
  readonly language?: string | undefined;
  readonly devToolEnabled: boolean;
  readonly devToolSnapshot: OminityDevToolSnapshot;
  readonly trackingEnabled: boolean;
  readonly channelId?: string | undefined;
}

/**
 * The package's browser side: public reads, the cart, checkout, forms and tracking call the Channel API directly with
 * the publishable key; the signed-in user's calls go through `/api/ominity/*`, which adds the token.
 */
export function Providers(props: ProvidersProps) {
  return (
    <OminityProvider
      config={props.ominity}
      language={props.language}
      devTool={{ enabled: props.devToolEnabled, snapshot: props.devToolSnapshot }}
      tracking={{ enabled: props.trackingEnabled, ...(props.channelId ? { extraMetadata: { channel_id: props.channelId } } : {}) }}
    >
      {props.children}
    </OminityProvider>
  );
}
