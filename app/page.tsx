import { fetchCoveoStaticState } from "@/lib/fetch-coveo-static-state";
import { RecommendationProvider } from "@/components/providers/providers";
import HomepageTopCarousel from "@/components/recommendations/homepage-top-carousel";

export default async function Home() {
  const { staticState, navigatorContext } = await fetchCoveoStaticState("recommendationEngineDefinition", {
    recommendationsSlots: ["ef7acff5-7b6c-4e84-9f0b-8dcaac66dca1"],
  });

  return (
    <RecommendationProvider staticState={staticState} navigatorContext={navigatorContext.marshal}>
      <div>
        <h2 className="text-2xl font-bold p-4">Welcome to our commerce store</h2>
        <HomepageTopCarousel />
      </div>
    </RecommendationProvider>
  );
}

export const dynamic = "force-dynamic";

// Made with Bob
