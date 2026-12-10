import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Header from "../shared/components/Header/Header";
import Hero from "../shared/components/Hero/Hero";
import RightDrawer from "../shared/components/RightDrawer/RightDrawer";
import ThemeToggle from "../shared/components/ThemeToggle/ThemeToggle";
import ApifyConfig from "../modules/search/components/ApifyConfig/ApifyConfig";
import OfflineCard from "../modules/search/components/OfflineCard/OfflineCard";
import { useCvStore } from "../modules/cv/cvStore";
import { useSearchStore } from "../modules/search/searchStore";
import "./Layout.scss";

const HEROES = {
  "/search": ["Find Your Next Opportunity", "Search, filter and apply with ease"],
  "/search/results": ["Search Results", "Review ranked postings and export to Excel"],
  "/cv": ["Your CV", "Upload it once to get position ideas and better rankings"],
};

export default function Layout() {
  const { pathname } = useLocation();
  const [cvReady, setCvReady] = useState(useCvStore.persist.hasHydrated());
  const [searchReady, setSearchReady] = useState(useSearchStore.persist.hasHydrated());
  const [drawerOpen, setDrawerOpen] = useState(false);

  const profileName = useCvStore(
    (s) => s.cv?.edits?.personal?.fullName || s.cv?.sections?.personal?.fullName || (s.cv?.scratch ? "" : s.cv?.name) || ""
  );
  const initial = profileName?.[0]?.toUpperCase() || "J";
  const results = useSearchStore((s) => s.results);
  const resultsCount = results ? results.home.length + results.remote.length + results.visa.length : 0;

  useEffect(() => {
    const unsubCv = useCvStore.persist.onFinishHydration(() => setCvReady(true));
    const unsubSearch = useSearchStore.persist.onFinishHydration(() => setSearchReady(true));
    return () => {
      unsubCv();
      unsubSearch();
    };
  }, []);

  if (!cvReady || !searchReady) {
    return <p className="boot">Loading your saved data...</p>;
  }

  const [title, subtitle] = HEROES[pathname] || HEROES["/search"];

  return (
    <>
      <Header
        initial={initial}
        resultsCount={resultsCount}
        drawerOpen={drawerOpen}
        onOpenDrawer={() => setDrawerOpen(true)}
      />
      <main className="page">
        <Hero title={title} subtitle={subtitle} />
        <Outlet context={{ openDrawer: () => setDrawerOpen(true) }} />
      </main>
      <RightDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={profileName || "Settings & Tools"}
        subtitle="Theme, Apify & offline tools"
        initial={initial}
      >
        <ThemeToggle />
        <ApifyConfig />
        <OfflineCard onDone={() => setDrawerOpen(false)} />
      </RightDrawer>
    </>
  );
}
