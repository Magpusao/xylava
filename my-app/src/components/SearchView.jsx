import { useState } from "react";
import { BookmarkCheck, BookmarkPlus, Loader2, Search } from "lucide-react";
import { saveMyPlant, searchPlants } from "../api.js";
import CareProfileCard from "./CareProfileCard.jsx";

const QUICK_PICKS = [
  "Monstera",
  "Golden Pothos",
  "Snake Plant",
  "Fiddle-Leaf Fig",
  "Peace Lily"
];

export default function SearchView({ onPlantSaved }) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searchResult, setSearchResult] = useState(null);
  const [savingId, setSavingId] = useState("");
  const [savedIds, setSavedIds] = useState({});

  async function runSearch(term) {
    const trimmed = term.trim();
    if (!trimmed) {
      setError("Enter a common or scientific plant name to search.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const data = await searchPlants(trimmed);
      setSearchResult(data);
    } catch (err) {
      setError(err.message);
      setSearchResult(null);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    runSearch(query);
  }

  async function handleQuickSave(plant) {
    setSavingId(plant.id);
    setError("");
    try {
      await saveMyPlant({
        scientific_name: plant.scientific_name,
        common_name: plant.common_names?.[0] || null,
        nickname: plant.common_names?.[0] || plant.scientific_name
      });
      setSavedIds((prev) => ({ ...prev, [plant.id]: true }));
      onPlantSaved?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingId("");
    }
  }

  return (
    <div className="space-y-6">
      <section className="panel p-5">
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
          <div className="flex-1">
            <label htmlFor="care-search-input" className="sr-only">
              Search plants by common or scientific name
            </label>
            <input
              id="care-search-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by common or scientific name (e.g. Monstera, Snake Plant)"
              className="input-field"
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary shrink-0">
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Searching...
              </>
            ) : (
              <>
                <Search className="h-4 w-4" aria-hidden="true" />
                Search care guide
              </>
            )}
          </button>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-ink-muted">Seeded species:</span>
          {QUICK_PICKS.map((pick) => (
            <button
              key={pick}
              type="button"
              onClick={() => {
                setQuery(pick);
                runSearch(pick);
              }}
              className="btn-secondary min-h-9 px-3 py-1 text-xs"
            >
              {pick}
            </button>
          ))}
        </div>

        {error ? (
          <div
            className="mt-3 rounded-md border border-[#e6bcbc] bg-danger-bg px-3.5 py-2.5 text-sm font-medium text-danger"
            role="alert"
          >
            {error}
          </div>
        ) : null}
      </section>

      {!searchResult ? (
        <div className="panel-muted p-6">
          <h2 className="text-lg font-bold text-ink">Browse local care profiles</h2>
          <p className="mt-1.5 text-sm text-ink-muted">
            Search the local plant database or pick one of the seeded houseplants above to inspect
            watering intervals, sunlight needs, soil mix, toxicity, and common symptoms.
          </p>
        </div>
      ) : searchResult.count === 0 ? (
        <div className="panel-muted p-6">
          <h2 className="text-lg font-bold text-ink">No matching plants found</h2>
          <p className="mt-1.5 text-sm text-ink-muted">
            No species matched "{searchResult.query}". Try a broader term or use Identify to look
            up an unknown plant via Pl@ntNet.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm font-medium text-ink-muted tabular-nums">
            Showing {searchResult.count} {searchResult.count === 1 ? "result" : "results"} for "
            {searchResult.query}"
          </p>
          <div className="space-y-4">
            {searchResult.results.map((plant) => {
              const isSaved = Boolean(savedIds[plant.id]);
              const isSaving = savingId === plant.id;
              return (
                <CareProfileCard
                  key={plant.id}
                  profile={plant}
                  actionSlot={
                    <button
                      type="button"
                      disabled={isSaved || isSaving}
                      onClick={() => handleQuickSave(plant)}
                      className={isSaved ? "btn-secondary" : "btn-primary"}
                    >
                      {isSaved ? (
                        <>
                          <BookmarkCheck className="h-4 w-4 text-forest" aria-hidden="true" />
                          Saved to my plants
                        </>
                      ) : isSaving ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
                          Save to my plants
                        </>
                      )}
                    </button>
                  }
                />
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
