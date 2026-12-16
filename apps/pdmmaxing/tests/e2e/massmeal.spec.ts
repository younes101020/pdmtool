import { expect, test } from '@playwright/test'

test('completes the stepper, generates a meal, and allows changes', async ({ page }) => {
  await page.goto('/')

  await page.getByLabel('Taille').fill('180')
  await page.getByRole('button', { name: 'Continuer' }).click()
  await page.getByRole('radio', { name: /Élevé/ }).click()
  await page.getByRole('button', { name: 'Continuer' }).click()
  await page.getByRole('radio', { name: /Pâtes/ }).click()
  await page.getByRole('radio', { name: /Saumon/ }).click()
  await page.getByRole('radio', { name: /Avocat/ }).click()
  await page.getByRole('button', { name: 'Composer mon repas' }).click()

  await expect(page.getByRole('heading', { name: /Les ingrédients/ })).toBeVisible()
  await expect(page.getByText('Saumon', { exact: true })).toBeVisible()
  await expect(page.getByText('Ce repas représente')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Énergie par macronutriment' })).toBeVisible()
  const firstResult = await page.locator('.result-grid').innerText()

  await page.getByRole('link', { name: /Modifier mes réponses/ }).click()
  await expect(page.getByLabel('Taille')).toHaveValue('180')
  await page.getByLabel('Poids actuel').fill('72')
  await page.getByRole('button', { name: 'Continuer' }).click()
  await page.getByRole('button', { name: 'Continuer' }).click()
  await page.getByRole('button', { name: 'Composer mon repas' }).click()

  await expect(page.getByRole('heading', { name: /Les ingrédients/ })).toBeVisible()
  await expect(page.locator('.result-grid')).not.toHaveText(firstResult)
})

test('validates input and keeps the wizard usable at a mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')

  await page.getByLabel('Taille').fill('90')
  await page.getByRole('button', { name: 'Continuer' }).click()
  await expect(page.getByText('La taille doit être comprise entre 130 et 220 cm.')).toBeVisible()

  await page.getByLabel('Taille').fill('175')
  await page.getByRole('button', { name: 'Continuer' }).click()
  await expect(page.getByText('02 — Activité physique')).toBeVisible()
  const widths = await page.evaluate(() => ({
    body: document.body.scrollWidth,
    viewport: document.documentElement.clientWidth,
  }))
  expect(widths.body).toBeLessThanOrEqual(widths.viewport)
})

test('loads the manifest and essential screens after going offline', async ({ page, context }) => {
  await page.goto('/')
  await page.waitForFunction(() => 'serviceWorker' in navigator)
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)

  const manifest = await page.evaluate(async () => {
    const response = await fetch('/manifest.webmanifest')
    return response.json() as Promise<{ name: string; display: string }>
  })
  expect(manifest.name).toContain('MassMeal')
  expect(manifest.display).toBe('standalone')

  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: /Construisez votre/ })).toBeVisible()
  await expect(page.getByLabel('Taille')).toBeVisible()
  await context.setOffline(false)
})
