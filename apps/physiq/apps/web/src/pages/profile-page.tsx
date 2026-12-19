import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "@tanstack/react-form";
import { Camera, Check, ImagePlus, LoaderCircle, Trash2 } from "lucide-react";
import {
  equipmentSchema,
  experienceLevelSchema,
  fitnessGoalSchema,
  photoTypeSchema,
  profileSchema,
  type PhotoType,
  type ProfileInput,
} from "@physiq/shared";
import { Button } from "../components/ui/button.js";
import { Card } from "../components/ui/card.js";
import { apiRequest } from "../lib/api.js";

type ProfileResponse = { profile: (ProfileInput & { id: string; updatedAt: string }) | null };
type PhotoInfo = {
  id: string;
  photoType: PhotoType;
  url: string;
  createdAt: string;
};
type PhotosResponse = { photos: PhotoInfo[] };

const photoLabels: Record<PhotoType, string> = {
  front: "Face",
  side: "Profil",
  back: "Dos",
};

const emptyProfile: ProfileInput = {
  fitnessGoal: "muscle_gain",
  experienceLevel: "beginner",
  trainingFrequency: 3,
  availableEquipment: "gym",
  physicalLimitations: "",
};

export function ProfilePage() {
  const profileQuery = useQuery({
    queryKey: ["profile"],
    queryFn: () => apiRequest<ProfileResponse>("/api/profile"),
  });
  const photosQuery = useQuery({
    queryKey: ["photos"],
    queryFn: () => apiRequest<PhotosResponse>("/api/photos"),
  });

  if (profileQuery.isPending || photosQuery.isPending) {
    return <LoadingState label="Chargement de votre profil..." />;
  }
  if (profileQuery.isError || photosQuery.isError) {
    return <ErrorState message="Votre profil n’a pas pu être chargé." onRetry={() => {
      void profileQuery.refetch();
      void photosQuery.refetch();
    }} />;
  }

  return (
    <main className="mx-auto max-w-5xl px-5 py-8 pb-20 sm:px-8 sm:py-12">
      <header className="mb-8">
        <p className="text-xs font-semibold tracking-[0.2em] text-lime">ÉTAPE 01 / VOTRE PROFIL</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Posons les bases.</h1>
        <p className="mt-3 max-w-2xl leading-7 text-muted">
          Ces informations servent à adapter votre programme. Vos photos sont privées et ne sont
          utilisées que pour cette personnalisation.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <ProfileForm initial={profileQuery.data.profile ?? emptyProfile} />
        <PhotoPanel photos={photosQuery.data.photos} />
      </div>
    </main>
  );
}

