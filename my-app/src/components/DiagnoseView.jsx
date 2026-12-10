import { useState } from "react";
import { Activity, CheckCircle2, Loader2, ShieldCheck, Stethoscope } from "lucide-react";
import { diagnosePlant } from "../api.js";
import ImageDropzone from "./ImageDropzone.jsx";

function severityBadgeStyle(severity) {
  if (severity === "high") {
    return "border-[#e6bcbc] bg-danger-bg text-danger";
  }
  if (severity === "medium") {
    return "border-[#e3c898] bg-warning-bg text-warning";
  }
  return "border-[#c3dccd] bg-forest-tint text-forest-active";
}

function severityLabel(severity) {
  if (severity === "high") return "High severity";
  if (severity === "medium") return "Moderate severity";
  if (severity === "none") return "Healthy";
  return "Needs review";
}

export default function DiagnoseView({ diseaseMode = "mock" }) {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [report, setReport] = useState(null);

  async function handleDiagnose(e) {
    e.preventDefault();
    if (!file) {
      setError("Please select a leaf photo first.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const data = await diagnosePlant(file);
      setReport(data);
    } catch (err) {
      setError(err.message);
      setReport(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <section className="lg:col-span-5">
        <form onSubmit={handleDiagnose} className="panel space-y-4 p-5">
          <ImageDropzone
            file={file}
            onFileChange={(nextFile) => {
              setFile(nextFile);
              setError("");
            }}
            label="Affected leaf or stem photo"
            hint="JPEG or PNG up to 10 MB. Focus on spots, webbing, yellowing, or powdery patches."
          />

          <div className="panel-muted px-3.5 py-2.5 text-xs text-ink-muted">
            Active diagnosis engine: <strong className="font-semibold text-ink">{diseaseMode}</strong>.
            {diseaseMode === "mock"
              ? " Tip: filenames with root, mildew, mite, or healthy trigger matching test results."
              : null}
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
                Analyzing leaf...
              </>
            ) : (
              <>
                <Stethoscope className="h-4 w-4" aria-hidden="true" />
                Diagnose leaf
              </>
            )}
          </button>
        </form>
      </section>

      <section className="lg:col-span-7 space-y-4">
        {!report ? (
          <div className="panel-muted p-6">
            <h2 className="text-lg font-bold text-ink">Disease and pest recovery guide</h2>
            <p className="mt-2 text-sm text-ink-muted">
              Upload a photo of a stressed leaf to inspect likely symptoms, immediate stabilization
              steps, organic and chemical treatment options, and prevention habits.
            </p>
          </div>
        ) : (
          <article className="panel p-5 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
              <div>
                <p className="text-sm font-medium text-ink-muted">
                  Provider: <span className="font-semibold text-ink">{report.provider}</span>
                </p>
                <h2 className="mt-0.5 text-2xl font-bold text-ink">{report.diagnosis.name}</h2>
                {report.diagnosis.raw_label &&
                report.diagnosis.raw_label !== report.diagnosis.name ? (
                  <p className="mt-0.5 text-sm text-ink-muted">
                    Detected label: {report.diagnosis.raw_label}
                  </p>
                ) : null}
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${severityBadgeStyle(
                    report.diagnosis.severity
                  )}`}
                >
                  {severityLabel(report.diagnosis.severity)}
                </span>
                <span className="rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-semibold text-ink tabular-nums">
                  {Math.round((report.diagnosis.confidence || 0) * 100)}% match
                </span>
              </div>
            </div>

            <div>
              <h3 className="flex items-center gap-2 font-sans text-sm font-bold text-ink">
                <Activity className="h-4 w-4 text-forest" aria-hidden="true" />
                Symptoms to confirm
              </h3>
              <ul className="mt-2 space-y-1.5 text-sm text-ink-muted list-disc pl-5">
                {report.symptoms.map((symptom, idx) => (
                  <li key={idx}>{symptom}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-3 border-t border-border pt-4">
              <h3 className="font-sans text-sm font-bold text-ink">How to save it</h3>
              <div className="panel-muted p-3.5">
                <p className="text-xs font-bold text-forest-active">1. Immediate action</p>
                <p className="mt-1 text-sm text-ink">{report.how_to_save.immediate_action}</p>
              </div>
              <div className="panel-muted p-3.5">
                <p className="text-xs font-bold text-ink">2. Organic treatment</p>
                <p className="mt-1 text-sm text-ink-muted">{report.how_to_save.organic_treatment}</p>
              </div>
              <div className="panel-muted p-3.5">
                <p className="text-xs font-bold text-ink">3. Chemical treatment</p>
                <p className="mt-1 text-sm text-ink-muted">{report.how_to_save.chemical_treatment}</p>
              </div>
            </div>

            <div className="border-t border-border pt-4">
              <h3 className="flex items-center gap-2 font-sans text-sm font-bold text-ink">
                <ShieldCheck className="h-4 w-4 text-forest" aria-hidden="true" />
                Prevention
              </h3>
              <ul className="mt-2 space-y-1.5 text-sm text-ink-muted">
                {report.prevention.map((tip, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-forest"
                      aria-hidden="true"
                    />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          </article>
        )}
      </section>
    </div>
  );
}
