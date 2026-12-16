import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider } from '@tanstack/react-router'
import { describe, expect, it } from 'vitest'
import { MassMealProvider } from '../../context/MassMealContext'
import { createAppRouter } from '../../routes'

function renderWizard() {
  return render(
    <MassMealProvider>
      <RouterProvider router={createAppRouter('/')} />
    </MassMealProvider>,
  )
}

describe('wizard flow', () => {
  it('validates the physical step before continuing', async () => {
    const user = userEvent.setup()
    renderWizard()

    const height = await screen.findByLabelText(/Taille/)
    await user.clear(height)
    await user.click(screen.getByRole('button', { name: /Continuer/ }))

    expect(await screen.findByText('Saisissez votre taille en centimètres.')).toBeVisible()
    await user.type(height, '90')
    await user.click(screen.getByRole('button', { name: /Continuer/ }))
    expect(await screen.findByText('La taille doit être comprise entre 130 et 220 cm.')).toBeVisible()
    expect(screen.getByText('01 — Informations physiques')).toBeVisible()
    await user.clear(height)
    await user.type(height, '180')
    await user.click(await screen.findByRole('button', { name: 'Continuer' }))
    expect(await screen.findByText('02 — Activité physique')).toBeVisible()
  })

  it('keeps choices when navigating backward and generates a result', async () => {
    const user = userEvent.setup()
    renderWizard()

    await user.click(await screen.findByRole('button', { name: 'Continuer' }))
    const highActivity = screen.getByRole('radio', { name: /Élevé/ })
    await user.click(highActivity)
    await user.click(await screen.findByRole('button', { name: 'Continuer' }))
    expect(await screen.findByText('03 — Sources de macros')).toBeVisible()

    await user.click(screen.getByRole('button', { name: /Précédent/ }))
    await waitFor(() => expect(highActivity).toHaveAttribute('aria-checked', 'true'))
    await user.click(await screen.findByRole('button', { name: 'Continuer' }))
    await user.click(screen.getByRole('button', { name: /Composer mon repas/ }))

    expect(await screen.findByRole('heading', { name: /Les ingrédients/ })).toBeVisible()
    expect(screen.getByText('Blanc de poulet')).toBeVisible()
  })

  it('supports arrow-key selection in the activity cards', async () => {
    const user = userEvent.setup()
    renderWizard()

    await user.click(await screen.findByRole('button', { name: 'Continuer' }))
    const moderate = screen.getByRole('radio', { name: /Modéré/ })
    moderate.focus()
    await user.keyboard('{ArrowRight}')

    const high = screen.getByRole('radio', { name: /Élevé/ })
    expect(high).toHaveAttribute('aria-checked', 'true')
    expect(high).toHaveFocus()
  })

  it('explains when selected foods cannot reach all three macro targets', async () => {
    const user = userEvent.setup()
    renderWizard()

    await user.click(await screen.findByRole('button', { name: 'Continuer' }))
    await user.click(await screen.findByRole('button', { name: 'Continuer' }))
    const oats = await screen.findByRole('radio', { name: /Flocons d’avoine/ })
    const eggs = await screen.findByRole('radio', { name: /Œufs entiers/ })
    const eggYolk = await screen.findByRole('radio', { name: /Jaune d’œuf/ })

    await user.click(oats)
    expect(oats).toHaveAttribute('aria-checked', 'true')
    await user.click(eggs)
    expect(eggs).toHaveAttribute('aria-checked', 'true')
    await user.click(eggYolk)
    expect(eggYolk).toHaveAttribute('aria-checked', 'true')
    await user.click(screen.getByRole('button', { name: /Composer mon repas/ }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Cette combinaison ne permet pas d’atteindre les trois objectifs',
    )
    expect(screen.getByText('03 — Sources de macros')).toBeVisible()
  })
})
