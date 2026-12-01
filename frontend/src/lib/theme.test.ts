import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useThemeStore } from '@/lib/theme'

describe('theme store', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.removeAttribute('data-theme')
    useThemeStore.setState({ preference: 'carbon' })
  })

  it('defaults to carbon', async () => {
    vi.resetModules()
    const { useThemeStore: freshStore } = await import('@/lib/theme')
    expect(freshStore.getState().preference).toBe('carbon')
    expect(document.documentElement.getAttribute('data-theme')).toBe('carbon')
  })

  it('sets data-theme and persists the preference on explicit choice', () => {
    useThemeStore.getState().setPreference('field')

    expect(useThemeStore.getState().preference).toBe('field')
    expect(document.documentElement.getAttribute('data-theme')).toBe('field')
    expect(localStorage.getItem('nook-theme')).toBe('field')
  })

  it('maps legacy light, dark, and cyber localStorage values to v3 themes', async () => {
    localStorage.setItem('nook-theme', 'light')
    vi.resetModules()
    const lightMod = await import('@/lib/theme')
    expect(lightMod.useThemeStore.getState().preference).toBe('field')
    expect(document.documentElement.getAttribute('data-theme')).toBe('field')

    localStorage.setItem('nook-theme', 'dark')
    vi.resetModules()
    const darkMod = await import('@/lib/theme')
    expect(darkMod.useThemeStore.getState().preference).toBe('carbon')
    expect(document.documentElement.getAttribute('data-theme')).toBe('carbon')

    localStorage.setItem('nook-theme', 'cyber')
    vi.resetModules()
    const cyberMod = await import('@/lib/theme')
    expect(cyberMod.useThemeStore.getState().preference).toBe('carbon')
    expect(document.documentElement.getAttribute('data-theme')).toBe('carbon')
  })

  it('always applies the Oatis skin, whatever an old version stored', async () => {
    document.documentElement.removeAttribute('data-theme-skin')
    localStorage.setItem('nook-theme-skin', 'telegram')
    vi.resetModules()
    await import('@/lib/theme')

    expect(document.documentElement.getAttribute('data-theme-skin')).toBe('oatis')
  })

  it('ignores a transition origin when view transitions are unavailable', () => {
    useThemeStore.getState().setPreference('field', { x: 10, y: 20 })

    expect(document.documentElement.getAttribute('data-theme')).toBe('field')
    expect(document.documentElement.classList.contains('theme-transition')).toBe(false)
  })
})
