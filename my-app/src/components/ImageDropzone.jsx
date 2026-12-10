import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ImagePlus, Trash2, Upload } from "lucide-react";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/jpg", "image/png"]);

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ImageDropzone({ file, onFileChange, label = "Plant photo", hint = "Upload a clear JPEG or PNG photo (max 10 MB)." }) {
  const inputId = useId();
  const inputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [localError, setLocalError] = useState("");

  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function handleCandidate(candidate) {
    if (!candidate) return;
    if (!ALLOWED_TYPES.has(candidate.type)) {
      setLocalError("Please choose a JPEG or PNG image file.");
      return;
    }
    if (candidate.size > 10 * 1024 * 1024) {
      setLocalError("Image exceeds the 10 MB size limit.");
      return;
    }
    setLocalError("");
    onFileChange(candidate);
  }

  function handleClear() {
    setLocalError("");
    onFileChange(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-2">
      <label htmlFor={inputId} className="block text-sm font-semibold text-ink">
        {label}
      </label>

      {!file ? (
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            handleCandidate(e.dataTransfer.files?.[0]);
          }}
          className={`flex min-h-48 cursor-pointer flex-col items-center justify-center rounded-md border border-dashed px-4 py-6 text-center transition-colors ${
            dragActive
              ? "border-forest bg-forest-tint"
              : "border-border bg-surface hover:border-[#9eb0a0]"
          }`}
        >
          <ImagePlus className="mb-3 h-7 w-7 text-forest" strokeWidth={1.75} aria-hidden="true" />
          <p className="text-sm font-semibold text-ink">
            Drop a photo here, or click to browse
          </p>
          <p className="mt-1 text-sm text-ink-muted">{hint}</p>
          <span className="btn-secondary mt-4 pointer-events-none text-sm">
            <Upload className="h-4 w-4" aria-hidden="true" />
            Choose image
          </span>
        </div>
      ) : (
        <div className="panel overflow-hidden">
          <div className="bg-surface p-2">
            <img
              src={previewUrl}
              alt={file.name}
              className="mx-auto max-h-64 w-full rounded-sm object-contain"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-3 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">{file.name}</p>
              <p className="text-xs text-ink-muted tabular-nums">{formatBytes(file.size)}</p>
            </div>
            <button type="button" onClick={handleClear} className="btn-secondary text-sm">
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Remove photo
            </button>
          </div>
        </div>
      )}

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="image/jpeg,image/png"
        className="sr-only"
        onChange={(e) => handleCandidate(e.target.files?.[0])}
      />

      {localError ? (
        <p className="text-sm font-medium text-danger" role="alert">
          {localError}
        </p>
      ) : null}
    </div>
  );
}
