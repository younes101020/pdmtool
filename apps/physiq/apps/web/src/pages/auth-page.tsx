import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useForm } from "@tanstack/react-form";
import { ArrowRight, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { Button } from "../components/ui/button.js";
import { Card } from "../components/ui/card.js";
import { authClient } from "../lib/auth.js";

export function AuthPage() {
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [errorMessage, setErrorMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const form = useForm({
    defaultValues: { name: "", email: "", password: "" },
    onSubmit: async ({ value }) => {
      setErrorMessage("");
      setSubmitting(true);
      try {
        const result =
          mode === "sign-up"
            ? await authClient.signUp.email({
                name: value.name.trim(),
                email: value.email.trim(),
                password: value.password,
              })
            : await authClient.signIn.email({
                email: value.email.trim(),
                password: value.password,
              });
        if (result.error) {
          setErrorMessage(result.error.message ?? "Impossible de vous connecter.");
          return;
        }
        await navigate({ to: "/profile" });
      } catch {
        setErrorMessage("Le serveur est injoignable. Vérifiez votre connexion.");
      } finally {
        setSubmitting(false);
      }
    },
  });

  return (
    <main className="mx-auto grid min-h-screen max-w-7xl items-center gap-12 px-5 py-10 lg:grid-cols-[1.1fr_0.9fr] lg:px-10">
      <section className="hidden max-w-xl lg:block">
        <div className="mb-12 inline-flex items-center text-lime">
          <span className="font-logo text-[2.5rem] tracking-[0.04em] text-white">PHYSIQ</span>
        </div>
        <p className="mb-4 text-xs font-semibold tracking-[0.25em] text-lime">FORGE YOUR ROUTINE</p>
        <h1 className="text-6xl font-semibold leading-[1.05] tracking-tight">
          Votre entraînement,
          <span className="block text-lime">avec intention.</span>
        </h1>
        <p className="mt-7 max-w-md text-lg leading-8 text-muted">
          Un programme clair, construit autour de vos objectifs, de votre expérience et de votre
          équipement.
        </p>
        <div className="mt-10 flex items-center gap-3 text-sm text-muted">
          <ShieldCheck size={18} className="text-lime" />
          Vos photos et votre profil restent privés.
        </div>
      </section>

      <Card className="mx-auto w-full max-w-md">
        <div className="mb-8 lg:hidden">
          <div className="mb-6 inline-flex items-center text-lime">
            <span className="font-logo text-3xl text-white">PHYSIQ</span>
          </div>
          <p className="text-sm text-muted">Construisez une routine qui vous ressemble.</p>
        </div>
        <p className="text-xs font-semibold tracking-[0.2em] text-lime">
          {mode === "sign-in" ? "BON RETOUR" : "COMMENCER"}
        </p>
        <h2 className="mt-2 text-3xl font-semibold tracking-tight">
          {mode === "sign-in" ? "Connectez-vous" : "Créez votre compte"}
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          {mode === "sign-in"
            ? "Retrouvez votre profil et votre programme."
            : "Quelques étapes pour lancer votre entraînement."}
        </p>

        <form
          className="mt-7 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void form.handleSubmit();
          }}
        >
          {mode === "sign-up" && (
            <form.Field name="name">
              {(field) => (
                <label className="block space-y-2 text-sm font-medium">
                  Nom
                  <input
                    autoComplete="name"
                    className="h-12 w-full rounded-xl border border-line bg-ink px-4 outline-none transition focus:border-lime"
                    onChange={(event) => field.handleChange(event.target.value)}
                    required
                    value={field.state.value}
                  />
                </label>
              )}
            </form.Field>
          )}
          <form.Field name="email">
            {(field) => (
              <label className="block space-y-2 text-sm font-medium">
                Adresse e-mail
                <input
                  autoComplete="email"
                  className="h-12 w-full rounded-xl border border-line bg-ink px-4 outline-none transition focus:border-lime"
                  onChange={(event) => field.handleChange(event.target.value)}
                  required
                  type="email"
                  value={field.state.value}
                />
              </label>
            )}
          </form.Field>
          <form.Field name="password">
            {(field) => (
              <label className="block space-y-2 text-sm font-medium">
                Mot de passe
                <span className="relative block">
                  <input
                    autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
                    className="h-12 w-full rounded-xl border border-line bg-ink px-4 pr-12 outline-none transition focus:border-lime"
                    minLength={8}
                    onChange={(event) => field.handleChange(event.target.value)}
                    required
                    type={showPassword ? "text" : "password"}
                    value={field.state.value}
                  />
                  <button
                    aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                    className="absolute inset-y-0 right-0 grid w-12 place-items-center text-muted hover:text-white"
                    onClick={() => setShowPassword((value) => !value)}
                    type="button"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </span>
              </label>
            )}
          </form.Field>

          {errorMessage && (
            <p className="rounded-xl border border-red-900/70 bg-red-950/40 px-4 py-3 text-sm text-red-200">
              {errorMessage}
            </p>
          )}

          <Button className="w-full" disabled={submitting} type="submit">
            {submitting ? "Un instant..." : mode === "sign-in" ? "Se connecter" : "Créer mon compte"}
            {!submitting && <ArrowRight size={17} />}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          {mode === "sign-in" ? "Pas encore de compte ?" : "Vous avez déjà un compte ?"}{" "}
          <button
            className="font-semibold text-lime hover:underline"
            onClick={() => {
              setErrorMessage("");
              setMode((current) => current === "sign-in" ? "sign-up" : "sign-in");
            }}
            type="button"
          >
            {mode === "sign-in" ? "Créer un compte" : "Se connecter"}
          </button>
        </p>
      </Card>
    </main>
  );
}
