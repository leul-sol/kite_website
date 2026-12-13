"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import DashboardAnalytics from "@/components/Dashboard/DashboardAnalytics";
import DashboardOverview from "@/components/Dashboard/DashboardOverview";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useT } from "@/i18n/I18nProvider";

function DashboardTabs() {
  const { t } = useT();
  const search = useSearchParams();
  const activeTab = search.get("tab") === "analytics" ? "analytics" : "overview";

  function selectTab(tab: string) {
    if (tab === activeTab) return;

    const url = new URL(window.location.href);
    if (tab === "analytics") url.searchParams.set("tab", "analytics");
    else url.searchParams.delete("tab");
    window.history.pushState(null, "", url);
  }

  return (
    <Tabs value={activeTab} onValueChange={selectTab} activationMode="manual" className="gap-5">
      <TabsList aria-label={t("nav.dashboard")}>
        <TabsTrigger value="overview">{t("dash.title")}</TabsTrigger>
        <TabsTrigger value="analytics">{t("nav.analytics")}</TabsTrigger>
      </TabsList>
      <TabsContent value="overview"><DashboardOverview /></TabsContent>
      <TabsContent value="analytics"><DashboardAnalytics /></TabsContent>
    </Tabs>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<Skeleton className="h-9 w-44" />}>
      <DashboardTabs />
    </Suspense>
  );
}
