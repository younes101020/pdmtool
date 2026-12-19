import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { App } from './App'
import { getMassMealUrl, getPhysiqUrl } from './appLinks'

describe('hub homepage', () => {
  it('lists MassMeal and links to its local development URL by default', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: /Vos applications/ })).toBeVisible()
    expect(screen.getByRole('link', { name: 'Ouvrir MassMeal' })).toHaveAttribute(
      'href',
      'http://127.0.0.1:5173/',
    )
    expect(screen.getByRole('link', { name: 'Ouvrir PHYSIQ' })).toHaveAttribute(
      'href',
      'http://127.0.0.1:5175/',
    )
  })

  it('uses the configured MassMeal URL and falls back when it is blank', () => {
    expect(getMassMealUrl(' https://massmeal.example/ ')).toBe('https://massmeal.example/')
    expect(getMassMealUrl('  ')).toBe('http://127.0.0.1:5173/')
    expect(getPhysiqUrl(' https://physiq.example/ ')).toBe('https://physiq.example/')
    expect(getPhysiqUrl('  ')).toBe('http://127.0.0.1:5175/')
  })
})
