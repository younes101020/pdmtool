import { useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useForm } from '@tanstack/react-form'
import { foodsByCategory } from '../../data/foods'
import { useMassMeal } from '../../context/useMassMeal'
import { activitySchema, foodSelectionsSchema, physicalSchema } from '../../domain/schemas'
import { generateMeal, MealGenerationError } from '../../domain/nutrition'
import type { ActivityLevel, MealFormValues } from '../../domain/types'

const stepSchemas = [physicalSchema, activitySchema, foodSelectionsSchema] as const
const sexOptions: { value: MealFormValues['sex']; label: string }[] = [
  { value: 'female', label: 'Femme' },
  { value: 'male', label: 'Homme' },
  { value: 'prefer_not', label: 'Ne pas préciser' },
]

const activityOptions: {
  id: ActivityLevel
  title: string
  description: string
  icon: string
}[] = [
  { id: 'low', title: 'Faible', description: 'Mode de vie plutôt sédentaire, peu de déplacements.', icon: '01' },
  { id: 'moderate', title: 'Modéré', description: 'Bougez régulièrement et faites quelques séances par semaine.', icon: '02' },
  { id: 'high', title: 'Élevé', description: 'Entraînements fréquents et rythme actif au quotidien.', icon: '03' },
  { id: 'extreme', title: 'Extrême', description: 'Activité physique intense ou entraînement presque quotidien.', icon: '04' },
]

const steps = [
  { title: 'Votre profil', eyebrow: '01 — Informations physiques' },
  { title: 'Votre rythme', eyebrow: '02 — Activité physique' },
  { title: 'Vos aliments', eyebrow: '03 — Sources de macros' },
]

function FieldError({ message, id }: { message?: string; id?: string }) {
  return message ? <span className="field-error" id={id}>{message}</span> : null
}

function handleRadioKeyDown<T extends string>(
  event: ReactKeyboardEvent<HTMLButtonElement>,
  options: readonly T[],
  selected: T,
  onSelect: (value: T) => void,
) {
  const currentIndex = options.indexOf(selected)
  let nextIndex = currentIndex
  if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (currentIndex + 1) % options.length
  else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
    nextIndex = (currentIndex - 1 + options.length) % options.length
  } else if (event.key === 'Home') nextIndex = 0
  else if (event.key === 'End') nextIndex = options.length - 1
  else return

  event.preventDefault()
  onSelect(options[nextIndex])
  event.currentTarget
    .closest('[role="radiogroup"]')
    ?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[nextIndex]
    ?.focus()
}

