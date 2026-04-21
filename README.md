# Next.js Coveo SSR Commerce (Training Project)

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

> **Note:** This project is for training purposes and demonstrates Coveo Headless SSR Commerce implementation patterns.

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/coveo-labs/enablement_headless_ssr_commerce.git
cd enablement_headless_ssr_commerce
```

### 2. Install dependencies

```bash
npm install
```

### 3. Build the project

```bash
npm run build
```

### 4. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Available Scripts

- `npm run dev` – Start the development server.
- `npm run build` – Build the application for production.
- `npm run start` – Start the production server.
- `npm run lint` – Run ESLint.
- `npm run format` – Format code using Prettier.

## Recent Enhancements

### ✅ Completed Features

#### 1. **Recommendation Engine Implementation**
- ✅ Implemented `RecommendationProvider` in `components/providers/providers.tsx`
- ✅ Created `HomepageTopCarousel` component for displaying product recommendations
- ✅ Integrated recommendation slot `ef7acff5-7b6c-4e84-9f0b-8dcaac66dca1` on homepage
- ✅ Added `useMostPurchasedView` hook for accessing recommendation controller

#### 2. **Listing Engine Implementation**
- ✅ Implemented `ListingProvider` in `components/providers/providers.tsx`
- ✅ Created four category listing pages:
  - `/paddleboards` - Paddleboards category
  - `/surf-accessories` - Surf Accessories category
  - `/toys` - Toys category
  - `/clothing` - Clothing category
- ✅ Each listing page includes facets, sorting, pagination, and product grid

#### 3. **Configuration Updates**
- ✅ Updated Coveo credentials in `lib/commerce-engine-config.ts`:
  - Organization ID: `prhno4cs3rvgxb74acqvovicmle`
  - Tracking ID: `barca_sports_fasttrack`
  - Default context: Canada (CA) with CAD currency
- ✅ Added recommendation controller definition for slot ID

#### 4. **Navigation Enhancements**
- ✅ Added "Clothing" link to main navigation in `app/layout.tsx`
- ✅ All category pages accessible from header navigation

#### 5. **Cart Analytics Improvements**
- ✅ Updated `AddToCartButton` component to remove dependency on `useProductList`
- ✅ Improved analytics tracking to work in both listing and recommendation contexts
- ✅ Added explanatory comments about analytics behavior

### 🏗️ Architecture Overview

This implementation follows Coveo's SSR (Server-Side Rendering) architecture for commerce applications, providing optimal performance and SEO benefits.

## How Coveo Headless SSR Works

### SSR Architecture Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                         Client Request                           │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Next.js Middleware                            │
│  • Sets x-href header (current URL)                             │
│  • Creates/reads coveo_visitorId cookie                         │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Server Component (Page)                       │
│  • Calls fetchCoveoStaticState()                                │
│  • Deserializes URL parameters                                  │
│  • Passes engine definition type                                │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│              fetchCoveoStaticState() Server Action               │
│  1. Creates NextJsNavigatorContext from headers                 │
│  2. Sets navigator context provider on engine definition        │
│  3. Fetches cart items from cookies                             │
│  4. Calls engine.fetchStaticState() with initial state          │
│  5. Returns static state + navigator context                    │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                  Coveo Commerce Engine                           │
│  • Executes search/listing/recommendation query                 │
│  • Returns serialized state (products, facets, etc.)            │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Server Component (Page)                       │
│  • Receives static state                                        │
│  • Passes to Provider component                                 │
│  • Renders initial HTML with data                               │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Client Hydration                              │
│  • Provider hydrates engine with static state                   │
│  • Client components subscribe to engine state                  │
│  • User interactions trigger engine methods                     │
│  • Engine updates state, components re-render                   │
└─────────────────────────────────────────────────────────────────┘
```

### Key Components

#### 1. **Middleware (`middleware.ts`)**

The middleware runs on every request and performs two critical functions:

```typescript
// Sets the current URL in a custom header
response.headers.set("x-href", request.nextUrl.href);

// Creates or reads visitor ID cookie (1-year expiry)
response.cookies.set({
  name: "coveo_visitorId",
  value: uuidv4(),
  expires: expirationDate,
  // ...
});
```

**Why this matters:**
- The `x-href` header is used by `NextJsNavigatorContext` to determine the current page URL
- Next.js doesn't provide direct access to the full URL in server components
- The visitor ID enables consistent analytics tracking across sessions

#### 2. **Navigator Context Provider (`lib/navigator-context-provider.ts`)**

Implements Coveo's `NavigatorContext` interface to provide request context:

```typescript
class NextJsNavigatorContext implements NavigatorContext {
  get location() {
    return this.headers.get("x-href"); // From middleware
  }
  
  get clientId() {
    return cookies().get("coveo_visitorId")?.value; // From middleware
  }
  
  get referrer() {
    return this.headers.get("referer");
  }
  
  get userAgent() {
    return this.headers.get("user-agent");
  }
}
```

