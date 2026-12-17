/** Composants communs : boutons, champs avec Coller, sorties avec Copier, notifications, confirmation. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { IconAlert, IconCheck, IconCopy, IconEye, IconEyeOff, IconInfo, IconPaste, IconX } from "./Icons";
import { copyText } from "../lib/clipboard";
export function errText(err: unknown): string {
  return err instanceof Error ? err.message : "Erreur inconnue.";
}

const PALETTE = ["#0d9488", "#0f766e", "#14b8a6", "#0891b2", "#115e59", "#0e7490"];

export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const hash = [...name].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
  return (
    <span
      className="avatar"
      aria-hidden="true"
      style={{ width: size, height: size, background: PALETTE[hash % PALETTE.length], fontSize: size * 0.36 }}
    >
      {name.slice(0, 2).toUpperCase()}
    </span>
  );
}

export function formatWhen(iso: string): string {
  const date = new Date(iso);
  const sameDay = date.toDateString() === new Date().toDateString();
  return sameDay
    ? date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
    : date.toLocaleDateString("fr-FR", { day: "2-digit", month: "short" });
}

export function CopyButton({
  text,
  label,
  variant = "ghost",
  disabled,
  title,
}: {
  text: string;
  label?: string;
  variant?: "ghost" | "solid";
  disabled?: boolean;
  title?: string;
}) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={`btn btn-sm ${variant === "solid" ? "btn-solid" : "btn-ghost"} ${done ? "is-done" : ""}`}
      disabled={disabled}
      title={title ?? "Copier dans le presse-papiers"}
      onClick={async () => {
        await copyText(text);
        setDone(true);
        window.setTimeout(() => setDone(false), 1600);
      }}
    >
      {done ? <IconCheck size={15} /> : <IconCopy size={15} />}
      <span>{done ? "Copié" : (label ?? "Copier")}</span>
    </button>
  );
}

/** Zone de saisie avec bouton Coller à gauche. */
export function PasteField({
  value,
  onChange,
  placeholder,
  rows = 3,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  label?: string;
}) {
  const [hint, setHint] = useState<string | null>(null);
  return (
    <div className="field">
      {label && <span className="field-label">{label}</span>}
      <div className="input-group">
        <button
          type="button"
          className="btn btn-ghost input-side"
          title="Coller depuis le presse-papiers"
          onClick={async () => {
            setHint(null);
            try {
              onChange(await navigator.clipboard.readText());
            } catch {
              setHint("Collage automatique refusé par le navigateur : utilisez Ctrl+V (⌘V sur Mac) dans le champ.");
            }
          }}
        >
          <IconPaste size={16} />
          <span>Coller</span>
        </button>
        <textarea
          rows={rows}
          value={value}
          placeholder={placeholder}
          aria-label={label ?? placeholder}
          spellCheck={false}
          onChange={(e) => {
            setHint(null);
            onChange(e.target.value);
          }}
        />
      </div>
      {hint && <span className="field-hint">{hint}</span>}
    </div>
  );
}

/** Valeur sensible : masquée par défaut, affichable d'un clic. */
export function SecretValue({ value, className }: { value: string; className?: string }) {
  const [shown, setShown] = useState(false);
  return (
    <div className={`secret-value ${className ?? ""}`}>
      <code className={shown ? "" : "is-masked"}>{shown ? value : "•".repeat(Math.min(value.length, 32))}</code>
      <button
        type="button"
        className="btn btn-ghost btn-icon btn-xs"
        onClick={() => setShown((v) => !v)}
        aria-label={shown ? "Masquer la valeur" : "Afficher la valeur"}
        title={shown ? "Masquer" : "Afficher"}
      >
        {shown ? <IconEyeOff size={14} /> : <IconEye size={14} />}
      </button>
    </div>
  );
}

/** Résultat affiché avec son bouton Copier. `secret` masque la valeur par défaut. */
export function Output({
  label,
  value,
  hint,
  secret,
  children,
}: {
  label: string;
  value: string;
  hint?: string;
  secret?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="output">
      <div className="output-head">
        <span className="output-label">
          {label}
          {hint && <small className="output-hint">{hint}</small>}
        </span>
        <div className="row-tight">
          {children}
          <CopyButton text={value} />
        </div>
      </div>
      {secret ? <SecretValue value={value} /> : <code>{value}</code>}
    </div>
  );
}

export type NoticeKind = "ok" | "error" | "info";

export function Notice({
  kind,
  text,
  onClose,
  action,
}: {
  kind: NoticeKind;
  text: string;
  onClose?: () => void;
  action?: { label: string; onClick: () => void };
}) {
  const Icon = kind === "error" ? IconAlert : kind === "ok" ? IconCheck : IconInfo;
  return (
    <div className={`notice notice-${kind}`} role={kind === "error" ? "alert" : "status"}>
      <Icon size={18} />
      <span className="notice-text">{text}</span>
      {action && (
        <button type="button" className="btn btn-sm btn-solid notice-action" onClick={action.onClick}>
          {action.label}
        </button>
      )}
      {onClose && (
        <button type="button" className="btn btn-ghost btn-icon btn-xs notice-close" onClick={onClose} aria-label="Fermer la notification">
          <IconX size={14} />
        </button>
      )}
    </div>
  );
}

/** Ferme automatiquement une notification après `ms` millisecondes. */
export function useAutoDismiss<T>(value: T | null, clear: () => void, ms = 6000): void {
  useEffect(() => {
    if (value === null) return;
    const id = window.setTimeout(clear, ms);
    return () => window.clearTimeout(id);
  }, [value, clear, ms]);
}

export function EmptyState({ icon, title, text, children }: { icon: ReactNode; title: string; text: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-icon">{icon}</div>
      <strong>{title}</strong>
      <p className="muted">{text}</p>
      {children}
    </div>
  );
}

/** Boîte de confirmation intégrée à l'interface (remplace window.confirm). */
export function ConfirmDialog({
  title,
  text,
  confirmLabel,
  danger,
  onConfirm,
  onCancel,
}: {
  title: string;
  text: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const confirmRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    confirmRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onCancel]);

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal card" role="alertdialog" aria-modal="true" aria-labelledby="modal-title" onClick={(e) => e.stopPropagation()}>
        <h2 id="modal-title">{title}</h2>
        <p className="muted">{text}</p>
        <div className="row-end">
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Annuler
          </button>
          <button type="button" ref={confirmRef} className={`btn btn-solid ${danger ? "btn-solid-danger" : ""}`} onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
