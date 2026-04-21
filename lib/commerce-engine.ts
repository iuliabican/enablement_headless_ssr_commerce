// lib/commerce-engine.ts
// This file defines the Coveo Commerce Engine and exports all engine definitions and controller hooks

import { defineCommerceEngine } from "@coveo/headless-react/ssr-commerce";
import engineConfig from "./commerce-engine-config";

/**
 * Creates the main commerce engine definition from the configuration.
 * This engine definition is used to create specialized engine types (search, listing, recommendation, standalone).
 */
export const engineDefinition = defineCommerceEngine(engineConfig);

/**
 * Extract the four specialized engine definitions from the main engine.
 * Each engine type has different capabilities and controllers:
 *
 * - listingEngineDefinition: For category/listing pages with facets, product lists, pagination
 * - searchEngineDefinition: For search results pages with search box, facets, instant products
 * - recommendationEngineDefinition: For recommendation slots (homepage, cart, product pages)
 * - standaloneEngineDefinition: For isolated components that don't affect page state (e.g., header search box)
 */
export const {
  listingEngineDefinition,
  searchEngineDefinition,
  recommendationEngineDefinition,
  standaloneEngineDefinition,
} = engineDefinition;

/**
 * Object containing all available engine definitions.
 * Used for type-safe engine definition selection in fetchCoveoStaticState().
 */
export const allEngineDefinitions = {
  recommendationEngineDefinition,
  listingEngineDefinition,
  searchEngineDefinition,
  standaloneEngineDefinition,
};

/**
 * Type representing the keys of available engine definitions.
 * Used to ensure type safety when selecting an engine definition.
 */
export type AvailableCommerceEngineDefinitions = keyof typeof allEngineDefinitions;

/**
 * Type representing available recommendation slot IDs.
 * Add new slot IDs here as they are configured in commerce-engine-config.ts.
 */
export type AvailableRecommendationsSlots = "popularViewedHome" | "ef7acff5-7b6c-4e84-9f0b-8dcaac66dca1";

/**
 * Utility type to extract the static state type for a given engine definition.
 * This ensures type safety when working with static state returned from fetchStaticState().
 */
export type AvailableStaticState<Definition extends AvailableCommerceEngineDefinitions> =
  ReturnType<(typeof engineDefinition)[Definition]["fetchStaticState"]> extends Promise<infer R> ? R : never;

/**
 * Export all controller hooks from the engine definition.
 * These hooks can be used in client components to access and interact with the Coveo engine state.
 *
 * Usage example:
 * ```tsx
 * const { state, methods } = useProductList();
 * ```
 *
 * Note: These hooks must be used within the appropriate Provider component:
 * - useProductList, useFacetGenerator, useSort, usePagination: ListingProvider or SearchProvider
 * - useSearchBox, useInstantProducts: SearchProvider
 * - useStandaloneSearchBox: StandaloneProvider
 * - useCart, useContext, useSummary: Any provider
 */
export const {
  useCart,              // Cart state and methods (add, remove, update items)
  useContext,           // Commerce context (language, country, currency, view)
  useSummary,           // Summary of search/listing results (total count, query, etc.)
  useStandaloneSearchBox, // Search box for standalone use (e.g., in header)
  useProductList,       // Product list state and methods (for listings and search results)
  useInstantProducts,   // Instant product results (for search-as-you-type)
  useSearchBox,         // Search box for search pages
  useParameterManager,  // URL parameter management (for facets, sort, pagination)
  useFacetGenerator,    // Automatic facet generation based on response
  useSort,              // Sort options and methods
  usePagination,        // Pagination state and methods
  useProductView,       // Product view tracking (for analytics)
} = engineDefinition.controllers;

/**
 * Export the recommendation controller hook for the specific slot ID.
 * This hook provides access to the recommendation state and methods for the configured slot.
 *
 * Usage example:
 * ```tsx
 * const { state, methods } = useMostPurchasedView();
 * const products = state.products;
 * ```
 *
 * Note: Must be used within a RecommendationProvider that has fetched this slot's data.
 */
export const useMostPurchasedView = engineDefinition.controllers["useEf7acff5-7b6c-4e84-9f0b-8dcaac66dca1" as keyof typeof engineDefinition.controllers];