**Critical Pattern:**
- Must be set on the engine definition BEFORE calling `fetchStaticState()`
- Provides analytics context (visitor ID, page URL, referrer, user agent)
- Enables proper tracking of user behavior and conversions

#### 3. **Static State Fetching (`lib/fetch-coveo-static-state.ts`)**

Server action that orchestrates the SSR data fetching:

```typescript
export async function fetchCoveoStaticState(
  definition: "searchEngineDefinition" | "listingEngineDefinition" | "recommendationEngineDefinition",
  options: {
    url?: string;
    urlParameters?: CommerceSearchParameters;
    recommendationsSlots?: string[];
  }
) {
  // 1. Create navigator context from request headers
  const navigatorContext = new NextJsNavigatorContext(headers());
  
  // 2. CRITICAL: Set navigator context BEFORE fetching state
  engineDefinition[definition].setNavigatorContextProvider(() => navigatorContext);
  
  // 3. Fetch cart items for analytics
  const items = await getCartItemsWithMetadata();
  
  // 4. Fetch static state with initial state
  const staticState = await engineDefinition[definition].fetchStaticState({
    controllers: {
      parameterManager: { initialState: { parameters: urlParameters } },
      cart: { initialState: { items } },
      context: { ...defaultContext, view: { url } },
      // For recommendations: enable specific slots
      ...(definition === "recommendationEngineDefinition" && recommendationsToFetch),
    },
  });
  
  return { staticState, navigatorContext };
}
```

**Key Points:**
- Server action (runs on server only)
- Sets navigator context provider before fetching state
- Includes cart items for proper analytics tracking
- Deserializes URL parameters for facet/sort/pagination state
- Returns both static state and navigator context for hydration

#### 4. **Engine Definitions (`lib/commerce-engine.ts`)**

Four separate engine definitions for different use cases:

```typescript
const engineDefinition = defineCommerceEngine(engineConfig);

// Extracted engine definitions
const {
  listingEngineDefinition,      // For category/listing pages
  searchEngineDefinition,        // For search results pages
  recommendationEngineDefinition, // For recommendation slots
  standaloneEngineDefinition,    // For standalone components (e.g., search box in header)
} = engineDefinition;
```

**Why Multiple Engines?**
- Each engine type has different controllers and capabilities
- Listing engine: facets, product list, pagination, sort
- Search engine: search box, facets, product list, instant products
- Recommendation engine: recommendation slots with different strategies
- Standalone engine: isolated components that don't affect page state

#### 5. **Provider Pattern (`components/providers/providers.tsx`)**

Each engine definition requires its own provider built with `buildProviderWithDefinition()`:

```typescript
export const ListingProvider = buildProviderWithDefinition(listingEngineDefinition);
export const SearchProvider = buildProviderWithDefinition(searchEngineDefinition);
export const RecommendationProvider = buildProviderWithDefinition(recommendationEngineDefinition);
export const StandaloneProvider = buildProviderWithDefinition(standaloneEngineDefinition);
```

**Usage in Pages:**

```typescript
// Server Component
export default async function CategoryPage({ searchParams }) {
  const { staticState, navigatorContext } = await fetchCoveoStaticState(
    "listingEngineDefinition",
    { urlParameters: deserialize(searchParams) }
  );
  
  return (
    <ListingProvider staticState={staticState} navigatorContext={navigatorContext.marshal}>
      {/* Client components can now use listing engine hooks */}
      <FacetGenerator />
      <ProductList />
      <Pagination />
    </ListingProvider>
  );
}
```

#### 6. **Cart Implementation**

The cart uses a simplified cookie-based storage approach:

**Storage Format:**
```typescript
// Stored in httpOnly cookie (7-day expiry)
{
  "product-id-1": {
    ec_product_id: "product-id-1",
    ec_name: "Product Name",
    ec_price: 99.99,
    ec_images: ["image-url"],
    quantity: 2
  }
}
```

**Transformation for Coveo:**
```typescript
// getCartItemsWithMetadata() transforms to Coveo's CartInitialState format
[
  {
    productId: "product-id-1",
    name: "Product Name",
    price: 99.99,
    quantity: 2
  }
]
```

**Server Actions:**
- All cart operations in `lib/cart-actions.ts` use `"use server"` directive
- Functions: `addToCart()`, `removeFromCart()`, `updateQuantity()`, `getCartItems()`
- Cart state is read on every page load for analytics tracking

### Critical Non-Obvious Patterns

#### ⚠️ Navigator Context Must Be Set Before fetchStaticState()

```typescript
// ✅ CORRECT
const navigatorContext = new NextJsNavigatorContext(headers());
engineDefinition[definition].setNavigatorContextProvider(() => navigatorContext);
const staticState = await engineDefinition[definition].fetchStaticState({...});

// ❌ WRONG - Navigator context not set
const staticState = await engineDefinition[definition].fetchStaticState({...});
```

