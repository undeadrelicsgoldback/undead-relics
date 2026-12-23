import { getPublicStoreData } from "@/lib/store";
import { getGoldbackRate } from "@/lib/goldback-rate";
import { StorefrontClient } from "@/components/StorefrontClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [initialData, initialRate] = await Promise.all([
    getPublicStoreData(),
    getGoldbackRate(),
  ]);
  return (
    <StorefrontClient initialData={initialData} initialRate={initialRate} />
  );
}
