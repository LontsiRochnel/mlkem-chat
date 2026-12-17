import { useState, type FormEvent } from "react";
import { api, ApiError, setSession } from "../lib/api";
import { errText, Notice } from "./fields";
import { IconEye, IconEyeOff, IconLock, IconShield, IconUser, Logo } from "./Icons";

type Mode = "login" | "signup";

const USERNAME_RE = /^[a-z0-9_.-]{3,32}$/;

/** Vérifie le formulaire d'inscription avant l'envoi, avec un message précis. */
function signupProblem(name: string, password: string, confirm: string): string | null {
  if (name.length < 3 || name.length > 32) return "Le nom doit faire entre 3 et 32 caractères.";
  if (!USERNAME_RE.test(name)) return "Le nom ne peut contenir que des lettres sans accent, des chiffres et _ . - (pas d'espace).";
  if (password.length < 8) return "Le mot de passe doit faire au moins 8 caractères.";
  if (password !== confirm) return "Les deux mots de passe ne correspondent pas.";
  return null;
}

/**
 * Connexion ou création de compte. Le mode est choisi explicitement : un nom mal
 * saisi à la connexion ne crée jamais de compte par erreur.
 */
export function AuthPage({ onAuthenticated }: { onAuthenticated: (username: string) => void }) {
  const [mode, setMode] = useState<Mode>("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [busy, setBusy] = useState(false);

  const signup = mode === "signup";

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
    setNotFound(false);
    setConfirm("");
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setNotFound(false);
    const name = username.trim().toLowerCase();
    const problem = signup ? signupProblem(name, password, confirm) : null;
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    try {
      const result = await api.login(name, password, signup);
      setSession(result.token, result.username);
      onAuthenticated(result.username);
    } catch (err) {
      if (!signup && err instanceof ApiError && err.code === "USER_NOT_FOUND") {
        setNotFound(true);
        setError(`Aucun compte « ${name} ». Vérifiez l'orthographe ou créez ce compte.`);
      } else {
        setError(errText(err));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <aside className="auth-brand">
        <div className="brand brand-light">
          <Logo size={36} />
          <span>ML-KEM Chat</span>
        </div>
        <h2>Échangez des secrets, sans jamais exposer votre clé privée.</h2>
        <ul className="auth-points">
          <li>
            <IconShield size={18} />
            <span>Clés générées dans votre navigateur, jamais envoyées au serveur.</span>
          </li>
          <li>
            <IconLock size={18} />
            <span>Un secret partagé par encapsulation ML-KEM (FIPS 203).</span>
          </li>
          <li>
            <IconUser size={18} />
            <span>Un chat chiffré de bout en bout, sans secret côté serveur.</span>
          </li>
        </ul>
      </aside>

      <main className="auth-main">
        <form className="card auth-form" onSubmit={submit}>
          <div>
            <h1>{signup ? "Créer un compte" : "Connexion"}</h1>
            <p className="muted">{signup ? "Choisissez un nom d'utilisateur et un mot de passe." : "Entrez vos identifiants pour continuer."}</p>
          </div>

          <div className="segmented segmented-block" role="tablist" aria-label="Type de formulaire">
            <button type="button" role="tab" aria-selected={!signup} className={!signup ? "is-active" : ""} onClick={() => switchMode("login")}>
              Se connecter
            </button>
            <button type="button" role="tab" aria-selected={signup} className={signup ? "is-active" : ""} onClick={() => switchMode("signup")}>
              Créer un compte
            </button>
          </div>

          <label className="field">
            <span className="field-label">Nom d'utilisateur</span>
            {signup && <span className="field-help">3 à 32 caractères : lettres sans accent, chiffres, _ . - (sans espace)</span>}
            <div className="input-with-icon">
              <IconUser size={16} />
              <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoFocus required />
            </div>
          </label>

          <label className="field">
            <span className="field-label">Mot de passe</span>
            <div className="input-with-icon">
              <IconLock size={16} />
              <input
                type={showPassword ? "text" : "password"}
                minLength={signup ? 8 : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={signup ? "new-password" : "current-password"}
                required
              />
              <button
                type="button"
                className="btn btn-ghost btn-icon btn-flat"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
              >
                {showPassword ? <IconEyeOff size={16} /> : <IconEye size={16} />}
              </button>
            </div>
          </label>

          {signup && (
            <label className="field">
              <span className="field-label">Confirmer le mot de passe</span>
              <div className="input-with-icon">
                <IconLock size={16} />
                <input
                  type={showPassword ? "text" : "password"}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  autoComplete="new-password"
                  required
                />
              </div>
            </label>
          )}

          {error && (
            <Notice
              kind="error"
              text={error}
              action={notFound ? { label: "Créer ce compte", onClick: () => switchMode("signup") } : undefined}
            />
          )}

          <button type="submit" className="btn btn-solid btn-block" disabled={busy}>
            {busy ? (signup ? "Création…" : "Connexion…") : signup ? "Créer le compte" : "Se connecter"}
          </button>
        </form>
      </main>
    </div>
  );
}
