"use client";

import { useMostPurchasedView } from "@/lib/commerce-engine";
import { Product, RecommendationsState, Recommendations } from "@coveo/headless-react/ssr-commerce";
import ProductButtonWithImage from "../product-button-with-image";

export default function HomepageTopCarousel() {
  try {
    const { state, methods } = useMostPurchasedView();
    
    // Type guard to check if state has products
    const recommendationState = state as RecommendationsState;
    const recommendationMethods = methods as Omit<Recommendations, "state" | "subscribe">;
    
    if (!recommendationState.products || recommendationState.products.length === 0) {
      return (
        <div className="p-4">
          <p className="text-gray-500">No recommendations available at the moment.</p>
        </div>
      );
    }

    return (
      <div className="container mx-auto px-4 py-8">
        <h3 className="text-2xl font-bold mb-6">{recommendationState.headline || "You might also like"}</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {recommendationState.products.map((product: Product) => (
            <ProductButtonWithImage key={product.permanentid} product={product} methods={recommendationMethods} />
          ))}
        </div>
      </div>
    );
  } catch (error) {
    console.error("Error rendering recommendations:", error);
    return (
      <div className="p-4">
        <p className="text-red-500">Error loading recommendations</p>
      </div>
    );
  }
}

// Made with Bob
