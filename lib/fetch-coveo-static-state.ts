"use server";
// This file contains the server action that fetches Coveo static state for SSR
// It orchestrates the entire SSR data fetching process

import { headers } from "next/headers";
import { NextJsNavigatorContext } from "./navigator-context-provider";
import {
  AvailableCommerceEngineDefinitions,
  AvailableRecommendationsSlots,
  AvailableStaticState,
  engineDefinition,
} from "./commerce-engine";
import { getCartItemsWithMetadata } from "./cart-actions";
import { CommerceSearchParameters } from "@coveo/headless-react/ssr-commerce";
import { defaultContext } from "./commerce-engine-config";

/**
 * Default options for fetchCoveoStaticState.
 * These are used when options are not provided by the caller.
 */
const defaultFetchCoveoStaticStateOptions = {
  url: "https://sports.barca.group",  // Default base URL for the commerce site
  urlParameters: {},                   // Empty URL parameters (no facets, sort, pagination)
  recommendationsSlots: [],            // No recommendation slots by default
} as const;

/**
 * Server action that fetches Coveo static state for SSR.
 * This is the central function for all Coveo SSR data fetching.
 *
 * CRITICAL EXECUTION ORDER:
 * 1. Create navigator context from request headers
 * 2. Set navigator context provider on engine definition (MUST be before fetchStaticState)
 * 3. Fetch cart items for analytics tracking
 * 4. Build recommendation slots configuration (if using recommendation engine)
 * 5. Fetch static state with all initial state
 * 6. Return static state and navigator context for hydration
 *
 * @param definition - The engine definition to use (search, listing, recommendation, standalone)
 * @param options - Configuration options
 * @param options.url - The current page URL (used for analytics context)
 * @param options.urlParameters - Deserialized URL parameters (facets, sort, pagination)
 * @param options.recommendationsSlots - Array of recommendation slot IDs to fetch
 *
 * @returns Object containing:
 *   - staticState: The fetched static state to pass to the Provider
 *   - navigatorContext: The navigator context to pass to the Provider
 *
 * @example
 * ```typescript
 * // In a listing page
 * const { staticState, navigatorContext } = await fetchCoveoStaticState(
 *   "listingEngineDefinition",
 *   {
 *     url: "https://sports.barca.group/paddleboards",
 *     urlParameters: deserialize(searchParams)
 *   }
 * );
 *
 * return (
 *   <ListingProvider staticState={staticState} navigatorContext={navigatorContext.marshal}>
 *     <ProductList />
 *   </ListingProvider>
 * );
 * ```
 *
 * @example
 * ```typescript
 * // In a homepage with recommendations
 * const { staticState, navigatorContext } = await fetchCoveoStaticState(
 *   "recommendationEngineDefinition",
 *   {
 *     recommendationsSlots: ["slot-id-1", "slot-id-2"]
 *   }
 * );
 * ```
 */
export async function fetchCoveoStaticState<Definition extends AvailableCommerceEngineDefinitions>(
  definition: Definition,
  options: {
    url?: string;
    urlParameters?: CommerceSearchParameters;
    recommendationsSlots?: AvailableRecommendationsSlots[];
  } = {},
): Promise<{
  staticState: AvailableStaticState<Definition>;
  navigatorContext: NextJsNavigatorContext;
}> {
  // Merge provided options with defaults
  const { recommendationsSlots, url, urlParameters } = {
    ...defaultFetchCoveoStaticStateOptions,
    ...options,
  };

  /**
   * STEP 1: Create navigator context from Next.js request headers.
   * This context provides:
   * - clientId: Visitor ID from coveo_visitorId cookie (set by middleware)
   * - location: Current page URL from x-href header (set by middleware)
   * - referrer: Referrer URL from standard referer header
   * - userAgent: User agent string from standard user-agent header
   */
  const navigatorContext = new NextJsNavigatorContext(headers());

  /**
   * STEP 2: Set the navigator context provider on the engine definition.
   *
   * ⚠️ CRITICAL: This MUST be called BEFORE fetchStaticState().
   *
   * Why? The navigator context is used by Coveo to:
   * - Track analytics events with the correct visitor ID
   * - Associate searches/views with the correct page URL
   * - Provide proper referrer information for analytics
   * - Include user agent for device/browser tracking
   *
   * If not set, analytics will be incomplete or incorrect.
   */
  engineDefinition[definition].setNavigatorContextProvider(() => navigatorContext);

  /**
   * STEP 3: Fetch cart items from cookies.
   * Cart items are included in the initial state for:
   * - Analytics tracking (cart value, items in cart)
   * - Personalization (recommendations based on cart contents)
   * - Cart-related UI components (cart count, cart page)
   *
   * The cart is stored in a simplified format in cookies and transformed
   * to Coveo's CartInitialState format by getCartItemsWithMetadata().
   */
  const items = await getCartItemsWithMetadata();

  /**
   * STEP 4: Build recommendation slots configuration.
   * For recommendation engine definitions, we need to specify which slots to fetch.
   * This creates an object like:
   * {
   *   "slot-id-1": { enabled: true },
   *   "slot-id-2": { enabled: true }
   * }
   *
   * Each enabled slot will be fetched and included in the static state.
   */
  const recommendationsToFetch = recommendationsSlots.reduce(
    (acc, slot) => {
      acc[slot] = { enabled: true };
      return acc;
    },
    {} as Record<AvailableRecommendationsSlots[number], { enabled: boolean }>,
  );

  /**
   * STEP 5: Fetch the static state from Coveo.
   * This makes the actual API call to Coveo's commerce API and returns
   * the serialized state (products, facets, recommendations, etc.).
   *
   * The initial state includes:
   * - parameterManager: URL parameters for facets, sort, pagination
   * - cart: Cart items for analytics and personalization
   * - context: Commerce context (language, country, currency, page URL)
   * - recommendation slots: Enabled slots (only for recommendation engine)
   *
   * The returned state is fully serializable and can be passed to the client
   * for hydration.
   */
  const staticState = await engineDefinition[definition].fetchStaticState({
    controllers: {
      // URL parameters (facets, sort, pagination) from the URL query string
      // These must be deserialized using buildParameterSerializer().deserialize()
      parameterManager: {
        initialState: {
          parameters: urlParameters,
        },
      },
      // Cart items for analytics tracking and personalization
      cart: { initialState: { items } },
      // Commerce context (language, country, currency, page URL)
      context: {
        ...defaultContext,
        view: {
          url,  // Current page URL for analytics context
        },
      },
      // Recommendation slots (only included for recommendation engine)
      // Spread operator conditionally adds the slots object
      ...(definition === "recommendationEngineDefinition" && recommendationsToFetch),
    },
  });

  /**
   * STEP 6: Return the static state and navigator context.
   * Both are needed by the Provider component:
   * - staticState: Used to hydrate the engine on the client
   * - navigatorContext: Used to maintain analytics context during hydration
   */
  return {
    staticState: staticState as AvailableStaticState<Definition>,
    navigatorContext,
  };
}