function ProfileForm({ initial }: { initial: ProfileInput }) {
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState("");
  const [saved, setSaved] = useState(false);
  const mutation = useMutation({
    mutationFn: (profile: ProfileInput) =>
      apiRequest<ProfileResponse>("/api/profile", {
        method: "PUT",
        body: JSON.stringify(profile),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["profile"] });
      setFormError("");
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2500);
    },
    onError: (error) => setFormError(error instanceof Error ? error.message : "Enregistrement impossible."),
  });

  const form = useForm({
    defaultValues: initial,
    onSubmit: async ({ value }) => {
      const validated = profileSchema.safeParse(value);
      if (!validated.success) {
        setFormError("Vérifiez les informations de votre profil.");
        return;
      }
      await mutation.mutateAsync(validated.data);
    },
  });

  return (
    <Card>
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.18em] text-lime">VOS PRÉFÉRENCES</p>
          <h2 className="mt-2 text-xl font-semibold">Profil d’entraînement</h2>
        </div>
        <div className="rounded-xl bg-panel-soft p-2.5 text-lime"><Check size={19} /></div>
      </div>

      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <form.Field name="fitnessGoal">
          {(field) => (
            <label className="block space-y-2 text-sm font-medium">
              Objectif
              <select
                className="h-12 w-full rounded-xl border border-line bg-ink px-4 text-white outline-none focus:border-lime"
                onChange={(event) => {
                  const parsed = fitnessGoalSchema.safeParse(event.target.value);
                  if (parsed.success) field.handleChange(parsed.data);
                }}
                value={field.state.value}
              >
                <option value="muscle_gain">Prise de muscle</option>
                <option value="hypertrophy">Hypertrophie</option>
                <option value="general_fitness">Forme générale</option>
              </select>
            </label>
          )}
        </form.Field>
        <form.Field name="experienceLevel">
          {(field) => (
            <label className="block space-y-2 text-sm font-medium">
              Expérience
              <select
                className="h-12 w-full rounded-xl border border-line bg-ink px-4 text-white outline-none focus:border-lime"
                onChange={(event) => {
                  const parsed = experienceLevelSchema.safeParse(event.target.value);
                  if (parsed.success) field.handleChange(parsed.data);
                }}
                value={field.state.value}
              >
                <option value="beginner">Débutant</option>
                <option value="intermediate">Intermédiaire</option>
                <option value="advanced">Avancé</option>
              </select>
            </label>
          )}
        </form.Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <form.Field name="trainingFrequency">
            {(field) => (
              <label className="block space-y-2 text-sm font-medium">
                Séances par semaine
                <input
                  className="h-12 w-full rounded-xl border border-line bg-ink px-4 outline-none focus:border-lime"
                  max={7}
                  min={1}
                  onChange={(event) => field.handleChange(Number(event.target.value))}
                  required
                  type="number"
                  value={field.state.value}
                />
              </label>
            )}
          </form.Field>
          <form.Field name="availableEquipment">
            {(field) => (
              <label className="block space-y-2 text-sm font-medium">
                Équipement disponible
                <select
                  className="h-12 w-full rounded-xl border border-line bg-ink px-4 text-white outline-none focus:border-lime"
                  onChange={(event) => {
                    const parsed = equipmentSchema.safeParse(event.target.value);
                    if (parsed.success) field.handleChange(parsed.data);
                  }}
                  value={field.state.value}
                >
                  <option value="gym">Salle de sport</option>
                  <option value="home">À la maison</option>
                </select>
              </label>
            )}
          </form.Field>
        </div>
        <form.Field name="physicalLimitations">
          {(field) => (
            <label className="block space-y-2 text-sm font-medium">
              Limitations ou blessures <span className="font-normal text-muted">(facultatif)</span>
              <textarea
                className="min-h-28 w-full resize-y rounded-xl border border-line bg-ink px-4 py-3 outline-none placeholder:text-muted/70 focus:border-lime"
                maxLength={1000}
                onChange={(event) => field.handleChange(event.target.value)}
                placeholder="Décrivez les mouvements à éviter ou les adaptations souhaitées."
                value={field.state.value}
              />
              <span className="block text-right text-xs text-muted">{field.state.value.length}/1000</span>
            </label>
          )}
        </form.Field>

        {formError && <p role="alert" className="text-sm text-red-300">{formError}</p>}
        <Button className="w-full" disabled={mutation.isPending} type="submit">
          {mutation.isPending ? <LoaderCircle className="animate-spin" size={17} /> : saved ? <Check size={17} /> : null}
          {mutation.isPending ? "Enregistrement..." : saved ? "Profil enregistré" : "Enregistrer mon profil"}
        </Button>
      </form>
    </Card>
  );
}

