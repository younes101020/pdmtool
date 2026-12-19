import { useState } from "react";
import { useForm } from "@tanstack/react-form";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, LoaderCircle, Send } from "lucide-react";
import {
  supportRequestSchema,
  supportSubjectOptions,
  type SupportRequest,
} from "@physiq/shared";
import { Button } from "../components/ui/button.js";
import { Card } from "../components/ui/card.js";
import { apiRequest } from "../lib/api.js";

export function SupportPage() {
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const defaultValues: SupportRequest = {
    subject: supportSubjectOptions[0],
    details: "",
  };
  const form = useForm({
    defaultValues,
    onSubmit: async ({ value }) => {
      setSubmitted(false);
      setSubmitError("");
      const parsed = supportRequestSchema.safeParse(value);
      if (!parsed.success) {
        setSubmitError("Choisissez un sujet et décrivez votre problème.");
        return;
      }

      try {
        await apiRequest<{ success: true }>("/api/support", {
          method: "POST",
          body: JSON.stringify(parsed.data),
        });
        setSubmitted(true);
      } catch (error) {
        setSubmitError(error instanceof Error ? error.message : "L'envoi du message a échoué.");
      }
    },
  });

  return (
    <main className="mx-auto max-w-3xl px-5 py-8 pb-20 sm:px-8 sm:py-12">
      <Link
        className="mb-8 inline-flex items-center gap-2 text-sm text-muted hover:text-white"
        to="/program"
      >
        <ArrowLeft size={16} />
        Retour au programme
      </Link>

      <header className="mb-8">
        <p className="text-xs font-semibold tracking-[0.2em] text-lime">BESOIN D’AIDE ?</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Contacter le support</h1>
        <p className="mt-3 leading-7 text-muted">
          Choisissez le sujet qui correspond le mieux et décrivez-nous le problème.
        </p>
      </header>

      <Card>
        {submitted ? (
          <div className="space-y-4">
            <p className="font-medium text-lime" role="status">
              Votre message a été envoyé. Nous vous répondrons dès que possible.
            </p>
            <Link className="text-sm text-muted underline hover:text-white" to="/program">
              Retour au programme
            </Link>
          </div>
        ) : (
          <form
            className="space-y-5"
            onSubmit={(event) => {
              event.preventDefault();
              void form.handleSubmit();
            }}
          >
            <form.Field name="subject">
              {(field) => (
                <label className="block space-y-2 text-sm font-medium">
                  Sujet
                  <select
                    className="min-h-12 w-full rounded-xl border border-line bg-ink px-4 text-white outline-none focus:border-lime"
                    onChange={(event) => {
                      const subject = supportSubjectOptions.find(
                        (option) => option === event.target.value,
                      );
                      if (subject) field.handleChange(subject);
                    }}
                    value={field.state.value}
                  >
                    {supportSubjectOptions.map((subject) => (
                      <option key={subject} value={subject}>{subject}</option>
                    ))}
                  </select>
                </label>
              )}
            </form.Field>

            <form.Field name="details">
              {(field) => (
                <label className="block space-y-2 text-sm font-medium">
                  Détail
                  <textarea
                    className="min-h-40 w-full resize-y rounded-xl border border-line bg-ink px-4 py-3 text-white outline-none placeholder:text-muted focus:border-lime"
                    maxLength={5000}
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder="Décrivez le problème (5 000 caractères maximum)."
                    required
                    value={field.state.value}
                  />
                </label>
              )}
            </form.Field>

            {submitError && <p className="text-sm text-red-300" role="alert">{submitError}</p>}

            <Button disabled={form.state.isSubmitting} type="submit">
              {form.state.isSubmitting ? <LoaderCircle className="animate-spin" size={17} /> : <Send size={17} />}
              Envoyer
            </Button>
          </form>
        )}
      </Card>
    </main>
  );
}
