import { useState } from "react";
import { CalendarClock, ChevronDown, ChevronUp, Droplets, Loader2, Plus, Sprout } from "lucide-react";
import { saveMyPlant } from "../api.js";
import CareProfileCard from "./CareProfileCard.jsx";

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

function getWateringStatus(nextWateringDate) {
  const today = new Date(`${todayIsoDate()}T00:00:00Z`);
  const next = new Date(`${nextWateringDate}T00:00:00Z`);
  const diffDays = Math.round((next - today) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    const days = Math.abs(diffDays);
    return {
      text: `Overdue by ${days} ${days === 1 ? "day" : "days"}`,
      style: "border-[#e6bcbc] bg-danger-bg text-danger"
    };
  }
  if (diffDays === 0) {
    return {
      text: "Water today",
      style: "border-[#e3c898] bg-warning-bg text-warning"
    };
  }
  return {
    text: `Due in ${diffDays} ${diffDays === 1 ? "day" : "days"}`,
    style: "border-[#c3dccd] bg-forest-tint text-forest-active"
  };
}

export default function MyPlantsView({ plants, loading, error, onRefresh }) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [scientificName, setScientificName] = useState("Monstera deliciosa");
  const [nickname, setNickname] = useState("");
  const [lastWateredDate, setLastWateredDate] = useState(todayIsoDate());
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [expandedId, setExpandedId] = useState(null);

  async function handleAddPlant(e) {
    e.preventDefault();
    if (!scientificName.trim()) {
      setFormError("Scientific name is required.");
      return;
    }

    setSubmitting(true);
    setFormError("");
    try {
      await saveMyPlant({
        scientific_name: scientificName.trim(),
        nickname: nickname.trim() || undefined,
        last_watered_date: lastWateredDate,
        notes: notes.trim() || undefined
      });
      setNickname("");
      setNotes("");
      setShowAddForm(false);
      await onRefresh?.();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-medium text-ink-muted tabular-nums">
          {plants.length} {plants.length === 1 ? "plant" : "plants"} tracked in SQLite
        </p>
        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="btn-primary"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {showAddForm ? "Close form" : "Add plant"}
        </button>
      </div>

      {showAddForm ? (
        <form onSubmit={handleAddPlant} className="panel p-5 space-y-4">
          <h2 className="text-lg font-bold text-ink">Add plant to collection</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="my-plant-species" className="block text-sm font-semibold text-ink">
                Scientific name
              </label>
              <input
                id="my-plant-species"
                type="text"
                value={scientificName}
                onChange={(e) => setScientificName(e.target.value)}
                placeholder="e.g. Monstera deliciosa"
                className="input-field mt-1"
                required
              />
            </div>
            <div>
              <label htmlFor="my-plant-nickname" className="block text-sm font-semibold text-ink">
                Nickname
              </label>
              <input
                id="my-plant-nickname"
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="Desk Monstera"
                className="input-field mt-1"
              />
            </div>
            <div>
              <label htmlFor="my-plant-watered" className="block text-sm font-semibold text-ink">
                Last watered date
              </label>
              <input
                id="my-plant-watered"
                type="date"
                value={lastWateredDate}
                onChange={(e) => setLastWateredDate(e.target.value)}
                className="input-field mt-1 tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="my-plant-notes" className="block text-sm font-semibold text-ink">
                Notes (optional)
              </label>
              <input
                id="my-plant-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="East window shelf"
                className="input-field mt-1"
              />
            </div>
          </div>

          {formError ? (
            <p className="text-sm font-medium text-danger" role="alert">
              {formError}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Saving...
                </>
              ) : (
                "Save plant"
              )}
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      {error ? (
        <div
          className="rounded-md border border-[#e6bcbc] bg-danger-bg px-4 py-3 text-sm font-medium text-danger"
          role="alert"
        >
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="panel-muted flex items-center gap-2 p-6 text-sm text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin text-forest" aria-hidden="true" />
          Loading your saved plants...
        </div>
      ) : plants.length === 0 ? (
        <div className="panel-muted p-6">
          <div className="flex items-center gap-2 text-ink">
            <Sprout className="h-5 w-5 text-forest" aria-hidden="true" />
            <h2 className="text-lg font-bold">No plants saved yet</h2>
          </div>
          <p className="mt-2 text-sm text-ink-muted">
            Identify a plant photo, save one from Care search, or click Add plant above to start
            tracking watering schedules.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {plants.map((plant) => {
            const status = getWateringStatus(plant.next_watering_date);
            const isExpanded = expandedId === plant.id;
            return (
              <article key={plant.id} className="panel p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold text-ink">{plant.nickname}</h2>
                    <p className="text-sm italic text-ink-muted">
                      {plant.scientific_name}
                      {plant.common_name ? ` (${plant.common_name})` : ""}
                    </p>
                  </div>

                  <span
                    className={`rounded-md border px-2.5 py-1 text-xs font-semibold tabular-nums ${status.style}`}
                  >
                    {status.text}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 border-t border-border pt-3 text-sm sm:grid-cols-3">
                  <div className="flex items-center gap-2 text-ink-muted">
                    <CalendarClock className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
                    <span>
                      Next watering:{" "}
                      <strong className="font-semibold text-ink tabular-nums">
                        {plant.next_watering_date}
                      </strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-ink-muted">
                    <Droplets className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
                    <span>
                      Every{" "}
                      <strong className="font-semibold text-ink tabular-nums">
                        {plant.watering_interval_days}
                      </strong>{" "}
                      days
                    </span>
                  </div>
                  <div className="text-ink-muted tabular-nums">
                    Last watered: <strong className="font-semibold text-ink">{plant.last_watered_date}</strong>
                  </div>
                </div>

                {plant.notes ? (
                  <p className="mt-2.5 text-sm text-ink-muted">Notes: {plant.notes}</p>
                ) : null}

                <div className="mt-4 border-t border-border pt-3">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : plant.id)}
                    className="btn-secondary min-h-10 text-sm"
                  >
                    {isExpanded ? (
                      <>
                        <ChevronUp className="h-4 w-4" aria-hidden="true" />
                        Hide care guide
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                        View care guide
                      </>
                    )}
                  </button>
                </div>

                {isExpanded && plant.care_profile ? (
                  <div className="mt-4">
                    <CareProfileCard profile={plant.care_profile} />
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
