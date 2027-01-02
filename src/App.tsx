import { useChannelSelection } from './hooks/useChannelSelection'
import { ScrollNav } from './components/ScrollNav'
import { ChapterLayout } from './components/ChapterLayout'
import { Chapter1 } from './chapters/Chapter1/Chapter1'
import { Chapter2 } from './chapters/Chapter2/Chapter2'
import { Chapter3 } from './chapters/Chapter3/Chapter3'
import { Chapter4 } from './chapters/Chapter4/Chapter4'
import { Chapter5 } from './chapters/Chapter5/Chapter5'
import { MethodNote } from './components/MethodNote'
import { FINDINGS } from './utils/findings'
import { BasisNote } from './components/BasisNote'
import './App.css'

function App() {
  const selection = useChannelSelection()

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header__inner">
          <h1 className="brand-name">Where the Money Comes From</h1>
          <p className="brand-subtitle">{FINDINGS.headline} Retail out-earns distribution on every dollar, roughly {FINDINGS.retailEdge} more contribution per $1M of incremental revenue (FY2024-2026), and pushing more volume through the giant accounts erodes the very margin that makes them worth having.</p>
          <p className="brand-subtitle" style={{ fontSize: "0.85em" }}>Cinderhaven Provisions is an invented company, and its figures are a synthetic dataset.</p>
        </div>
      </header>

      <ScrollNav />

      <main>
        <ChapterLayout>
          <section id="chapter-1" className="chapter-section">
            <div className="chapter-sticky-header">
              <span className="chapter-number">Chapter 1</span>
              <h2 className="chapter-heading">The Revenue Illusion</h2>
            </div>
            <Chapter1 selection={selection} />
            <BasisNote />
          </section>

          <section id="chapter-2" className="chapter-section">
            <div className="chapter-sticky-header">
              <span className="chapter-number">Chapter 2</span>
              <h2 className="chapter-heading">The Per-Unit Showdown</h2>
            </div>
            <Chapter2 selection={selection} />
            <BasisNote />
          </section>

          <section id="chapter-3" className="chapter-section">
            <div className="chapter-sticky-header">
              <span className="chapter-number">Chapter 3</span>
              <h2 className="chapter-heading">The Hidden Tax of Retail</h2>
            </div>
            <Chapter3 selection={selection} />
            <BasisNote />
          </section>

          <section id="chapter-4" className="chapter-section">
            <div className="chapter-sticky-header">
              <span className="chapter-number">Chapter 4</span>
              <h2 className="chapter-heading">The Scale Trap</h2>
            </div>
            <Chapter4 />
            <BasisNote />
          </section>

          <section id="chapter-5" className="chapter-section">
            <div className="chapter-sticky-header">
              <span className="chapter-number">Chapter 5</span>
              <h2 className="chapter-heading">The Capital Allocation Question</h2>
            </div>
            <Chapter5 />
          </section>

          <section id="method" className="chapter-section">
            <div className="chapter-sticky-header">
              <span className="chapter-number">Method</span>
              <h2 className="chapter-heading">How contribution is measured</h2>
            </div>
            <MethodNote />
          </section>
        </ChapterLayout>
      </main>

      <footer className="app-footer">
        <div className="app-footer__inner">
          <p>Built by <a href="https://lailarallc.com" className="footer-link">Lailara LLC</a>: data operations, data and process hygiene, and business intelligence. <a href="https://lailarallc.com/contact" className="footer-link">Write to me</a>. <a href="https://lailarallc.com/work" className="footer-link">See more examples</a>.</p>
        </div>
      </footer>
    </div>
  )
}

export default App
