import { useState, useEffect, useRef } from 'react'
import './ScrollNav.css'

const CHAPTERS = [
  { id: 'chapter-1', number: 1, label: 'Revenue Illusion' },
  { id: 'chapter-2', number: 2, label: 'Per-Unit Showdown' },
  { id: 'chapter-3', number: 3, label: 'Hidden Tax' },
  { id: 'chapter-4', number: 4, label: 'Scale Trap' },
  { id: 'chapter-5', number: 5, label: 'Capital Allocation' },
]

const COMPACT_LIST_ID = 'scroll-nav-compact-list'

/**
 * Floating chapter nav fixed to the right edge of the viewport.
 * Uses IntersectionObserver to highlight the current chapter.
 * Click to smooth-scroll to a chapter section.
 *
 * Above 1300px: the dot rail, revealed after the first 200px of scroll.
 * At 1300px and below the rail has no room, so a compact "Chapters" toggle
 * (always shown, bottom-right) opens the same list instead.
 */
export function ScrollNav() {
  const [activeChapter, setActiveChapter] = useState(1)
  const [visible, setVisible] = useState(false)
  const [open, setOpen] = useState(false)
  const compactRef = useRef<HTMLDivElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const sections = CHAPTERS.map(ch =>
      document.getElementById(ch.id)
    ).filter(Boolean) as HTMLElement[]

    if (sections.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = entry.target.id
            const ch = CHAPTERS.find(c => c.id === id)
            if (ch) setActiveChapter(ch.number)
          }
        }
      },
      { rootMargin: '-20% 0px -60% 0px' }
    )

    sections.forEach(s => observer.observe(s))

    // Show nav after first scroll past the header
    const handleScroll = () => {
      setVisible(window.scrollY > 200)
    }
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })

    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', handleScroll)
    }
  }, [])

  // Compact list: Escape closes and returns focus to the toggle; a press outside closes.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        toggleRef.current?.focus()
      }
    }
    const onPointer = (e: PointerEvent) => {
      if (compactRef.current && !compactRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [open])

  const handleClick = (id: string) => {
    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const handleCompactClick = (id: string) => {
    setOpen(false)
    toggleRef.current?.focus()
    handleClick(id)
  }

  return (
    <>
      <nav
        className={`scroll-nav${visible ? ' scroll-nav--visible' : ''}`}
        aria-label="Chapter navigation"
      >
        <ol className="scroll-nav__list">
          {CHAPTERS.map(ch => (
            <li key={ch.number}>
              <button
                className={`scroll-nav__item${activeChapter === ch.number ? ' scroll-nav__item--active' : ''}`}
                onClick={() => handleClick(ch.id)}
                aria-current={activeChapter === ch.number ? 'true' : undefined}
                title={ch.label}
              >
                <span className="scroll-nav__dot" />
                <span className="scroll-nav__label">{ch.label}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <nav className="scroll-nav-compact" aria-label="Chapters" ref={compactRef}>
        <ol
          id={COMPACT_LIST_ID}
          className="scroll-nav-compact__list"
          hidden={!open}
        >
          {CHAPTERS.map(ch => (
            <li key={ch.number}>
              <button
                type="button"
                className={`scroll-nav-compact__item${activeChapter === ch.number ? ' scroll-nav-compact__item--active' : ''}`}
                onClick={() => handleCompactClick(ch.id)}
                aria-current={activeChapter === ch.number ? 'true' : undefined}
              >
                <span className="scroll-nav-compact__number">{ch.number}</span>
                {ch.label}
              </button>
            </li>
          ))}
        </ol>
        <button
          type="button"
          ref={toggleRef}
          className="scroll-nav-compact__toggle"
          aria-expanded={open}
          aria-controls={COMPACT_LIST_ID}
          onClick={() => setOpen(o => !o)}
        >
          Chapters
        </button>
      </nav>
    </>
  )
}
