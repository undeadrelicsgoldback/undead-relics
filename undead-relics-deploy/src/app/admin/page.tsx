import { isAdminAuthenticated } from "@/lib/auth";
import { getStoreData } from "@/lib/store";
import { getAnalytics } from "@/lib/analytics";
import { getGoldbackRate } from "@/lib/goldback-rate";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const authenticated = await isAdminAuthenticated();
  const [data, analytics, rate] = authenticated
    ? await Promise.all([getStoreData(), getAnalytics(), getGoldbackRate()])
    : [null, null, null];

  return (
    <AdminDashboardClient
      initialAuthenticated={authenticated}
      initialData={data}
      initialAnalytics={analytics}
      initialRate={rate}
    />
  );
}