export function Wizard() {
  const { draft, setDraft, setResult } = useMassMeal()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [generationError, setGenerationError] = useState('')

  const form = useForm({
    defaultValues: draft,
    onSubmit: ({ value }) => {
      try {
        const result = generateMeal(value)
        setDraft(value)
        setResult(result)
        setGenerationError('')
        void navigate({ to: '/result' })
      } catch (error) {
        if (error instanceof MealGenerationError) {
          setGenerationError(error.message)
          return
        }
        throw error
      }
    },
  })

  function clearFieldError(field: string) {
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  function continueStep() {
    setGenerationError('')
    const parsed = stepSchemas[step].safeParse(form.state.values)
    if (!parsed.success) {
      setErrors(
        Object.fromEntries(
          parsed.error.issues.map((issue) => [String(issue.path[0]), issue.message]),
        ),
      )
      return
    }

    setErrors({})
    setDraft(form.state.values)
    if (step < steps.length - 1) {
      setStep((current) => current + 1)
      return
    }
    void form.handleSubmit()
  }

  function goBack() {
    setErrors({})
    setGenerationError('')
    setStep((current) => Math.max(0, current - 1))
  }

  return (
    <main className="wizard-page">
      <section className="intro">
        <div className="eyebrow"><span className="eyebrow-line" /> LE REPAS QUI VOUS FAIT AVANCER</div>
        <h1>Construisez votre<br /><em>prochain repas.</em></h1>
        <p>Quelques repères suffisent pour composer un repas cohérent avec votre objectif de prise de masse.</p>
      </section>

      <section className="wizard-card" aria-label="Générateur de repas">
        <div className="stepper-top">
          <div className="step-counter">
            <span className="step-counter-number">0{step + 1}</span>
            <span className="step-counter-divider">/</span>
            <span>03</span>
            <span className="step-counter-label">ÉTAPE</span>
          </div>
          <div className="step-progress" aria-label={`Étape ${step + 1} sur 3`}>
            {steps.map((item, index) => (
              <span
                key={item.eyebrow}
                className={`step-progress-segment ${index <= step ? 'is-active' : ''}`}
              />
            ))}
          </div>
        </div>

        <div className="step-content" key={step}>
          <div className="step-eyebrow">{steps[step].eyebrow}</div>
          <h2>{steps[step].title}</h2>
          {step === 0 && (
            <p className="step-description">Vos informations servent uniquement à estimer vos besoins énergétiques.</p>
          )}
          {step === 1 && (
            <p className="step-description">Choisissez le niveau qui ressemble le plus à votre semaine habituelle.</p>
          )}
          {step === 2 && (
            <p className="step-description">Une source par macronutriment. Les quantités seront calculées à partir de leurs profils nutritionnels.</p>
          )}

          {generationError && <div className="error-banner" role="alert">{generationError}</div>}

          {step === 0 && (
            <div className="physical-grid">
              <form.Field name="heightCm">
                {(field) => (
                  <label className="input-field" htmlFor={field.name}>
                    <span>Taille</span>
                    <span className="input-wrap">
                      <input
                        id={field.name}
                        type="number"
                        inputMode="decimal"
                        min="130"
                        max="220"
                        value={Number.isNaN(field.state.value) ? '' : field.state.value}
                        onChange={(event) => {
                          const raw = event.currentTarget.value
                          field.handleChange(raw === '' ? Number.NaN : Number(raw))
                          clearFieldError(field.name)
                        }}
                        aria-invalid={Boolean(errors[field.name])}
                        aria-describedby={errors[field.name] ? `${field.name}-error` : undefined}
                      />
                      <span>cm</span>
                    </span>
                    <FieldError message={errors[field.name]} id={`${field.name}-error`} />
                  </label>
                )}
              </form.Field>
              <form.Field name="weightKg">
                {(field) => (
                  <label className="input-field" htmlFor={field.name}>
                    <span>Poids actuel</span>
                    <span className="input-wrap">
                      <input
                        id={field.name}
                        type="number"
                        inputMode="decimal"
                        min="35"
                        max="250"
                        step="0.1"
                        value={Number.isNaN(field.state.value) ? '' : field.state.value}
                        onChange={(event) => {
                          const raw = event.currentTarget.value
                          field.handleChange(raw === '' ? Number.NaN : Number(raw))
                          clearFieldError(field.name)
                        }}
                        aria-invalid={Boolean(errors[field.name])}
                        aria-describedby={errors[field.name] ? `${field.name}-error` : undefined}
                      />
                      <span>kg</span>
                    </span>
                    <FieldError message={errors[field.name]} id={`${field.name}-error`} />
                  </label>
                )}
              </form.Field>
              <form.Field name="age">
                {(field) => (
                  <label className="input-field" htmlFor={field.name}>
                    <span>Âge</span>
                    <span className="input-wrap">
                      <input
                        id={field.name}
                        type="number"
                        inputMode="numeric"
                        min="18"
                        max="100"
                        value={Number.isNaN(field.state.value) ? '' : field.state.value}
                        onChange={(event) => {
                          const raw = event.currentTarget.value
                          field.handleChange(raw === '' ? Number.NaN : Number(raw))
                          clearFieldError(field.name)
                        }}
                        aria-invalid={Boolean(errors[field.name])}
                        aria-describedby={errors[field.name] ? `${field.name}-error` : undefined}
                      />
                      <span>ans</span>
                    </span>
                    <FieldError message={errors[field.name]} id={`${field.name}-error`} />
                  </label>
                )}
              </form.Field>
              <div className="input-field sex-field">
                <span>Sexe biologique</span>
                <form.Field name="sex">
                  {(field) => (
                    <div className="segmented-control" role="radiogroup" aria-label="Sexe biologique">
                      {sexOptions.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          role="radio"
                          aria-checked={field.state.value === option.value}
                          tabIndex={field.state.value === option.value ? 0 : -1}
                          className={field.state.value === option.value ? 'is-selected' : ''}
                          onKeyDown={(event) =>
                            handleRadioKeyDown(
                              event,
                              sexOptions.map((item) => item.value),
                              field.state.value,
                              field.handleChange,
                            )
                          }
                          onClick={() => {
                            field.handleChange(option.value)
                            clearFieldError(field.name)
                          }}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  )}
                </form.Field>
                <span className="field-hint">Utilisé par Mifflin–St Jeor pour estimer le métabolisme basal.</span>
              </div>
            </div>
          )}

          {step === 1 && (
            <form.Field name="activity">
              {(field) => (
                <div
                  className="choice-grid activity-grid"
                  role="radiogroup"
                  aria-label="Niveau d’activité"
                  aria-describedby={errors.activity ? 'activity-error' : undefined}
                >
                  {activityOptions.map((option) => (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={field.state.value === option.id}
                      tabIndex={field.state.value === option.id ? 0 : -1}
                      key={option.id}
                      className={`choice-card activity-card ${field.state.value === option.id ? 'is-selected' : ''}`}
                      onKeyDown={(event) =>
                        handleRadioKeyDown(
                          event,
                          activityOptions.map((item) => item.id),
                          field.state.value,
                          field.handleChange,
                        )
                      }
                      onClick={() => {
                        field.handleChange(option.id)
                        clearFieldError(field.name)
                      }}
                    >
                      <span className="choice-number">{option.icon}</span>
                      <span className="choice-title">{option.title}</span>
                      <span className="choice-description">{option.description}</span>
                      <span className="choice-check" aria-hidden="true">✓</span>
                    </button>
                  ))}
                  <FieldError message={errors.activity} id="activity-error" />
                </div>
              )}
            </form.Field>
          )}

          {step === 2 && (
            <div className="food-groups">
              <form.Field name="carbohydrateFoodId">
                {(field) => (
                  <FoodGroup
                    name="carbohydrateFoodId"
                    title="Glucides"
                    description="Votre base d’énergie"
                    foods={foodsByCategory.carbohydrate}
                    value={field.state.value}
                    error={errors.carbohydrateFoodId}
                    onSelect={(value) => {
                      field.handleChange(value)
                      clearFieldError('carbohydrateFoodId')
                    }}
                  />
                )}
              </form.Field>
              <form.Field name="proteinFoodId">
                {(field) => (
                  <FoodGroup
                    name="proteinFoodId"
                    title="Protéines"
                    description="La construction musculaire"
                    foods={foodsByCategory.protein}
                    value={field.state.value}
                    error={errors.proteinFoodId}
                    onSelect={(value) => {
                      field.handleChange(value)
                      clearFieldError('proteinFoodId')
                    }}
                  />
                )}
              </form.Field>
              <form.Field name="fatFoodId">
                {(field) => (
                  <FoodGroup
                    name="fatFoodId"
                    title="Lipides"
                    description="L’équilibre de votre assiette"
                    foods={foodsByCategory.fat}
                    value={field.state.value}
                    error={errors.fatFoodId}
                    onSelect={(value) => {
                      field.handleChange(value)
                      clearFieldError('fatFoodId')
                    }}
                  />
                )}
              </form.Field>
            </div>
          )}

          <div className="step-actions">
            <button type="button" className="button button-quiet" onClick={goBack} disabled={step === 0}>
              <span aria-hidden="true">←</span> Précédent
            </button>
            <button type="button" className="button button-primary" onClick={continueStep}>
              {step === steps.length - 1 ? 'Composer mon repas' : 'Continuer'}
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      </section>

      <p className="privacy-note"><span aria-hidden="true">✦</span> Pas de compte. Pas de données envoyées. Juste votre prochain repas.</p>
    </main>
  )
}

type FoodGroupProps = {
  name: keyof Pick<MealFormValues, 'carbohydrateFoodId' | 'proteinFoodId' | 'fatFoodId'>
  title: string
  description: string
  foods: typeof foodsByCategory.carbohydrate
  value: string
  error?: string
  onSelect: (id: string) => void
}

function FoodGroup({ name, title, description, foods, value, error, onSelect }: FoodGroupProps) {
  return (
    <fieldset className="food-group">
      <legend>
        <span className="food-group-title">{title}</span>
        <span className="food-group-description">{description}</span>
      </legend>
      <div
        className="food-options"
        role="radiogroup"
        aria-label={title}
        aria-describedby={error ? `${name}-error` : undefined}
      >
        {foods.map((food) => (
          <button
            key={food.id}
            type="button"
            role="radio"
            aria-checked={value === food.id}
            tabIndex={value === food.id ? 0 : -1}
            className={`food-option ${value === food.id ? 'is-selected' : ''}`}
            onKeyDown={(event) =>
              handleRadioKeyDown(
                event,
                foods.map((item) => item.id),
                value,
                onSelect,
              )
            }
            onClick={() => onSelect(food.id)}
          >
            <span className="food-radio" aria-hidden="true">{value === food.id ? '•' : ''}</span>
            <span className="food-option-copy">
              <span>{food.name}</span>
              <small>{food.preparationLabel}</small>
            </span>
          </button>
        ))}
      </div>
      <FieldError message={error} id={`${name}-error`} />
      <input type="hidden" name={name} value={value} readOnly />
    </fieldset>
  )
}
