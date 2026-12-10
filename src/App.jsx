import { useEffect, useState } from "react";
import { useAppStore } from "./store/useAppStore";
import { useTheme } from "./hooks/useTheme";
import Header from "./components/Header";
import Hero from "./components/Hero";
import HuntView from "./views/HuntView";
import ProfileView from "./views/ProfileView";

const HEROES = {
  hunt: ["Find Your Next Opportunity", "Search, filter and apply with ease"],
  profile: ["Your CV", "Upload it once to get position ideas and better rankings"],
};

export default function App() {
  useTheme();
  const [ready, setReady] = useState(useAppStore.persist.hasHydrated());
  const [view, setView] = useState("hunt");
  useEffect(() => useAppStore.persist.onFinishHydration(() => setReady(true)), []);
  if (!ready) return <p className="boot">Loading your saved data...</p>;
  return (
    <>
      <Header view={view} onView={setView} />
      <main className="page">
        <Hero title={HEROES[view][0]} subtitle={HEROES[view][1]} />
        {view === "hunt" ? <HuntView /> : <ProfileView />}
      </main>
    </>
  );
}
