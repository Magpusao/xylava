import { useCallback, useEffect, useState } from "react";
import { Bookmark, Leaf, Menu, ScanSearch, Search, Stethoscope, X } from "lucide-react";
import { getHealth, getMyPlants } from "./api.js";
import DiagnoseView from "./components/DiagnoseView.jsx";
import IdentifyView from "./components/IdentifyView.jsx";
import MyPlantsView from "./components/MyPlantsView.jsx";
import SearchView from "./components/SearchView.jsx";

const TABS = [
  {
    id: "identify",
    label: "Identify",
    heading: "Identify a plant from a photo",
    subtitle: "Upload a leaf or flower photo to match the species with Pl@ntNet and pull its care guide.",
    icon: ScanSearch
  },
  {
    id: "diagnose",
    label: "Diagnose",
    heading: "Diagnose leaf symptoms",
    subtitle: "Check a stressed leaf for pests or disease and get step-by-step recovery instructions.",
    icon: Stethoscope
  },
  {
    id: "search",
    label: "Care search",
    heading: "Search plant care profiles",
    subtitle: "Look up watering schedules, sunlight levels, soil mixes, toxicity, and common fixes.",
    icon: Search
  },
  {
    id: "collection",
    label: "My plants",
    heading: "My plant collection",
    subtitle: "Track your saved plants and upcoming watering dates stored in your local SQLite database.",
    icon: Bookmark
  }
];

export default function App() {
  const [activeTab, setActiveTab] = useState("identify");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [health, setHealth] = useState(null);
  const [backendOffline, setBackendOffline] = useState(false);

  const [myPlants, setMyPlants] = useState([]);
  const [plantsLoading, setPlantsLoading] = useState(true);
  const [plantsError, setPlantsError] = useState("");

  const loadHealthAndPlants = useCallback(async () => {
    setPlantsLoading(true);
    try {
      const [healthData, plantsData] = await Promise.all([getHealth(), getMyPlants()]);
      setHealth(healthData);
      setBackendOffline(false);
      setMyPlants(plantsData.plants || []);
      setPlantsError("");
    } catch (err) {
      setBackendOffline(true);
      setPlantsError(err.message);
    } finally {
      setPlantsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([getHealth(), getMyPlants()])
      .then(([healthData, plantsData]) => {
        if (!active) return;
        setHealth(healthData);
        setBackendOffline(false);
        setMyPlants(plantsData.plants || []);
        setPlantsError("");
      })
      .catch((err) => {
        if (!active) return;
        setBackendOffline(true);
        setPlantsError(err.message);
      })
      .finally(() => {
        if (active) setPlantsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const currentTab = TABS.find((t) => t.id === activeTab) || TABS[0];

  function selectTab(tabId) {
    setActiveTab(tabId);
    setMobileMenuOpen(false);
  }

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="sticky top-0 z-20 border-b border-border bg-paper">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-md border border-[#c3dccd] bg-forest-tint text-forest">
              <Leaf className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <span className="font-display text-lg font-bold tracking-tight text-ink">
                Xylava
              </span>
              <span className="ml-2 hidden text-xs font-medium text-ink-muted sm:inline">
                {backendOffline
                  ? "Backend offline"
                  : health
                    ? `API ready (${health.disease_model_mode})`
                    : "Connecting..."}
              </span>
            </div>
          </div>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => selectTab(tab.id)}
                  className={`nav-tab ${isActive ? "nav-tab-active" : ""}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{tab.label}</span>
                  {tab.id === "collection" ? (
                    <span className="rounded-sm bg-surface px-1.5 py-0.5 text-xs font-bold text-ink tabular-nums">
                      {myPlants.length}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle navigation menu"
            className="btn-secondary md:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>

        {mobileMenuOpen ? (
          <nav
            className="border-t border-border bg-paper px-4 py-3 md:hidden"
            aria-label="Mobile navigation"
          >
            <div className="flex flex-col gap-1.5">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => selectTab(tab.id)}
                    className={`nav-tab w-full justify-between ${isActive ? "nav-tab-active" : ""}`}
                  >
                    <span className="flex items-center gap-2">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {tab.label}
                    </span>
                    {tab.id === "collection" ? (
                      <span className="rounded-sm bg-surface px-1.5 py-0.5 text-xs font-bold text-ink tabular-nums">
                        {myPlants.length}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </nav>
        ) : null}
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {backendOffline ? (
          <div
            className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#e6bcbc] bg-danger-bg px-4 py-3 text-sm text-danger"
            role="alert"
          >
            <span>
              Backend server is not reachable on port 8000. Run{" "}
              <code className="rounded bg-paper px-1.5 py-0.5 font-mono text-xs text-ink">
                npm run dev --prefix backend
              </code>{" "}
              and retry.
            </span>
            <button type="button" onClick={loadHealthAndPlants} className="btn-secondary text-sm">
              Retry connection
            </button>
          </div>
        ) : null}

        <div className="mb-6 border-b border-border pb-5">
          <h1 className="text-2xl font-bold text-ink sm:text-3xl">{currentTab.heading}</h1>
          <p className="mt-1.5 text-base text-ink-muted">{currentTab.subtitle}</p>
        </div>

        {activeTab === "identify" ? (
          <IdentifyView onPlantSaved={loadHealthAndPlants} />
        ) : null}

        {activeTab === "diagnose" ? (
          <DiagnoseView diseaseMode={health?.disease_model_mode || "mock"} />
        ) : null}

        {activeTab === "search" ? (
          <SearchView onPlantSaved={loadHealthAndPlants} />
        ) : null}

        {activeTab === "collection" ? (
          <MyPlantsView
            plants={myPlants}
            loading={plantsLoading}
            error={plantsError}
            onRefresh={loadHealthAndPlants}
          />
        ) : null}
      </main>
    </div>
  );
}
