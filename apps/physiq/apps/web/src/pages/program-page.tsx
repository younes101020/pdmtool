import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Activity, Clock3, CreditCard, Dumbbell, LoaderCircle, RefreshCw } from "lucide-react";
import { trainingProgramSchema, type TrainingProgram } from "@physiq/shared";
import { Button } from "../components/ui/button.js";
import { Card } from "../components/ui/card.js";
import { apiRequest } from "../lib/api.js";
import { LoadingState } from "./profile-page.js";

type ProgramRecord = {
  id: string;
  programJson: TrainingProgram;
  createdAt: string;
};
type CurrentResponse = { program: ProgramRecord | null };

export function ProgramPage() {
  const queryClient = useQueryClient();
  const paymentStatus = new URLSearchParams(window.location.search).get("payment");
  const programQuery = useQuery({
    queryKey: ["program", "current"],
    queryFn: () => apiRequest<CurrentResponse>("/api/programs/current"),
  });
  const creditsQuery = useQuery({
    queryKey: ["billing", "credits"],
    queryFn: () => apiRequest<{ credits: number }>("/api/billing/credits"),
    refetchInterval: (query) =>
      paymentStatus === "success" &&
      query.state.data?.credits === 0 &&
      query.state.dataUpdateCount < 10
        ? 1500
        : false,
  });
  const checkout = useMutation({
    mutationFn: () =>
      apiRequest<{ url: string }>("/api/billing/checkout", { method: "POST" }),
    onSuccess: ({ url }) => window.location.assign(url),
  });
  const generate = useMutation({
    mutationFn: () => apiRequest<CurrentResponse>("/api/programs/generate", { method: "POST" }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["program"] });
      await queryClient.invalidateQueries({ queryKey: ["billing", "credits"] });
    },
  });

  if (programQuery.isPending) return <LoadingState label="Chargement de votre programme..." />;
  if (programQuery.isError) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-12">
        <Card>
          <p role="alert" className="text-red-200">
            {programQuery.error.message}
          </p>
          <Button className="mt-5" onClick={() => void programQuery.refetch()} variant="secondary">
            Réessayer
          </Button>
        </Card>
      </main>
    );
  }

  const record = programQuery.data.program;
  const program = record
    ? trainingProgramSchema.safeParse(record.programJson)
    : null;
  if (program && !program.success) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-12">
        <Card>
          <p role="alert" className="text-red-200">
            Le programme enregistré est illisible. Vous pouvez en générer un nouveau.
          </p>
          <GenerateButton
            isPending={generate.isPending}
            onGenerate={() => generate.mutate()}
            variant="secondary"
          />
        </Card>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-5 py-8 pb-20 sm:px-8 sm:py-12">
      <header className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-lime">ÉTAPE 02 / VOTRE PLAN</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Place à l’action.</h1>
          <p className="mt-3 max-w-2xl leading-7 text-muted">
            Un plan pensé pour progresser à votre rythme. Commencez léger et adaptez les charges à
            votre niveau.
          </p>
        </div>
        <GenerateButton
          isPending={generate.isPending}
          onGenerate={() => generate.mutate()}
          disabled={!creditsQuery.data?.credits || creditsQuery.isPending || checkout.isPending}
          variant={record ? "secondary" : "primary"}
        />
      </header>

      <BillingPanel
        credits={creditsQuery.data?.credits ?? 0}
        isLoading={creditsQuery.isPending}
        isPurchasing={checkout.isPending}
        onPurchase={() => checkout.mutate()}
        paymentStatus={paymentStatus}
        purchaseError={checkout.error?.message}
      />

      {generate.isError && (
        <div className="mb-6 rounded-xl border border-red-900/70 bg-red-950/40 px-4 py-3 text-sm text-red-200" role="alert">
          {generate.error.message}
        </div>
      )}

      {!record ? (
        <Card className="py-12 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-panel-soft text-lime">
            <Dumbbell size={25} />
          </div>
          <h2 className="mt-5 text-xl font-semibold">Votre programme vous attend</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
            Enregistrez votre profil et ajoutez au moins une photo pour générer un premier plan personnalisé.
          </p>
          <div className="mt-6 flex justify-center">
            <Link to="/profile">
              <Button variant="secondary">Compléter mon profil</Button>
            </Link>
          </div>
        </Card>
      ) : program?.success ? (
        <ProgramDetails program={program.data} createdAt={record.createdAt} />
      ) : null}
    </main>
  );
}

function GenerateButton({
  isPending,
  disabled = false,
  onGenerate,
  variant,
}: {
  isPending: boolean;
  disabled?: boolean;
  onGenerate: () => void;
  variant: "primary" | "secondary";
}) {
  return (
    <Button disabled={isPending || disabled} onClick={onGenerate} variant={variant}>
      {isPending ? <LoaderCircle className="animate-spin" size={17} /> : <RefreshCw size={17} />}
      {isPending ? "Génération..." : "Générer mon programme"}
    </Button>
  );
}

