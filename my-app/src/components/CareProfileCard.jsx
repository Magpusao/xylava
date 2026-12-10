import { Droplets, ShieldAlert, Sun, Thermometer, Wind } from "lucide-react";

export default function CareProfileCard({ profile, actionSlot = null }) {
  if (!profile) return null;

  const primaryCommon = profile.common_names?.[0];
  const otherCommon = profile.common_names?.slice(1) || [];

  return (
    <article className="panel p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div className="min-w-0 flex-1">
          <h3 className="text-xl font-bold text-ink">
            {primaryCommon || profile.scientific_name}
          </h3>
          <p className="mt-0.5 text-sm italic text-ink-muted">
            {profile.scientific_name}
            {profile.family ? ` (${profile.family})` : ""}
          </p>
          {otherCommon.length > 0 ? (
            <p className="mt-1 text-sm text-ink-muted">
              Also known as: {otherCommon.join(", ")}
            </p>
          ) : null}
        </div>
        {actionSlot ? <div className="shrink-0">{actionSlot}</div> : null}
      </div>

      {profile.is_fallback ? (
        <div className="mt-4 rounded-md border border-[#e3c898] bg-warning-bg px-3.5 py-2.5 text-sm text-warning">
          {profile.note ||
            "This species is not in the local care database yet. Showing baseline indoor care guidance."}
        </div>
      ) : null}

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="panel-muted p-3.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Droplets className="h-4 w-4 text-forest" aria-hidden="true" />
            Watering
          </div>
          <p className="mt-1 text-sm font-semibold text-forest tabular-nums">
            {profile.watering?.frequency}
          </p>
          <p className="mt-1 text-sm text-ink-muted">{profile.watering?.instructions}</p>
        </div>

        <div className="panel-muted p-3.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Sun className="h-4 w-4 text-forest" aria-hidden="true" />
            Sunlight
          </div>
          <p className="mt-1 text-sm font-semibold text-ink">{profile.sunlight?.level}</p>
          <p className="mt-1 text-sm text-ink-muted">{profile.sunlight?.details}</p>
        </div>
      </div>

      <dl className="mt-4 divide-y divide-border border-t border-border text-sm">
        <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3 sm:gap-3">
          <dt className="font-semibold text-ink">Soil mix</dt>
          <dd className="text-ink-muted sm:col-span-2">{profile.soil_mix}</dd>
        </div>
        <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3 sm:gap-3">
          <dt className="flex items-center gap-1.5 font-semibold text-ink">
            <Wind className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
            Humidity
          </dt>
          <dd className="text-ink-muted tabular-nums sm:col-span-2">{profile.humidity}</dd>
        </div>
        <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3 sm:gap-3">
          <dt className="flex items-center gap-1.5 font-semibold text-ink">
            <Thermometer className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
            Temperature
          </dt>
          <dd className="text-ink-muted tabular-nums sm:col-span-2">{profile.temperature_c} °C</dd>
        </div>
        <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3 sm:gap-3">
          <dt className="flex items-center gap-1.5 font-semibold text-ink">
            <ShieldAlert className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
            Toxicity
          </dt>
          <dd className="text-ink-muted sm:col-span-2">
            Pets: {profile.toxicity?.pets}. Humans: {profile.toxicity?.humans}.
          </dd>
        </div>
      </dl>

      {profile.common_issues?.length > 0 ? (
        <div className="mt-4 border-t border-border pt-4">
          <h4 className="font-sans text-sm font-bold text-ink">Common issues</h4>
          <ul className="mt-2.5 space-y-2.5">
            {profile.common_issues.map((issue, idx) => (
              <li key={idx} className="rounded-md border border-border bg-surface p-3 text-sm">
                <p className="font-semibold text-ink">{issue.symptom}</p>
                <p className="mt-0.5 text-ink-muted">Cause: {issue.likely_cause}</p>
                <p className="mt-0.5 text-forest-active">Fix: {issue.fix}</p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </article>
  );
}
