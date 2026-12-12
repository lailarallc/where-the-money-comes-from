import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ScrollNav } from './ScrollNav'

const IDS = ['chapter-1', 'chapter-2', 'chapter-3', 'chapter-4', 'chapter-5']

beforeAll(() => {
  // jsdom has neither of these
  globalThis.IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() { return [] }
  } as unknown as typeof IntersectionObserver
  Element.prototype.scrollIntoView = vi.fn()
})

beforeEach(() => {
  document.body.innerHTML = ''
  for (const id of IDS) {
    const s = document.createElement('section')
    s.id = id
    document.body.appendChild(s)
  }
  vi.mocked(Element.prototype.scrollIntoView).mockClear()
})

describe('ScrollNav compact menu', () => {
  it('toggle is a button wired with aria-expanded and aria-controls', () => {
    render(<ScrollNav />)
    const toggle = screen.getByRole('button', { name: 'Chapters' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    const list = document.getElementById(toggle.getAttribute('aria-controls')!)
    expect(list).not.toBeNull()
    expect(list).not.toBeVisible()
  })

  it('opens the list, and choosing a chapter scrolls to it and closes the list', async () => {
    const user = userEvent.setup()
    render(<ScrollNav />)
    const toggle = screen.getByRole('button', { name: 'Chapters' })
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    const list = document.getElementById(toggle.getAttribute('aria-controls')!)!
    expect(list).toBeVisible()
    const items = list.querySelectorAll('button')
    expect(Array.from(items).map(b => b.textContent)).toEqual([
      '1Revenue Illusion', '2Per-Unit Showdown', '3Hidden Tax', '4Scale Trap', '5Capital Allocation',
    ])
    await user.click(items[2])
    const scrolled = vi.mocked(Element.prototype.scrollIntoView).mock.contexts[0] as Element
    expect(scrolled.id).toBe('chapter-3')
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(list).not.toBeVisible()
    expect(toggle).toHaveFocus()
  })

  it('is keyboard operable and closes on Escape with focus back on the toggle', async () => {
    const user = userEvent.setup()
    render(<ScrollNav />)
    const toggle = screen.getByRole('button', { name: 'Chapters' })
    toggle.focus()
    await user.keyboard('{Enter}')
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    const list = document.getElementById(toggle.getAttribute('aria-controls')!)!
    list.querySelector('button')!.focus()
    await user.keyboard('{Escape}')
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(list).not.toBeVisible()
    expect(toggle).toHaveFocus()
  })
})