#### ⚠️ URL Must Come from x-href Header, Not Next.js Router

```typescript
// ✅ CORRECT - Reads from middleware-set header
get location() {
  return this.headers.get("x-href");
}

// ❌ WRONG - usePathname() doesn't work in server components
// and doesn't include query parameters
```

#### ⚠️ Cookie Names Must Be Exact

```typescript
// ✅ CORRECT
cookies().get("coveo_visitorId")  // Visitor ID
cookies().get("cart")              // Cart items

// ❌ WRONG - Different names won't work
cookies().get("visitorId")
cookies().get("shopping_cart")
```

#### ⚠️ Pages with Coveo State Must Force Dynamic Rendering

```typescript
// ✅ CORRECT - Prevents static generation
export const dynamic = "force-dynamic";

// ❌ WRONG - Static generation will cause stale data
// (no export statement)
```

#### ⚠️ URL Parameters Must Be Deserialized

```typescript
// ✅ CORRECT
const { deserialize } = buildParameterSerializer();
const urlParameters = deserialize(await searchParams);
await fetchCoveoStaticState("listingEngineDefinition", { urlParameters });

// ❌ WRONG - Raw searchParams won't work
await fetchCoveoStaticState("listingEngineDefinition", {
  urlParameters: searchParams
});
```

### Component Patterns

#### Using Facets

All facet types should use the `useFacetState()` hook for proper subscription management:

```typescript
import { useFacetState } from "@/components/facets/use-facet-state";

export default function MyFacet() {
  const { state, methods } = useFacetState(useFacet({ options: { field: "brand" } }));
  
  // Hook handles subscription lifecycle automatically
  // No need to manually subscribe/unsubscribe
}
```

#### Using Recommendations

```typescript
// Define recommendation slot in commerce-engine-config.ts
controllers: {
  "slot-id": defineRecommendations({
    options: { slotId: "slot-id" }
  })
}

// Export hook in commerce-engine.ts
export const useMyRecommendation = engineDefinition.controllers["useSlot-id"];

// Use in component
const { state, methods } = useMyRecommendation();
```

### Performance Considerations

1. **SSR Benefits:**
   - Initial page load includes fully rendered product data
   - SEO-friendly with complete HTML content
   - Faster perceived load time

2. **Hydration:**
   - Client-side engine hydrates with server-fetched state
   - No additional API calls needed on initial load
   - Subsequent interactions use client-side engine

3. **Caching:**
   - Static state can be cached at CDN level
   - Visitor ID cookie enables personalization
   - Cart state persists across sessions

## Project Structure

```
├── app/                          # Next.js App Router pages
│   ├── layout.tsx               # Root layout with navigation
│   ├── page.tsx                 # Homepage with recommendations
│   ├── search/                  # Search results page
│   ├── cart/                    # Shopping cart page
│   ├── product/                 # Product detail page
│   ├── paddleboards/            # Category listing page
│   ├── surf-accessories/        # Category listing page
│   ├── toys/                    # Category listing page
│   └── clothing/                # Category listing page
├── components/
│   ├── facets/                  # Facet components (regular, numeric, category)
│   ├── providers/               # Engine providers and cart provider
│   ├── recommendations/         # Recommendation components
│   ├── cart/                    # Cart-related components
│   └── [other components]       # Product list, search box, pagination, etc.
├── lib/
│   ├── commerce-engine.ts       # Engine definitions and hooks
│   ├── commerce-engine-config.ts # Coveo configuration
│   ├── fetch-coveo-static-state.ts # SSR data fetching
│   ├── navigator-context-provider.ts # Navigator context implementation
│   └── cart-actions.ts          # Server actions for cart operations
└── middleware.ts                # Sets x-href header and visitor ID cookie
```

## Tasks / TODOs

### ✅ Completed
- [x] Replace placeholder values in `lib/commerce-engine-config.ts` with real credentials
- [x] Implement the recommendations engine definition and provider
- [x] Add a recommendation carousel to the homepage
- [x] Implement the listing engine definition and provider
- [x] Create category listing pages (paddleboards, surf-accessories, toys, clothing)

### 🔄 Optional Enhancements
- [ ] Add product detail page with related recommendations
- [ ] Implement search suggestions/autocomplete
- [ ] Add more recommendation slots (cart page, product page)
- [ ] Implement user authentication and personalization
- [ ] Add A/B testing capabilities
- [ ] Implement advanced analytics tracking

## Learn More

- [Coveo Headless Documentation](https://docs.coveo.com/en/headless/latest/)
- [Coveo Commerce Solutions](https://docs.coveo.com/en/headless/latest/usage/commerce/)
- [Next.js Documentation](https://nextjs.org/docs)
- [Next.js App Router](https://nextjs.org/docs/app)

## License

This project is for training purposes only.
