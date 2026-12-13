import { Link } from '@tanstack/react-router'
import { useMassMeal } from '../../context/useMassMeal'
import type { FoodNutrition, MacroTargets } from '../../domain/types'

const numberFormat = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 })

function formatNumber(value: number) {
  return numberFormat.format(Math.round(value * 10) / 10)
}

function formatCalories(value: number) {
  return `${Math.round(value).toLocaleString('fr-FR')}`
}

function share(value: number, target: number) {
  return target > 0 ? Math.round((value / target) * 100) : 0
}

function NutritionCard({
  label,
  value,
  unit,
  dailyTarget,
  mealTarget,
  tone,
}: {
  label: string
  value: number | null
  unit: string
  dailyTarget: number | null
  mealTarget: number | null
  tone: string
}) {
  const dailyShare = value === null || dailyTarget === null ? null : share(value, dailyTarget)
  const mealShare = value === null || mealTarget === null ? null : share(value, mealTarget)

  return (
    <article className={`nutrition-card ${tone}`}>
      <div className="nutrition-card-top">
        <span>{label}</span>
        <span className="nutrition-card-mark" aria-hidden="true" />
      </div>
      <div className="nutrition-value">
        {value === null ? '—' : formatNumber(value)}
        {value !== null && <small>{unit}</small>}
      </div>
      <div className="nutrition-card-foot">
        <span>
          {dailyShare === null
            ? value === null
              ? 'Valeur non disponible'
              : 'Apport mesuré'
            : `${dailyShare} % du jour`}
        </span>
        <span>{mealShare === null ? '' : `${mealShare} % cible repas`}</span>
      </div>
      {dailyShare !== null && (
        <div
          className="nutrition-track"
          role="progressbar"
          aria-label={`${label} : part de l’objectif journalier`}
          aria-valuenow={Math.min(dailyShare, 100)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <span style={{ width: `${Math.min(dailyShare, 100)}%` }} />
        </div>
      )}
    </article>
  )
}

function mealMacros(totals: FoodNutrition): MacroTargets {
  return {
    protein: totals.protein,
    carbohydrates: totals.carbohydrates,
    fat: totals.fat,
  }
}

export function ResultPage() {
  const { result } = useMassMeal()

  if (!result) {
    return (
      <main className="result-page empty-result">
        <h1>Votre résultat n’est pas encore prêt.</h1>
        <Link to="/" className="button button-primary">Reprendre le parcours <span aria-hidden="true">→</span></Link>
      </main>
    )
  }

  const macros = mealMacros(result.totals)
  const macroCards = [
    { key: 'protein', label: 'Protéines', value: macros.protein, daily: result.targets.dailyMacros.protein, meal: result.targets.mealMacros.protein, tone: 'tone-protein', unit: 'g' },
    { key: 'carbohydrates', label: 'Glucides', value: macros.carbohydrates, daily: result.targets.dailyMacros.carbohydrates, meal: result.targets.mealMacros.carbohydrates, tone: 'tone-carbs', unit: 'g' },
    { key: 'fat', label: 'Lipides', value: macros.fat, daily: result.targets.dailyMacros.fat, meal: result.targets.mealMacros.fat, tone: 'tone-fat', unit: 'g' },
  ]
  const macroEnergy = [
    { label: 'Protéines', calories: macros.protein * 4, tone: 'protein' },
    { label: 'Glucides', calories: macros.carbohydrates * 4, tone: 'carbs' },
    { label: 'Lipides', calories: macros.fat * 9, tone: 'fat' },
  ]
  const macroEnergyTotal = macroEnergy.reduce((sum, item) => sum + item.calories, 0)

  return (
    <main className="result-page">
      <div className="result-heading">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> VOTRE COMPOSITION</div>
          <h1>Un repas pensé<br /><em>pour vos objectifs.</em></h1>
          <p>Les valeurs ci-dessous décrivent ce repas. Les cibles quotidiennes sont indiquées séparément.</p>
        </div>
        <Link to="/" className="button button-outline">
          <span aria-hidden="true">←</span> Modifier mes réponses
        </Link>
      </div>

      <section className="result-summary" aria-label="Valeurs nutritionnelles du repas">
        <NutritionCard
          label="Énergie du repas"
          value={result.totals.calories}
          unit="kcal"
          dailyTarget={result.targets.dailyCalories}
          mealTarget={result.targets.mealCalories}
          tone="tone-energy"
        />
        {macroCards.map((card) => (
          <NutritionCard
            key={card.key}
            label={card.label}
            value={card.value}
            unit={card.unit}
            dailyTarget={card.daily}
            mealTarget={card.meal}
            tone={card.tone}
          />
        ))}
        <NutritionCard
          label="Fibres"
          value={result.totals.fiber}
          unit="g"
          dailyTarget={null}
          mealTarget={null}
          tone="tone-fiber"
        />
      </section>

      <section className="distribution-card" aria-labelledby="distribution-title">
        <div className="distribution-heading">
          <div>
            <div className="section-kicker">RÉPARTITION ESTIMÉE DES MACROS</div>
            <h2 id="distribution-title">Énergie par macronutriment</h2>
          </div>
          <span>Convention 4 / 4 / 9 kcal·g⁻¹</span>
        </div>
        <div
          className="distribution-bar"
          role="img"
          aria-label={`Répartition estimée : protéines ${share(macroEnergy[0].calories, macroEnergyTotal)} %, glucides ${share(macroEnergy[1].calories, macroEnergyTotal)} %, lipides ${share(macroEnergy[2].calories, macroEnergyTotal)} %`}
        >
          {macroEnergy.map((item) => (
            <span
              key={item.tone}
              className={`distribution-segment distribution-${item.tone}`}
              style={{ width: `${macroEnergyTotal > 0 ? (item.calories / macroEnergyTotal) * 100 : 0}%` }}
            />
          ))}
        </div>
        <div className="distribution-legend">
          {macroEnergy.map((item) => (
            <div key={item.tone} className="distribution-legend-item">
              <span className={`distribution-dot distribution-${item.tone}`} />
              <span>{item.label}</span>
              <strong>{share(item.calories, macroEnergyTotal)} %</strong>
              <small>{formatCalories(item.calories)} kcal</small>
            </div>
          ))}
        </div>
      </section>

      <section className="result-grid">
        <div className="meal-panel">
          <div className="panel-heading">
            <div>
              <div className="section-kicker">01 / DANS VOTRE ASSIETTE</div>
              <h2>Les ingrédients</h2>
            </div>
            <span className="serving-note">Quantités avant préparation*</span>
          </div>
          <div className="meal-items">
            {result.items.map((item, index) => (
              <article className="meal-item" key={item.food.id}>
                <div className={`meal-item-index index-${index + 1}`}>0{index + 1}</div>
                <div className="meal-item-main">
                  <h3>{item.food.name}</h3>
                  <p>{item.food.preparationLabel}</p>
                </div>
                <div className="meal-item-amount">
                  <strong>{formatNumber(item.grams)}<small> g</small></strong>
                  <span>{formatCalories(item.nutrition.calories)} kcal</span>
                </div>
                <details className="food-source">
                  <summary aria-label={`Détails nutritionnels et source pour ${item.food.name}`}>Détails & source</summary>
                  <div className="food-source-details">
                    <span>
                      P {formatNumber(item.nutrition.protein)} g · G {formatNumber(item.nutrition.carbohydrates)} g · L {formatNumber(item.nutrition.fat)} g
                    </span>
                    {item.food.nutritionPer100g.fiberNote && (
                      <span>Fibres dans la fiche source : {item.food.nutritionPer100g.fiberNote} / 100 g</span>
                    )}
                    <a href={item.food.source.url} target="_blank" rel="noreferrer">
                      {item.food.source.name} · {item.food.source.record}
                    </a>
                  </div>
                </details>
              </article>
            ))}
          </div>
          <p className="panel-footnote">
            * Poids selon l’état indiqué pour chaque aliment. Les valeurs sont calculées depuis les sources affichées, pour 100 g.
          </p>
        </div>

        <aside className="daily-panel">
          <div className="section-kicker">02 / REPÈRES QUOTIDIENS</div>
          <h2>Votre estimation</h2>
          <div className="daily-stat">
            <span>Métabolisme basal estimé</span>
            <strong>{formatCalories(result.targets.bmr)} <small>kcal / j</small></strong>
          </div>
          <div className="daily-stat">
            <span>Dépense quotidienne estimée</span>
            <strong>{formatCalories(result.targets.tdee)} <small>kcal / j</small></strong>
          </div>
          <div className="surplus-callout">
            <span className="surplus-icon" aria-hidden="true">↗</span>
            <span>
              <small>SURPLUS POUR LA PRISE DE MASSE</small>
              <strong>+{formatCalories(result.targets.surplus)} <i>kcal / jour</i></strong>
            </span>
          </div>
          <div className="daily-target">
            <span>Objectif quotidien estimé</span>
            <strong>{formatCalories(result.targets.dailyCalories)} <small>kcal</small></strong>
          </div>
          <div className="meal-share">
            <span>Ce repas représente</span>
            <strong>{share(result.totals.calories, result.targets.dailyCalories)}<small> %</small></strong>
            <span>de l’objectif calorique journalier</span>
          </div>
        </aside>
      </section>

      <div className="calorie-note">
        <span className="note-symbol" aria-hidden="true">i</span>
        <p>
          Les macros du repas visent un tiers de vos cibles journalières. L’énergie affichée est additionnée depuis les fiches alimentaires et peut différer de la cible estimée de{' '}
          <strong>{result.calorieDifference > 0 ? '+' : ''}{formatCalories(result.calorieDifference)} kcal</strong> en raison des profils réels des aliments et des conventions de calcul.
        </p>
      </div>
      <p className="medical-disclaimer">
        BMR et dépense énergétique sont des estimations. Ce résultat ne remplace pas un avis médical ou diététique.
      </p>
      <Link to="/" className="button button-primary result-edit-bottom"><span aria-hidden="true">←</span> Ajuster mon repas</Link>
    </main>
  )
}
