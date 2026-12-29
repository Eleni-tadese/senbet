import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FiUploadCloud, FiX } from "react-icons/fi";

type Props = {
  id?: string;
  /** The chosen file (null = none). */
  value: File | null;
  onChange: (file: File | null) => void;
  /** Allowed kinds, e.g. ["image/jpeg", "image/png", "image/webp"]. */
  accept: string[];
  /** Largest size allowed, in megabytes. */
  maxMb: number;
  /** A picture already saved, shown until a new file is chosen. */
  currentUrl?: string | null;
  /** A short line under the box, e.g. what the picture is used for. */
  hint?: string;
};

/**
 * The upload box used everywhere in the system: drag a file onto it, or click it to choose one.
 * It checks the kind and the size at once, shows a small preview of a picture, and lets you take the file away.
 */
export default function FileDrop({ id, value, onChange, accept, maxMb, currentUrl, hint }: Props) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [problem, setProblem] = useState("");
  const [preview, setPreview] = useState("");

  // a small preview of the chosen picture (the address is given back to the browser when it changes)
  useEffect(() => {
    if (!value || !value.type.startsWith("image/")) { setPreview(""); return; }
    const url = URL.createObjectURL(value);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [value]);

  const take = (file: File | undefined | null) => {
    if (!file) return;
    if (!accept.includes(file.type)) { setProblem(t("drop_wrong_kind")); return; }
    if (file.size > maxMb * 1024 * 1024) { setProblem(t("drop_too_big", { mb: maxMb })); return; }
    setProblem("");
    onChange(file);
  };

  const shown = preview || (!value ? currentUrl || "" : "");

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        aria-label={t("drop_prompt")}
        onClick={() => input.current?.click()}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.current?.click(); } }}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files?.[0]); }}
        className={`flex cursor-pointer items-center gap-4 rounded-2xl border-2 border-dashed px-4 py-4 transition-colors focus:outline-none focus:ring-2 focus:ring-ring ${
          over ? "border-accent bg-accent/10" : "border-border bg-muted/30 hover:border-accent/60"
        }`}
      >
        {shown ? (
          <img src={shown} alt="" className="h-16 w-16 flex-shrink-0 rounded-xl object-cover" />
        ) : (
          <span className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-xl bg-card text-muted-foreground"><FiUploadCloud className="h-7 w-7" /></span>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-foreground">{over ? t("drop_release") : t("drop_prompt")}</p>
          <p className="truncate text-xs text-muted-foreground">{value ? value.name : t("drop_limits", { mb: maxMb })}</p>
        </div>
        {value && (
          <button
            type="button"
            aria-label={t("drop_remove")}
            title={t("drop_remove")}
            onClick={(e) => { e.stopPropagation(); onChange(null); if (input.current) input.current.value = ""; }}
            className="rounded-lg p-2 text-muted-foreground hover:bg-card hover:text-destructive"
          >
            <FiX className="h-5 w-5" />
          </button>
        )}
      </div>
      <input id={id} ref={input} type="file" accept={accept.join(",")} className="hidden" onChange={(e) => take(e.target.files?.[0])} />
      {problem && <p className="mt-1 text-xs text-destructive">{problem}</p>}
      {hint && !problem && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** The kinds of picture the system accepts. */
export const PICTURE_KINDS = ["image/jpeg", "image/png", "image/webp"];
