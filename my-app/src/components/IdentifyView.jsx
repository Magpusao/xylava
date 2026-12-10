import { useState } from "react";
import { BookmarkCheck, BookmarkPlus, Loader2, ScanSearch } from "lucide-react";
import { identifyPlant, saveMyPlant } from "../api.js";
import CareProfileCard from "./CareProfileCard.jsx";
import ImageDropzone from "./ImageDropzone.jsx";

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

export default function IdentifyView({ onPlantSaved }) {
  const [file, setFile] = useState(null);
  const [organs, setOrgans] = useState("auto");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const [nickname, setNickname] = useState("");
  const [lastWateredDate, setLastWateredDate] = useState(todayIsoDate());
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [savedPlant, setSavedPlant] = useState(null);

  async function handleIdentify(e) {
    e.preventDefault();
    if (!file) {
      setError("Please select a JPEG or PNG photo first.");
      return;
    }

    setLoading(true);
    setError("");
    setSavedPlant(null);
    setSaveError("");

    try {
      const data = await identifyPlant(file, organs);
      setResult(data);
      const defaultName =
        data.care_profile?.common_names?.[0] ||
        data.top_match?.common_names?.[0] ||
        data.top_match?.scientific_name ||
        "";
      setNickname(defaultName);
    } catch (err) {
      setError(err.message);
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveToCollection(e) {
    e.preventDefault();
    if (!result?.top_match) return;

    setSaving(true);
    setSaveError("");
    try {
      const scientificName =
        result.care_profile_source === "local_database"
          ? result.care_profile.scientific_name
          : result.top_match.scientific_name;

      const data = await saveMyPlant({
        scientific_name: scientificName,
        common_name: result.top_match.common_names?.[0] || null,
        nickname: nickname.trim() || result.top_match.scientific_name,
        watering_interval_days: result.care_profile?.watering?.interval_days || 7,
        last_watered_date: lastWateredDate
      });
      setSavedPlant(data.plant);
      onPlantSaved?.();
    } catch (err) {
      setSaveError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <section className="lg:col-span-5">
        <form onSubmit={handleIdentify} className="panel space-y-4 p-5">
          <ImageDropzone
            file={file}
            onFileChange={(nextFile) => {
              setFile(nextFile);
              setError("");
            }}
            label="Leaf or flower photo"
            hint="JPEG or PNG up to 10 MB. Clear close-ups give higher Pl@ntNet confidence."
          />

          <div>
            <label htmlFor="plant-organ" className="block text-sm font-semibold text-ink">
              Visible plant part
            </label>
            <select
              id="plant-organ"
              value={organs}
              onChange={(e) => setOrgans(e.target.value)}
              className="input-field mt-1.5"
            >
              <option value="auto">Auto detect</option>
              <option value="leaf">Leaf</option>
              <option value="flower">Flower</option>
              <option value="fruit">Fruit</option>
              <option value="bark">Bark</option>
            </select>
          </div>

          {error ? (
            <div
              className="rounded-md border border-[#e6bcbc] bg-danger-bg px-3.5 py-2.5 text-sm font-medium text-danger"
              role="alert"
            >
              {error}
            </div>
          ) : null}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Identifying species...
              </>
            ) : (
              <>
                <ScanSearch className="h-4 w-4" aria-hidden="true" />
                Identify plant
              </>
            )}
          </button>
        </form>
      </section>

      <section className="lg:col-span-7 space-y-4">
        {!result ? (
          <div className="panel-muted p-6">
            <h2 className="text-lg font-bold text-ink">How species identification works</h2>
            <p className="mt-2 text-sm text-ink-muted">
              Your photo is sent through the Xylava backend to Pl@ntNet. The top scientific match
              is automatically paired with watering, light, soil, and toxicity guidance from the
              local care database.
            </p>
          </div>
        ) : (
          <>
            <div className="panel p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-forest">Top Pl@ntNet match</p>
                  <h2 className="mt-0.5 text-2xl font-bold text-ink">
                    {result.top_match.common_names?.[0] || result.top_match.scientific_name}
                  </h2>
                  <p className="text-sm italic text-ink-muted">
                    {result.top_match.scientific_name}
                    {result.top_match.family ? ` (${result.top_match.family})` : ""}
                  </p>
                </div>
                <div className="rounded-md border border-[#c3dccd] bg-forest-tint px-3 py-1.5 text-right">
                  <span className="block text-xs font-medium text-forest-active">Confidence</span>
                  <span className="text-lg font-bold text-forest-active tabular-nums">
                    {Math.round((result.top_match.confidence || 0) * 100)}%
                  </span>
                </div>
              </div>

              {result.candidates?.length > 1 ? (
                <div className="mt-4 border-t border-border pt-3">
                  <p className="text-xs font-semibold text-ink-muted">Other candidates</p>
                  <ul className="mt-2 space-y-1.5 text-sm">
                    {result.candidates.slice(1).map((candidate, idx) => (
                      <li key={idx} className="flex items-center justify-between gap-2 text-ink-muted">
                        <span className="truncate">
                          <span className="italic text-ink">{candidate.scientific_name}</span>
                          {candidate.common_names?.[0] ? ` (${candidate.common_names[0]})` : ""}
                        </span>
                        <span className="shrink-0 font-semibold tabular-nums text-ink">
                          {Math.round((candidate.confidence || 0) * 100)}%
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {result.remaining_requests !== null && result.remaining_requests !== undefined ? (
                <p className="mt-3 text-xs text-ink-muted tabular-nums">
                  Pl@ntNet daily quota remaining: {result.remaining_requests}
                </p>
              ) : null}
            </div>

            <form onSubmit={handleSaveToCollection} className="panel-muted p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <label htmlFor="save-nickname" className="block text-sm font-semibold text-ink">
                    Plant nickname
                  </label>
                  <input
                    id="save-nickname"
                    type="text"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="Living room monstera"
                    className="input-field mt-1"
                  />
                </div>
                <div className="sm:w-44">
                  <label htmlFor="save-last-watered" className="block text-sm font-semibold text-ink">
                    Last watered
                  </label>
                  <input
                    id="save-last-watered"
                    type="date"
                    value={lastWateredDate}
                    onChange={(e) => setLastWateredDate(e.target.value)}
                    className="input-field mt-1 tabular-nums"
                  />
                </div>
                <button
                  type="submit"
                  disabled={saving || Boolean(savedPlant)}
                  className="btn-primary shrink-0"
                >
                  {savedPlant ? (
                    <>
                      <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                      Saved
                    </>
                  ) : saving ? (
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
              </div>
              {saveError ? (
                <p className="mt-2 text-sm font-medium text-danger" role="alert">
                  {saveError}
                </p>
              ) : null}
              {savedPlant ? (
                <p className="mt-2 text-sm font-medium text-forest-active tabular-nums">
                  Saved "{savedPlant.nickname}". Next watering date: {savedPlant.next_watering_date}.
                </p>
              ) : null}
            </form>

            <CareProfileCard profile={result.care_profile} />
          </>
        )}
      </section>
    </div>
  );
}
