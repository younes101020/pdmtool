import { useState } from "react";
import { authClient } from "../lib/auth";

type AuthPanelProps = {
  onClose: () => void;
};

export function AuthPanel({ onClose }: AuthPanelProps) {
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const result = mode === "sign-up"
        ? await authClient.signUp.email({ name: name.trim(), email: email.trim(), password })
        : await authClient.signIn.email({ email: email.trim(), password });
      if (result.error) {
        setError(result.error.message ?? "Impossible de vous connecter.");
        return;
      }
      onClose();
      window.location.reload();
    } catch {
      setError("Le serveur d’authentification est indisponible.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="auth-panel" aria-labelledby="auth-title">
      <button className="auth-close" type="button" onClick={onClose} aria-label="Fermer">×</button>
      <p className="section-kicker">PDMMAXING ACCOUNT</p>
      <h2 id="auth-title">{mode === "sign-in" ? "Connexion" : "Créer un compte"}</h2>
      <div className="auth-tabs" role="tablist">
        <button type="button" aria-selected={mode === "sign-in"} onClick={() => setMode("sign-in")}>Se connecter</button>
        <button type="button" aria-selected={mode === "sign-up"} onClick={() => setMode("sign-up")}>S’inscrire</button>
      </div>
      <form onSubmit={handleSubmit}>
        {mode === "sign-up" && (
          <label>Nom<input value={name} onChange={(event) => setName(event.target.value)} required /></label>
        )}
        <label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
        <label>Mot de passe<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} required /></label>
        {error && <p role="alert" className="auth-error">{error}</p>}
        <button className="auth-submit" type="submit" disabled={submitting}>
          {submitting ? "Chargement…" : mode === "sign-in" ? "Se connecter" : "Créer mon compte"}
        </button>
      </form>
    </section>
  );
}
