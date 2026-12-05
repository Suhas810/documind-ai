import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowDown, ArrowRight, BrainCircuit, FileText, LockKeyhole, Menu, MessageSquareText,
  SearchCheck, Sparkles, Upload, X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const features = [
  { icon: Upload, title: 'Smart Document Upload', copy: 'Bring PDFs, Word documents, text files, and images into one organized workspace.' },
  { icon: BrainCircuit, title: 'AI-Powered Understanding', copy: 'Let local AI read, interpret, and connect the ideas across your documents.' },
  { icon: MessageSquareText, title: 'Intelligent Question Answering', copy: 'Ask in natural language and get grounded answers with useful source context.' },
  { icon: SearchCheck, title: 'Instant Document Insights', copy: 'Find the details, summaries, and patterns that would otherwise take hours.' },
  { icon: LockKeyhole, title: 'Private Workspace', copy: 'Keep your document workflow close to home with local-first processing.' },
  { icon: Sparkles, title: 'Conversational AI', copy: 'Explore your knowledge through a focused chat built around your files.' },
]

const reveal = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: 'easeOut' as const } },
}

export function Home() {
  const [menuOpen, setMenuOpen] = useState(false)
  const reduceMotion = useReducedMotion()
  const { user } = useAuth()
  const startPath = user ? '/dashboard' : '/register'

  return (
    <main className="landing-page">
      <div className="landing-ambient" aria-hidden="true" />
      <nav className="landing-nav">
        <Link to="/" className="landing-brand">
          <span className="brand-mark"><BrainCircuit size={20} /></span>
          <span>DocuMind <b>AI</b></span>
        </Link>
        <button className="landing-menu-button" onClick={() => setMenuOpen(open => !open)} aria-label={menuOpen ? 'Close menu' : 'Open menu'}>
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        <div className={`landing-links ${menuOpen ? 'landing-links-open' : ''}`}>
          <a href="#home" onClick={() => setMenuOpen(false)}>Home</a>
          <a href="#features" onClick={() => setMenuOpen(false)}>Features</a>
          <a href="#about" onClick={() => setMenuOpen(false)}>About</a>
          <Link to={user ? '/dashboard' : '/login'} onClick={() => setMenuOpen(false)} className="landing-login">Login</Link>
          <Link to={startPath} onClick={() => setMenuOpen(false)} className="landing-nav-cta">Get Started <ArrowRight size={15} /></Link>
        </div>
      </nav>

      <section id="home" className="hero-section">
        <div className="hero-copy">
          <motion.div
            className="hero-eyebrow"
            initial={reduceMotion ? false : 'hidden'}
            animate="visible"
            variants={reveal}
          ><span className="eyebrow-dot" /> YOUR KNOWLEDGE, IN FOCUS</motion.div>
          <motion.h1 initial={reduceMotion ? false : 'hidden'} animate="visible" variants={reveal}>
            Your Documents.<br />Your AI. <span>Your Answers.</span>
          </motion.h1>
          <motion.p className="hero-description" initial={reduceMotion ? false : 'hidden'} animate="visible" variants={reveal}>
            Unlock the power of your documents with AI. Upload, understand and explore your files through natural conversations.
          </motion.p>
          <motion.div className="hero-actions" initial={reduceMotion ? false : 'hidden'} animate="visible" variants={reveal}>
            <Link to={startPath} className="hero-primary">Get Started <ArrowRight size={17} /></Link>
            <a href="#features" className="hero-secondary">Explore Features <ArrowDown size={16} /></a>
          </motion.div>
          <motion.div className="hero-trust" initial={reduceMotion ? false : 'hidden'} animate="visible" variants={reveal}>
            <span className="trust-icon"><LockKeyhole size={14} /></span>
            <span>Private by design</span><i /> <span>Built for your documents</span>
          </motion.div>
        </div>

        <div className="hero-visual" aria-label="Illustration of AI understanding your documents">
          <div className="hero-orbit orbit-one" />
          <div className="hero-orbit orbit-two" />
          <motion.div
            className="ai-orb"
            animate={reduceMotion ? undefined : { y: [0, -12, 0], scale: [1, 1.025, 1] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
          >
            <div className="orb-inner"><BrainCircuit size={44} strokeWidth={1.4} /></div>
            <span className="orb-glint" />
          </motion.div>
          <motion.div className="floating-doc doc-card-one" animate={reduceMotion ? undefined : { y: [0, -8, 0] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}>
            <span className="doc-icon pdf"><FileText size={17} /></span>
            <span><b>Research brief.pdf</b><small>12 pages · Ready to explore</small></span>
            <span className="doc-check">✓</span>
          </motion.div>
          <motion.div className="floating-doc doc-card-two" animate={reduceMotion ? undefined : { y: [0, 9, 0] }} transition={{ duration: 5.8, repeat: Infinity, ease: 'easeInOut' }}>
            <span className="doc-icon notes"><FileText size={17} /></span>
            <span><b>Project notes.docx</b><small>Key ideas, connected</small></span>
          </motion.div>
          <div className="orb-caption"><span className="caption-pulse" /> Your knowledge, connected</div>
          <span className="hero-spark spark-one" /><span className="hero-spark spark-two" /><span className="hero-spark spark-three" />
        </div>
      </section>

      <section id="features" className="features-section">
        <motion.div className="section-heading" initial={reduceMotion ? false : 'hidden'} whileInView="visible" viewport={{ once: true, amount: 0.4 }} variants={reveal}>
          <span className="section-kicker">A BETTER WAY TO WORK WITH FILES</span>
          <h2>Make every document <span>more useful.</span></h2>
          <p>Everything you need to turn a pile of files into a clear, searchable source of knowledge.</p>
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

      <section id="about" className="about-section">
        <div className="about-mark"><BrainCircuit size={24} /></div>
        <div><span className="section-kicker">MEET DOCUMIND AI</span><h2>Your files stay yours.<br /><span>Your insights move forward.</span></h2></div>
        <p>DocuMind brings your documents and AI into one thoughtful workspace. Ask better questions, discover what matters, and keep your focus on the work ahead.</p>
        <Link to={startPath} className="about-link">Explore your workspace <ArrowRight size={16} /></Link>
      </section>

      <footer className="landing-footer">
        <Link to="/" className="landing-brand"><span className="brand-mark"><BrainCircuit size={18} /></span><span>DocuMind <b>AI</b></span></Link>
        <p>Thoughtful answers start with what you know.</p>
        <span>© {new Date().getFullYear()} DocuMind AI</span>
      </footer>
    </main>
  )
}
