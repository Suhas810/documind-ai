import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowDown, ArrowRight, BrainCircuit, Check, Cpu, FileText, FolderOpen,
  LockKeyhole, Menu, MessageSquareText, Moon, SearchCheck, ShieldCheck,
  Sun, Upload, X,
} from '../icons'
import { useAuth } from '../context/AuthContext'

const features = [
  { icon: Upload, title: 'Upload with context', copy: 'Add PDF, DOCX, TXT, and image files to a single organized workspace.' },
  { icon: BrainCircuit, title: 'Understand the document', copy: 'Use local AI to read and connect the ideas inside your selected files.' },
  { icon: MessageSquareText, title: 'Ask in natural language', copy: 'Get direct answers grounded by the document context you attach.' },
  { icon: SearchCheck, title: 'Find what matters', copy: 'Locate key facts, summaries, and important details without manual scanning.' },
  { icon: FolderOpen, title: 'Keep files organized', copy: 'Search, filter, sort, preview, and manage your uploaded knowledge base.' },
  { icon: ShieldCheck, title: 'Work with privacy', copy: 'Document processing and AI generation run locally with Ollama and FastAPI.' },
]

const reveal = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const } },
}

export function Home() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeSection, setActiveSection] = useState('home')
  const [theme, setTheme] = useState<'dark' | 'light'>(() =>
    document.documentElement.dataset.landingTheme === 'light' ? 'light' : 'dark',
  )
  const reduceMotion = useReducedMotion()
  const { user } = useAuth()
  const startPath = user ? '/dashboard' : '/register'

  useEffect(() => {
    document.documentElement.dataset.landingTheme = theme
    localStorage.setItem('documind-landing-theme', theme)
  }, [theme])

  useEffect(() => {
    const sections = ['home', 'features', 'how-it-works', 'use-cases', 'technology', 'about', 'faq']
      .map(id => document.getElementById(id))
      .filter((section): section is HTMLElement => Boolean(section))
    const observer = new IntersectionObserver(entries => {
      const visible = entries
        .filter(entry => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
      if (visible?.target.id) setActiveSection(visible.target.id)
    }, { rootMargin: '-25% 0px -55%', threshold: [0.05, 0.25, 0.5] })
    sections.forEach(section => observer.observe(section))
    return () => observer.disconnect()
  }, [])

  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <main className="landing-page" data-theme={theme}>
      <nav className="landing-nav" aria-label="Primary navigation">
        <Link to="/" className="landing-brand">
          <span className="brand-mark"><BrainCircuit size={20} /></span>
          <span>DocuMind <b>AI</b></span>
        </Link>
        <div className="landing-nav-content">
          <div className={`landing-links ${menuOpen ? 'landing-links-open' : ''}`}>
            {[
              ['home', 'Home'], ['features', 'Features'], ['how-it-works', 'How it works'],
              ['use-cases', 'Use cases'], ['technology', 'Technology'], ['about', 'About'], ['faq', 'FAQ'],
            ].map(([id, label]) => (
              <a key={id} href={`#${id}`} className={activeSection === id ? 'active' : ''} onClick={closeMenu}>{label}</a>
            ))}
          </div>
          <div className="landing-nav-actions">
            <button
              type="button"
              className="landing-theme-toggle"
              onClick={() => setTheme(current => current === 'dark' ? 'light' : 'dark')}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <Link to={user ? '/dashboard' : '/login'} className="landing-login">Sign in</Link>
            <Link to={startPath} className="landing-nav-cta">Get started <ArrowRight size={15} /></Link>
          </div>
        </div>
        <button
          className="landing-menu-button"
          onClick={() => setMenuOpen(open => !open)}
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </nav>

      <section id="home" className="hero-section">
        <div className="hero-copy">
          <motion.div
            className="hero-eyebrow"
            initial={reduceMotion ? false : 'hidden'}
            animate="visible"
            variants={reveal}
          ><span className="eyebrow-dot" /> AI-powered document intelligence</motion.div>
          <motion.h1 initial={reduceMotion ? false : 'hidden'} animate="visible" variants={reveal}>
            Your documents.<br /><span>Understood by AI.</span>
          </motion.h1>
          <motion.p className="hero-description" initial={reduceMotion ? false : 'hidden'} animate="visible" variants={reveal}>
            Upload your documents, ask questions in natural language, and turn complex information into clear answers and useful insights.
          </motion.p>
          <motion.div className="hero-actions" initial={reduceMotion ? false : 'hidden'} animate="visible" variants={reveal}>
            <Link to={startPath} className="hero-primary">Get started <ArrowRight size={17} /></Link>
            <Link to={user ? '/dashboard' : '/login'} className="hero-secondary">Explore live demo <ArrowDown size={16} /></Link>
          </motion.div>
          <motion.div className="hero-trust" initial={reduceMotion ? false : 'hidden'} animate="visible" variants={reveal}>
            <span className="trust-icon"><LockKeyhole size={14} /></span>
            <span>PDF</span><i /><span>DOCX</span><i /><span>TXT</span>
          </motion.div>
        </div>

        <motion.div
          className="product-preview"
          initial={reduceMotion ? false : { opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.75, ease: [0.22, 1, 0.36, 1] }}
          aria-label="Preview of the DocuMind AI workspace"
        >
          <div className="preview-sidebar">
            <div className="preview-brand"><span><BrainCircuit size={15} /></span><b>DocuMind</b></div>
            <div className="preview-nav-item active"><MessageSquareText size={13} /><span>New chat</span></div>
            <div className="preview-nav-item"><FolderOpen size={13} /><span>Documents</span></div>
            <div className="preview-nav-item"><SearchCheck size={13} /><span>History</span></div>
            <div className="preview-storage">
              <div><span>Workspace</span><b>68%</b></div>
              <i><span /></i>
            </div>
          </div>
          <div className="preview-workspace">
            <header className="preview-header">
              <div><span>Workspace</span><b>Document chat</b></div>
              <div className="preview-avatar">S</div>
            </header>
            <div className="preview-chat">
              <div className="preview-message preview-user">What are the key findings in the research brief?</div>
              <div className="preview-answer">
                <span className="preview-answer-icon"><BrainCircuit size={13} /></span>
                <div>
                  <b>DocuMind AI</b>
                  <p>The brief highlights three main findings: local document search improves retrieval, source references keep answers verifiable, and private processing reduces data exposure.</p>
                  <div className="preview-sources">
                    <span><FileText size={11} /> Research brief.pdf</span>
                    <span>p. 12</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="preview-composer">
              <span>Ask about your documents...</span>
              <button type="button" aria-label="Send preview question"><ArrowRight size={14} /></button>
            </div>
          </div>
        </motion.div>
      </section>

      <section id="features" className="features-section">
        <motion.div className="section-heading" initial={reduceMotion ? false : 'hidden'} whileInView="visible" viewport={{ once: true, amount: 0.4 }} variants={reveal}>
          <span className="section-kicker">A better way to work with files</span>
          <h2>Make every document <span>more useful</span></h2>
          <p>Bring understanding, conversation, and document management into one focused workspace.</p>
        </motion.div>
        <div className="feature-grid">
          {features.map(({ icon: Icon, title, copy }, index) => (
            <motion.article
              key={title}
              className="feature-card"
              initial={reduceMotion ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: reduceMotion ? 0 : 0.42, delay: reduceMotion ? 0 : index * 0.06 }}
              whileHover={reduceMotion ? undefined : { y: -4 }}
            >
              <span className="feature-icon"><Icon size={19} /></span>
              <h3>{title}</h3>
              <p>{copy}</p>
            </motion.article>
          ))}
        </div>
      </section>

      <section id="how-it-works" className="workflow-section">
        <motion.div className="section-heading section-heading-left" initial={reduceMotion ? false : 'hidden'} whileInView="visible" viewport={{ once: true, amount: 0.4 }} variants={reveal}>
          <span className="section-kicker">How it works</span>
          <h2>From file to insight in <span>three steps</span></h2>
        </motion.div>
        <div className="workflow-grid">
          {[
            ['01', 'Upload', 'Add PDFs, DOCX, TXT, or supported images to your local workspace.', Upload],
            ['02', 'Select context', 'Choose one or more documents before starting a conversation.', FolderOpen],
            ['03', 'Ask and verify', 'Receive an answer and follow its document source references.', SearchCheck],
          ].map(([number, title, copy, Icon]) => (
            <article className="workflow-step" key={String(number)}>
              <span className="workflow-number">{String(number)}</span>
              <div className="workflow-icon">{(() => { const StepIcon = Icon as typeof Upload; return <StepIcon size={20} /> })()}</div>
              <h3>{String(title)}</h3>
              <p>{String(copy)}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="use-cases" className="use-cases-section">
        <motion.div className="use-cases-copy" initial={reduceMotion ? false : 'hidden'} whileInView="visible" viewport={{ once: true, amount: 0.35 }} variants={reveal}>
          <span className="section-kicker">Built for real work</span>
          <h2>Turn reading into <span>decisions</span></h2>
          <p>DocuMind helps people spend less time searching and more time understanding what matters.</p>
        </motion.div>
        <div className="use-case-list">
          {[
            ['Research and analysis', 'Summarize reports, extract findings, and compare document content.'],
            ['Study and learning', 'Explain complex concepts and ask focused questions about course material.'],
            ['Business documents', 'Review policies, briefs, proposals, and internal documentation.'],
            ['Personal knowledge', 'Organize notes and quickly retrieve useful details from saved files.'],
          ].map(([title, copy]) => (
            <article key={title}><Check size={16} /><div><h3>{title}</h3><p>{copy}</p></div></article>
          ))}
        </div>
      </section>

      <section id="technology" className="technology-section">
        <motion.div className="technology-copy" initial={reduceMotion ? false : 'hidden'} whileInView="visible" viewport={{ once: true, amount: 0.35 }} variants={reveal}>
          <span className="section-kicker">Technology</span>
          <h2>A focused stack for <span>local intelligence</span></h2>
          <p>The experience combines a modern React interface with FastAPI, local document processing, and Ollama-powered generation.</p>
        </motion.div>
        <div className="technology-list">
          {[
            [Cpu, 'React + TypeScript', 'A responsive Vite interface'],
            [BrainCircuit, 'FastAPI backend', 'Document and chat API routes'],
            [LockKeyhole, 'Ollama runtime', 'Local DeepSeek-R1 generation'],
            [FileText, 'Document processing', 'PDF, DOCX, TXT, and OCR support'],
          ].map(([Icon, title, copy]) => (
            <article key={String(title)}>
              <span>{(() => { const TechnologyIcon = Icon as typeof Cpu; return <TechnologyIcon size={18} /> })()}</span>
              <div><h3>{String(title)}</h3><p>{String(copy)}</p></div>
            </article>
          ))}
        </div>
      </section>

      <section id="about" className="about-section">
        <div className="about-copy">
          <span className="section-kicker">Meet DocuMind AI</span>
          <h2>Your files stay yours.<br /><span>Your insights move forward.</span></h2>
        </div>
        <div className="about-detail">
          <p>DocuMind brings your documents and local AI into one thoughtful workspace. Ask better questions, discover what matters, and keep your focus on the work ahead.</p>
          <Link to={startPath} className="about-link">Explore your workspace <ArrowRight size={16} /></Link>
        </div>
      </section>

      <section id="faq" className="faq-section">
        <div className="section-heading">
          <span className="section-kicker">Frequently asked questions</span>
          <h2>Good to <span>know</span></h2>
        </div>
        <div className="faq-list">
          {[
            ['Which document formats are supported?', 'The workspace supports PDF, DOCX, TXT, PNG, JPG, JPEG, and WEBP files. Uploads are limited to 25 MB per file.'],
            ['Does DocuMind use a local AI model?', 'Yes. When Ollama is running, the backend uses the configured local DeepSeek-R1 model for document-aware answers.'],
            ['Can I select more than one document?', 'The chat workspace lets you attach uploaded documents or select existing files as context for a question.'],
            ['Is this a hosted or local application?', 'This version runs locally in your environment with browser-local demo authentication and local FastAPI, storage, and Ollama services.'],
          ].map(([question, answer]) => (
            <details key={question}>
              <summary>{question}<span aria-hidden="true">+</span></summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="landing-footer">
        <Link to="/" className="landing-brand"><span className="brand-mark"><BrainCircuit size={18} /></span><span>DocuMind <b>AI</b></span></Link>
        <p>Thoughtful answers start with what you know.</p>
        <span>© {new Date().getFullYear()} DocuMind AI</span>
      </footer>
    </main>
  )
}
