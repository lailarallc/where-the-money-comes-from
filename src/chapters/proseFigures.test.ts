// No chapter types a figure the data can move. Everything that says which channel wins, or by how much, comes from
// src/utils/findings.ts, whose own test holds each sentence to the generated data. What is left typed is an assumption.
import { describe, it, expect } from 'vitest'
import method from '../data/method.json'
import appSrc from '../App.tsx?raw'
import ch1Src from './Chapter1/Chapter1.tsx?raw'
import ch2Src from './Chapter2/Chapter2.tsx?raw'
import ch3Src from './Chapter3/Chapter3.tsx?raw'
import ch4Src from './Chapter4/Chapter4.tsx?raw'
import ch5Src from './Chapter5/Chapter5.tsx?raw'

const TYPED_FIGURE = /\$\d[\d,.]*\d(?!M)|\b\d[\d,.]* ?(?:cents|million|units)\b|\b\d[\d.]*%|\b(?:two|three|four|five|six|seven) (?:more cents|margin points|times)\b/g
const prose = (src: string) => src.replace(/\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/(?:width|height|fontSize): *["'][^"']*["']/g, '')

describe('chapter prose types no figure the data can move', () => {
  it.each([['App', appSrc], ['Chapter 1', ch1Src], ['Chapter 2', ch2Src], ['Chapter 3', ch3Src], ['Chapter 4', ch4Src], ['Chapter 5', ch5Src]])('%s', (_, src) => {
    const typed = (prose(src).match(TYPED_FIGURE) ?? []).filter((f) => f !== `$${method.labour_rate}`)
    expect(typed).toEqual([])
  })

  it('the check catches the figures it replaced', () => {
    for (const old of ['roughly 51 cents per', '51% retail versus', 'about $1.86 in', 'near 5.3 million units', 'five more cents', '$54,000 more']) {
      expect(old.match(TYPED_FIGURE), old).not.toBeNull()
    }
  })

  it('Chapter 3 dispute labour assumption', () => {
    expect(ch3Src).toContain(`${method.labour_hours_per_chargeback} hours at $${method.labour_rate}`)
  })
})
