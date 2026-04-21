// lib/commerce-engine-config.ts
import {
  CommerceEngineDefinitionOptions,
  defineProductList,
  defineCart,
  defineSearchBox,
  defineContext,
  defineSummary,
  defineStandaloneSearchBox,
  defineInstantProducts,
  defineParameterManager,
  defineFacetGenerator,
  defineSort,
  definePagination,
  defineProductView,
  defineRecommendations,
  ContextState,
} from "@coveo/headless-react/ssr-commerce";

export const defaultContext: {
  language: string;
  country: string;
  currency: ContextState["currency"];
} = {
  language: "en",
  country: "CA",
  currency: "CAD",
};

export default {
  configuration: {
    organizationId: "prhno4cs3rvgxb74acqvovicmle",
    accessToken: "xx48e78379-f3c6-414c-9e75-2918c52c0317",
    context: {
      ...defaultContext,
      view: {
        url: "https://sports.barca.group",
      },
    },
    analytics: {
      trackingId: "barca_sports_fasttrack",
    },
  },
  controllers: {
    cart: defineCart(),
    context: defineContext(),
    summary: defineSummary(),
    productList: defineProductList(),
    searchBox: defineSearchBox(),
    standaloneSearchBox: defineStandaloneSearchBox({
      options: { redirectionUrl: "/search" },
    }),
    instantProducts: defineInstantProducts(),
    parameterManager: defineParameterManager(),
    facetGenerator: defineFacetGenerator(),
    sort: defineSort(),
    pagination: definePagination(),
    productView: defineProductView(),
    "ef7acff5-7b6c-4e84-9f0b-8dcaac66dca1": defineRecommendations({
      options: { slotId: "ef7acff5-7b6c-4e84-9f0b-8dcaac66dca1" },
    }),
  },
} satisfies CommerceEngineDefinitionOptions;