function BillingPanel({
  credits,
  isLoading,
  isPurchasing,
  onPurchase,
  paymentStatus,
  purchaseError,
}: {
  credits: number;
  isLoading: boolean;
  isPurchasing: boolean;
  onPurchase: () => void;
  paymentStatus: string | null;
  purchaseError: string | undefined;
}) {
  return (
    <Card className="mb-6 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
      <div>
        <p className="text-xs font-semibold tracking-[0.18em] text-lime">VOS GÉNÉRATIONS</p>
        <p className="mt-2 text-lg font-semibold">
          {isLoading ? "Vérification du solde..." : `${credits} crédit${credits === 1 ? "" : "s"} disponible${credits === 1 ? "" : "s"}`}
        </p>
        <p className="mt-1 text-sm text-muted">
          <span className="font-semibold text-white">9,09 €</span>
          {" · "}
          <span className="line-through">12,99 €</span>
          {" · −30 %"}
          <br />
          1 programme + 2 régénérations · paiement unique · sans expiration
        </p>
        {paymentStatus === "success" && (
          <p className="mt-2 text-sm text-lime" role="status">
            Paiement reçu. Vos crédits apparaissent après confirmation sécurisée par Stripe.
          </p>
        )}
        {paymentStatus === "cancelled" && (
          <p className="mt-2 text-sm text-muted" role="status">
            Paiement annulé : aucun montant n’a été débité.
          </p>
        )}
        {purchaseError && (
          <p className="mt-2 text-sm text-red-300" role="alert">{purchaseError}</p>
        )}
      </div>
      <Button
        className="shrink-0"
        disabled={isLoading || isPurchasing}
        onClick={onPurchase}
        variant="secondary"
      >
        {isPurchasing ? <LoaderCircle className="animate-spin" size={17} /> : <CreditCard size={17} />}
        {isPurchasing ? "Ouverture de Stripe..." : "Acheter 3 générations"}
      </Button>
    </Card>
  );
}

function ProgramDetails({
  program,
  createdAt,
}: {
  program: TrainingProgram;
  createdAt: string;
}) {
  return (
    <div>
      <Card className="mb-6 overflow-hidden">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-lime/10 px-3 py-1 text-xs font-semibold text-lime">
              <Activity size={14} /> PROGRAMME PERSONNALISÉ
            </div>
            <h2 className="text-2xl font-semibold">{program.title}</h2>
            <p className="mt-2 max-w-2xl leading-7 text-muted">{program.summary}</p>
          </div>
          <p className="shrink-0 text-xs text-muted">
            Mis à jour le{" "}
            {new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(new Date(createdAt))}
          </p>
        </div>
      </Card>

      <div className="space-y-5">
        {program.sessions.map((session, sessionIndex) => (
          <Card key={`${session.name}-${sessionIndex}`}>
            <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold tracking-[0.18em] text-lime">
                  SÉANCE {String(sessionIndex + 1).padStart(2, "0")}
                </p>
                <h3 className="mt-2 text-xl font-semibold">{session.name}</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {session.targetMuscleGroups.map((muscle) => (
                  <span key={muscle} className="rounded-full border border-line px-3 py-1 text-xs text-muted">
                    {muscle}
                  </span>
                ))}
              </div>
            </div>

            <div className="divide-y divide-line">
              {session.exercises.map((exercise, exerciseIndex) => (
                <article key={`${exercise.name}-${exerciseIndex}`} className="py-5 first:pt-0 last:pb-0">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div className="flex gap-3">
                      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-panel-soft text-xs font-semibold text-lime">
                        {String(exerciseIndex + 1).padStart(2, "0")}
                      </span>
                      <div>
                        <h4 className="font-semibold">{exercise.name}</h4>
                        <p className="mt-1 text-sm leading-6 text-muted">{exercise.description}</p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 text-xs text-muted sm:pl-10">
                      <span className="rounded-md bg-panel-soft px-2.5 py-1.5 text-white">
                        {exercise.sets} × {exercise.repetitions}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock3 size={13} /> {exercise.restSeconds}s
                      </span>
                    </div>
                  </div>
                  <p className="mt-3 pl-11 text-sm leading-6 text-muted">
                    <span className="font-medium text-white">Exécution :</span>{" "}
                    {exercise.executionInstructions}
                  </p>
                </article>
              ))}
            </div>
          </Card>
        ))}
      </div>

      <div className="mt-6 rounded-2xl border border-lime/20 bg-lime/5 p-5 text-sm leading-6 text-muted">
        <p className="font-semibold text-lime">À garder en tête</p>
        <p className="mt-1">{program.safetyNote}</p>
      </div>
    </div>
  );
}