function PhotoPanel({ photos }: { photos: PhotoInfo[] }) {
  const queryClient = useQueryClient();
  const [uploadError, setUploadError] = useState("");
  const [uploading, setUploading] = useState<PhotoType | null>(null);
  const upload = useMutation({
    mutationFn: async ({ type, file }: { type: PhotoType; file: File }) => {
      const data = new FormData();
      data.append("photo", file);
      return apiRequest<{ photo: PhotoInfo }>(`/api/photos?type=${type}`, {
        method: "POST",
        body: data,
      });
    },
    onSuccess: async () => {
      setUploadError("");
      await queryClient.invalidateQueries({ queryKey: ["photos"] });
    },
    onError: (error) => setUploadError(error instanceof Error ? error.message : "Envoi impossible."),
    onSettled: () => setUploading(null),
  });
  const remove = useMutation({
    mutationFn: (type: PhotoType) =>
      apiRequest<void>(`/api/photos/${type}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["photos"] }),
    onError: (error) => setUploadError(error instanceof Error ? error.message : "Suppression impossible."),
  });

  const choosePhoto = (type: PhotoType, file?: File) => {
    if (!file) return;
    setUploadError("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setUploadError("Choisissez une image JPG, PNG ou WEBP.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError("Chaque photo doit peser 10 Mo ou moins.");
      return;
    }
    setUploading(type);
    upload.mutate({ type, file });
  };

  return (
    <Card className="h-fit">
      <div className="mb-2 flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.18em] text-lime">VOS PHOTOS</p>
          <h2 className="mt-2 text-xl font-semibold">Repères visuels</h2>
        </div>
        <Camera className="mt-1 text-lime" size={21} />
      </div>
      <p className="mb-5 text-sm leading-6 text-muted">
        Au moins une photo est nécessaire. Chaque vue reste facultative.
      </p>
      <div className="space-y-3">
        {photoTypeSchema.options.map((type) => {
          const photo = photos.find((item) => item.photoType === type);
          const inputId = `photo-${type}`;
          return (
            <div key={type} className="flex items-center gap-3 rounded-xl border border-line bg-ink p-3">
              <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-panel-soft text-muted">
                {photo ? (
                  <img alt={`Photo ${photoLabels[type]}`} className="h-full w-full object-cover" src={photo.url} />
                ) : (
                  <ImagePlus size={20} />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">Vue de {photoLabels[type].toLowerCase()}</p>
                <p className="text-xs text-muted">{photo ? "Photo ajoutée" : "JPG, PNG ou WEBP · 10 Mo max."}</p>
              </div>
              {photo ? (
                <Button
                  aria-label={`Supprimer la photo de ${photoLabels[type].toLowerCase()}`}
                  disabled={remove.isPending}
                  onClick={() => remove.mutate(type)}
                  size="small"
                  type="button"
                  variant="ghost"
                >
                  <Trash2 size={17} />
                </Button>
              ) : (
                <label
                  className="inline-flex min-h-9 cursor-pointer items-center rounded-lg border border-line px-3 text-xs font-semibold text-white hover:bg-panel-soft"
                  htmlFor={inputId}
                >
                  {uploading === type ? <LoaderCircle className="animate-spin" size={16} /> : "Ajouter"}
                  <input
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    disabled={uploading !== null}
                    id={inputId}
                    onChange={(event) => {
                      choosePhoto(type, event.target.files?.[0]);
                      event.currentTarget.value = "";
                    }}
                    type="file"
                  />
                </label>
              )}
            </div>
          );
        })}
      </div>
      {uploadError && <p className="mt-4 text-sm text-red-300" role="alert">{uploadError}</p>}
      <p className="mt-5 border-t border-line pt-4 text-xs leading-5 text-muted">
        Vos images sont stockées dans un espace privé et supprimées lorsque vous les remplacez ou les retirez.
      </p>
    </Card>
  );
}

function LoadingState({ label }: { label: string }) {
  return (
    <div className="flex min-h-[50vh] items-center justify-center gap-3 text-sm text-muted">
      <LoaderCircle className="animate-spin text-lime" size={19} />
      {label}
    </div>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-5 py-16 text-center">
      <p className="text-red-200">{message}</p>
      <Button className="mt-5" onClick={onRetry} variant="secondary">Réessayer</Button>
    </div>
  );
}

export { LoadingState };
