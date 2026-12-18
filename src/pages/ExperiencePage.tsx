import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ChevronDown, InstagramIcon as Instagram, MessageCircle } from 'lucide-react'
import { WhatsAppIcon } from '../components/BrandIcons'
import { whatsappLink } from '../data'
import { useCatalog } from '../catalog'
import './experience.css'

/* ------------------------------------------------------------------ */
/* layout system (OVRA-style design frames)                            */
/* ------------------------------------------------------------------ */
const FRAME_L = { W: 1440, H: 810 }
const FRAME_P = { W: 390, H: 844 }

type Geom = { X: number; Y: number; S: number; port: boolean; vw: number; vh: number }

function readGeom(): Geom {
  const vw = window.innerWidth
  const vh = window.innerHeight
  const port = vw / vh < 1.05 || vw < 820
  const f = port ? FRAME_P : FRAME_L
  const X = vw / f.W
  const Y = vh / f.H
  return { X, Y, S: Math.min(X, Y), port, vw, vh }
}

/* seeded random (LCG) for strip staggers */
function lcg(seedInit: number) {
  let s = seedInit % 233280
  return () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}

/* ------------------------------------------------------------------ */
/* Giant word built of animated vertical strips                        */
/* ------------------------------------------------------------------ */
type WordPhase = 'in' | 'out-up' | 'out-down'

function GiantWord({ word, left, baseline, width, phase, phaseTick, geom, initialDelay }: {
  word: string
  left: number
  baseline: number
  width: number
  phase: WordPhase
  phaseTick: number
  geom: Geom
  initialDelay?: number
}) {
  const boxRef = useRef<HTMLDivElement>(null)
  const ghostRef = useRef<HTMLSpanElement>(null)
  const [fontSize, setFontSize] = useState(0)
  const [strips, setStrips] = useState<number[]>([])
  const didIntroRef = useRef(false)
  const { X, Y, S } = geom

  useEffect(() => {
    let alive = true
    const measure = () => {
      const ghost = ghostRef.current
      if (!ghost || !alive) return
      const w0 = ghost.getBoundingClientRect().width || 1
      const fs = (100 * width * X) / w0
      setFontSize(fs)
      const sw = Math.max(6, 26 * S)
      const count = Math.ceil((width * X) / sw) + 1
      setStrips(Array.from({ length: count }, (_, i) => i))
    }
    if (document.fonts?.ready) void document.fonts.ready.then(() => setTimeout(measure, 30))
    else setTimeout(measure, 120)
    return () => { alive = false }
  }, [word, width, X, S])

  /* animate strips whenever phase changes */
  useEffect(() => {
    const box = boxRef.current
    if (!box || !fontSize) return
    const rand = lcg(word.length * 7 + word.charCodeAt(0))
    const spans = Array.from(box.querySelectorAll<HTMLElement>('.strip > span'))
    const isInitialArrive = phase === 'in' && initialDelay !== undefined && !didIntroRef.current
    didIntroRef.current = true
    spans.forEach((span) => {
      span.getAnimations().forEach((a) => a.cancel())
      const r = rand()
      const outY = phase === 'out-down' ? '105%' : '-105%'
      if (phase === 'in') {
        const arriveFrom = '105%'
        span.style.transform = `translateY(${arriveFrom})`
        span.animate(
          [{ transform: `translateY(${arriveFrom})` }, { transform: 'none' }],
          { duration: 330, delay: (isInitialArrive ? initialDelay! : 1100) + r * 260, easing: 'cubic-bezier(.22,.8,.3,1)', fill: 'both' },
        ).onfinish = () => { span.style.transform = 'none' }
      } else {
        span.animate(
          [{ transform: 'none' }, { transform: `translateY(${outY})` }],
          { duration: 330, delay: 400 + r * 260, easing: 'cubic-bezier(.6,0,.8,.4)', fill: 'backwards' },
        ).onfinish = () => { span.style.transform = `translateY(${outY})` }
      }
    })
  }, [phase, fontSize, word])

  const sw = Math.max(6, 26 * S)
  const boxLeft = left * X
  const boxTop = baseline * Y - fontSize * 1.05

  return (
    <div
      ref={boxRef}
      className="exp-giant"
      dir="ltr"
      style={{ left: boxLeft, top: boxTop, width: width * X, height: fontSize ? fontSize * 1.16 : 100, fontSize: fontSize || 100, opacity: fontSize ? 1 : 0 }}
      aria-hidden="true"
    >
      <span ref={ghostRef} className="ghost" style={{ fontSize: 100 }}>{word}</span>
      {fontSize > 0 && strips.map((i) => (
        <div className="strip" key={i} style={{ left: i * sw - 0.6, width: sw + 1.2 }}>
          <span style={{ left: -i * sw + 0.6, fontSize }}>{word}</span>
        </div>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* SVG line-art furniture (template stroke style)                      */
/* ------------------------------------------------------------------ */
function LineArtSofa({ width, geom }: { width: number; geom: Geom }) {
  const w = width * geom.S
  return (
    <svg viewBox="0 0 306 220" width={w} height={w * (220 / 306)} fill="none" stroke="#21170F" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M40 108 V74 C40 52 58 40 76 40 H230 C248 40 266 52 266 74 V108" />
      <path d="M22 108 C14 108 8 116 8 126 V148 C8 158 14 166 24 166 H282 C292 166 298 158 298 148 V126 C298 116 292 108 284 108" />
      <path d="M40 166 V182 M266 166 V182" />
      <path d="M76 108 V166 M153 108 V166 M230 108 V166" />
      <path d="M76 40 C70 62 70 86 76 108 M230 40 C236 62 236 86 230 108" />
    </svg>
  )
}

function LineArtArmchair({ width, geom }: { width: number; geom: Geom }) {
  const w = width * geom.S
  return (
    <svg viewBox="0 0 220 240" width={w} height={w * (240 / 220)} fill="none" stroke="#21170F" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M48 120 V76 C48 48 74 34 110 34 C146 34 172 48 172 76 V120" />
      <path d="M30 118 C22 118 16 126 16 138 V152 C16 164 24 172 34 172 H186 C196 172 204 164 204 152 V138 C204 126 198 118 190 118" />
      <path d="M48 172 V192 M172 172 V192 M60 192 H48 M172 192 H160" />
      <path d="M70 118 C64 96 64 64 74 44 M150 118 C156 96 156 64 146 44" />
      <path d="M48 120 C66 110 154 110 172 120" />
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/* main page                                                           */
/* ------------------------------------------------------------------ */
const SECTION_COUNT = 4
const STEP_MS = 1600
const STEP_GAP = 1650

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)

export default function ExperiencePage() {
  const { t, i18n } = useTranslation()
  const { settings } = useCatalog()
  const [geom, setGeom] = useState<Geom>(() => readGeom())
  const [ready, setReady] = useState(false)
  const [idx, setIdx] = useState(0)
  const [phases, setPhases] = useState<WordPhase[]>(['in', 'out-down', 'in', 'out-down'])
  const [phaseTick, setPhaseTick] = useState(0)
  const trackRef = useRef<HTMLDivElement>(null)
  const posRef = useRef(0)
  const idxRef = useRef(0)
  const animRef = useRef(0)
  const lastStepRef = useRef(0)
  const pendingRef = useRef<number | null>(null)
  const introDoneRef = useRef(false)
  const wheelRef = useRef({ history: [] as number[], armed: true, lastEvt: 0 })
  const touchYRef = useRef<number | null>(null)
  const parallaxRef = useRef<HTMLDivElement>(null)
  const { X, Y, S, port, vw, vh } = geom

  /* resize (debounced 80ms) */
  useEffect(() => {
    let timer = 0
    const onResize = () => { window.clearTimeout(timer); timer = window.setTimeout(() => setGeom(readGeom()), 80) }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  /* intro timeline */
  useEffect(() => {
    let cancelled = false
    const start = () => {
      if (cancelled) return
      setReady(true)
      window.setTimeout(() => { introDoneRef.current = true }, 3300)
    }
    if (document.fonts?.ready) void document.fonts.ready.then(() => window.setTimeout(start, 60))
    else window.setTimeout(start, 300)
    return () => { cancelled = true }
  }, [])

  /* track transform driver */
  const setPos = useCallback((value: number) => {
    posRef.current = value
    if (trackRef.current) trackRef.current.style.transform = `translate3d(0, ${-value * window.innerHeight}px, 0)`
    if (parallaxRef.current) {
      const p0 = Math.min(1, Math.max(0, value))
      parallaxRef.current.style.translate = `0 ${-0.82 * p0 * window.innerHeight}px`
    }
  }, [])

  const go = useCallback((dir: number) => {
    const from = posRef.current
    const to = Math.min(SECTION_COUNT - 1, Math.max(0, idxRef.current + dir))
    if (to === idxRef.current && Math.abs(from - to) < 0.001) return
    idxRef.current = to
    lastStepRef.current = performance.now()
    setIdx(to)
    setPhases((current) => current.map((phase, i) => {
      if (i === to) return 'in'
      if (phase === 'in') return dir > 0 ? 'out-up' : 'out-down'
      return phase
    }))
    setPhaseTick((tick) => tick + 1)
    cancelAnimationFrame(animRef.current)
    const start = performance.now()
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / STEP_MS)
      setPos(from + (to - from) * easeInOutCubic(p))
      if (p < 1) animRef.current = requestAnimationFrame(tick)
    }
    animRef.current = requestAnimationFrame(tick)
  }, [setPos])

  const step = useCallback((dir: number) => {
    if (!introDoneRef.current) return
    const now = performance.now()
    if (now - lastStepRef.current < STEP_GAP) {
      if (pendingRef.current === null) {
        pendingRef.current = dir
        window.setTimeout(() => {
          const pending = pendingRef.current
          pendingRef.current = null
          if (pending !== null) go(pending)
        }, STEP_GAP - (now - lastStepRef.current) + 10)
      }
      return
    }
    go(dir)
  }, [go])

  /* wheel input (measured algorithm from the reference) */
  useEffect(() => {
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const w = wheelRef.current
      let d = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX
      if (event.deltaMode === 1) d *= 33
      if (event.deltaMode === 2) d *= window.innerHeight
      const a = Math.abs(d)
      const now = performance.now()
      const gap = now - w.lastEvt
      w.lastEvt = now
      if (a < 1) return
      if (gap > 180) { w.history = []; w.armed = true }
      const prev = w.history.slice(-4)
      const avg = prev.length ? prev.reduce((sum, v) => sum + v, 0) / prev.length : 0
      w.history.push(a)
      if (w.history.length > 8) w.history.shift()
      if (prev.length && a < prev[prev.length - 1] * 0.97) w.armed = true
      const impulse = w.armed && (!prev.length || a > avg * 1.35 + 2)
      if (impulse) w.armed = false
      const sustained = prev.length >= 2 && a >= avg * 0.98 && a >= 8 && now - lastStepRef.current >= STEP_GAP
      if (impulse || sustained) step(Math.sign(d))
    }
    const el = trackRef.current?.parentElement
    el?.addEventListener('wheel', onWheel, { passive: false })
    return () => el?.removeEventListener('wheel', onWheel)
  }, [step])

  /* touch + keys */
  useEffect(() => {
    const onTouchStart = (event: TouchEvent) => { touchYRef.current = event.touches[0].clientY }
    const onTouchMove = (event: TouchEvent) => {
      event.preventDefault()
      if (touchYRef.current === null) return
      const dy = touchYRef.current - event.touches[0].clientY
      if (Math.abs(dy) > 40) { step(Math.sign(dy)); touchYRef.current = null }
    }
    const onTouchEnd = () => { touchYRef.current = null }
    const onKey = (event: KeyboardEvent) => {
      if (['ArrowDown', 'PageDown', ' '].includes(event.key)) { event.preventDefault(); step(1) }
      if (['ArrowUp', 'PageUp'].includes(event.key)) { event.preventDefault(); step(-1) }
    }
    const el = trackRef.current?.parentElement
    el?.addEventListener('touchstart', onTouchStart, { passive: true })
    el?.addEventListener('touchmove', onTouchMove, { passive: false })
    el?.addEventListener('touchend', onTouchEnd)
    window.addEventListener('keydown', onKey)
    return () => {
      el?.removeEventListener('touchstart', onTouchStart)
      el?.removeEventListener('touchmove', onTouchMove)
      el?.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('keydown', onKey)
    }
  }, [step])

  /* specs bullets stagger on entering section 2 */
  const specsRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (idx !== 2 || !specsRef.current) return
    const bullets = Array.from(specsRef.current.querySelectorAll<HTMLElement>('.exp-spec, .exp-spec-label, .exp-btn, .exp-copy'))
    bullets.forEach((el, i) => {
      el.animate(
        [{ opacity: 0, transform: `translateY(${14 * S}px)` }, { opacity: 1, transform: 'none' }],
        { duration: 420, delay: 900 + i * 90, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards' },
      )
    })
  }, [idx, S])

  /* concept word drift on entering section 1 (forward) */
  const conceptWrapRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (idx !== 1 || !conceptWrapRef.current) return
    conceptWrapRef.current.animate(
      [{ transform: `translateY(${0.1 * vh}px)` }, { transform: 'none' }],
      { duration: 2400, delay: 900, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards' },
    )
  }, [idx, vh])

  /* furniture drop-in on intro */
  useEffect(() => {
    if (!ready || !parallaxRef.current) return
    const items = Array.from(parallaxRef.current.querySelectorAll<HTMLElement>('.exp-fig'))
    items.forEach((el, i) => {
      el.animate(
        [{ transform: 'translateY(-120vh)' }, { transform: 'none' }],
        { duration: 850, delay: 2000 + i * 200, easing: 'cubic-bezier(.33,1,.68,1)', fill: 'backwards' },
      )
    })
  }, [ready])

  /* helpers */
  const fig = (cx: number, by: number, w: number, ar: number): React.CSSProperties => {
    const W = w * S
    const H = W / ar
    return { left: cx * X - W / 2, top: by * Y - H, width: W }
  }
  const text = (x: number, top: number, w: number, f: number, lh: number): React.CSSProperties => ({
    left: x * X, top: top * Y, width: Math.max(w * S, 60), fontSize: Math.max(11, f * S), lineHeight: `${Math.max(14, lh * S)}px`,
  })
  const btn = (x: number, top: number, w: number, h: number, f: number): React.CSSProperties => ({
    left: x * X, top: top * Y, width: Math.max(120, w * S), height: Math.max(40, h * S), fontSize: Math.max(14, f * S), paddingInline: Math.max(14, 18 * S),
  })

  const isHebrew = i18n.resolvedLanguage === 'he'
  const word0 = t('فرشة')
  const word1 = t('تصميم')
  const word3 = t('اطلب')

  const arrow = <svg viewBox="0 0 16 16" width={Math.max(13, 16 * S)} height={Math.max(13, 16 * S)} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M2 8h11M9 4l4 4-4 4" /></svg>

  return (
    <div className={`exp-root ${ready ? 'ready' : ''}`} dir="rtl">
      <div className="exp-stage">
        {/* chrome */}
        <Link to="/" className="exp-logo intro-hide" style={{ left: (port ? 278 : 1250) * X, top: (port ? 22 : 36) * Y, width: (port ? 92 : 130) * S, transition: 'opacity .3s linear 1.6s' }} aria-label={t('فرشة — الرئيسية')}>
          <img src="/images/farsha-logo.png" alt="" />
        </Link>
        <div className="exp-socials intro-hide" style={{ left: (port ? 0 : 60) * X, top: (port ? 22 : 38) * Y, gap: 14 * S, transition: 'opacity .3s linear 1.6s' }}>
          <a href={whatsappLink(t('مرحباً فرشة، أريد الاستفسار عن الأثاث والتفصيل.'), settings.contact.whatsappNumber)} target="_blank" rel="noreferrer" aria-label={t('واتساب')}><WhatsAppIcon size={Math.max(17, 21 * S)} /></a>
          <a href={settings.contact.instagram} target="_blank" rel="noreferrer" aria-label={t('إنستغرام')}><Instagram size={Math.max(16, 20 * S)} /></a>
        </div>
        <div className="exp-dots intro-hide" style={{ insetInlineEnd: (port ? 14 : 34) * X, transition: 'opacity .3s linear 1.6s' }}>
          {[0, 1, 2, 3].map((i) => <button key={i} className={idx === i ? 'active' : ''} onClick={() => go(i - idxRef.current)} aria-label={t('قسم {{number}}', { number: i + 1 })} />)}
        </div>

        <div className="exp-track" ref={trackRef}>
          {/* ================= section 0: hero ================= */}
          <section className="exp-section" style={{ top: 0, height: vh }}>
            <div ref={parallaxRef}>
              <div className="exp-el exp-fig" style={fig(port ? 92 : 320, port ? 172 : 420, port ? 118 : 270, 1)}><img src="/images/exp-chair.png" alt="" /></div>
              <div className="exp-el exp-fig" style={fig(port ? 310 : 1150, port ? 370 : 780, port ? 105 : 280, 1)}><img src="/images/exp-armchair.png" alt="" /></div>
              <div className="exp-el exp-fig" style={fig(port ? 196 : 520, port ? 660 : 800, port ? 230 : 440, 1.5)}><img src="/images/exp-sofa.png" alt="" /></div>
            </div>
            <GiantWord word={word0} left={port ? 50 : 640} baseline={port ? 490 : 400} width={port ? 290 : 460} phase={phases[0]} phaseTick={phaseTick} geom={geom} initialDelay={200} />
            <p className="exp-copy intro-hide" style={{ ...text(port ? 20 : 740, port ? 690 : 470, port ? 350 : 330, port ? 15 : 17, port ? 23 : 28), transition: 'opacity .4s ease 2.2s' }}>{t('فخامة هادئة، تُفصَّل لبيتك.')}<br />{t('أثاث يُفصّل على مساحتك وذوقك، من مجدل شمس لكل البلاد.')}</p>
            <Link to="/category/all" className="exp-btn intro-hide" style={{ ...btn(port ? 20 : 740, port ? 756 : 600, port ? 170 : 200, port ? 46 : 50, port ? 16 : 18), transition: 'opacity .4s ease 2.4s, background-color .25s ease, color .25s ease' }}><span>{t('ابدأ جولتك')}</span><span style={{ transform: 'scaleX(-1)', display: 'inline-flex' }}>{arrow}</span></Link>
          </section>

          {/* ================= section 1: concept ================= */}
          <section className="exp-section" style={{ top: vh, height: vh }}>
            <div className="exp-el" style={{ ...fig(port ? 330 : 1180, port ? 130 : 200, port ? 150 : 330, 1), filter: `blur(${Math.max(8, 14 * S)}px)`, opacity: .55 }}><img src="/images/exp-armchair.png" alt="" /></div>
            <div className="exp-el" style={{ ...fig(port ? 390 : 1420, port ? 810 : 905, port ? 210 : 470, 1), filter: `blur(${Math.max(10, 18 * S)}px)`, opacity: .45 }}><img src="/images/exp-chair.png" alt="" /></div>
            <div className="exp-el" style={fig(port ? 195 : 1000, port ? 400 : 590, port ? 300 : 560, 1)}><img src="/images/exp-armchair.png" alt={t('كرسي بذراعين بوكليه')} /></div>
            <div className="exp-copy" style={text(port ? 20 : 230, port ? 430 : 200, port ? 350 : 390, port ? 14.5 : 18, port ? 23 : 30)}>
              <p>{t('فرشة هي طريقة أكثر هدوءاً ووضوحاً لاختيار الأثاث: تصميم جميل، خامات مفهومة، ومقاسات تراعي بيتك الحقيقي.')}</p>
              <p>{t('نراجع المساحة والمقاسات معك، ثم ننفّذ مجموعة متناسقة تجمع بين الراحة والجمال.')}</p>
            </div>
            <div ref={conceptWrapRef}>
              <GiantWord word={word1} left={port ? 45 : 400} baseline={port ? 730 : 700} width={port ? 300 : 640} phase={phases[1]} phaseTick={phaseTick} geom={geom} />
            </div>
          </section>

          {/* ================= section 2: specs ================= */}
          <section className="exp-section" style={{ top: vh * 2, height: vh }} ref={specsRef}>
            <p className="exp-copy" style={text(port ? 20 : 880, port ? 452 : 170, port ? 350 : 430, port ? 15 : 19, port ? 24 : 30)}>{t('كل قطعة تُراجع معك قبل التنفيذ: المقاس، الخامة، اللون، والمدة — بوضوح كامل وبلا مفاجآت.')}</p>
            <Link to="/design" className="exp-btn" style={btn(port ? 20 : 880, port ? 556 : 350, port ? 200 : 220, port ? 46 : 50, port ? 15 : 18)}><span>{t('ابدأ التفصيل')}</span><span style={{ transform: 'scaleX(-1)', display: 'inline-flex' }}>{arrow}</span></Link>
            <span className="exp-spec-label" style={{ left: (port ? 20 : 1120) * X, top: (port ? 630 : 545) * Y, fontSize: Math.max(13, (port ? 15 : 18) * S) }}>{t('تفصيل حسب الطلب')}</span>
            {[
              { x: port ? 20 : 1120, y: port ? 668 : 600, l1: t('مقاسات مخصصة'), l2: t('حسب مساحتك تمامًا') },
              { x: port ? 140 : 940, y: port ? 668 : 600, l1: t('خامات مختارة'), l2: t('أقمشة وخشب راقٍ') },
              { x: port ? 262 : 760, y: port ? 668 : 600, l1: t('ألوان حسب ذوقك'), l2: t('تشكيلة واسعة') },
              { x: port ? 20 : 1120, y: port ? 736 : 692, l1: t('توصيل وتركيب'), l2: t('لكافة أنحاء البلاد') },
              { x: port ? 140 : 940, y: port ? 736 : 692, l1: t('معاينة قبل التنفيذ'), l2: t('في المعرض أو بالصور') },
              { x: port ? 262 : 760, y: port ? 736 : 692, l1: t('طلب مباشر'), l2: t('عبر واتساب') },
            ].map((spec, i) => (
              <div className="exp-spec" key={i} style={text(spec.x, spec.y, port ? 112 : 165, port ? 11.5 : 16, port ? 17 : 25)}>
                <b>{spec.l1}</b><br />{spec.l2}
              </div>
            ))}
            <div className="exp-el" style={fig(port ? 250 : 430, port ? 420 : 800, port ? 200 : 430, 1)}><img src="/images/exp-chair.png" alt={t('كرسي خشب بقماش')} /></div>
          </section>

          {/* ================= section 3: order ================= */}
          <section className="exp-section" style={{ top: vh * 3, height: vh }}>
            <h2 className="exp-head" style={text(port ? 20 : 700, port ? 100 : 140, port ? 350 : 640, port ? 27 : 46, port ? 36 : 56)}>{t('جاهز تختار قطعتك؟')}<br />{t('نحن نكمل الباقي.')}</h2>
            <p className="exp-copy" style={text(port ? 20 : 700, port ? 225 : 330, port ? 350 : 400, port ? 14 : 17, port ? 22 : 27)}>{t('معرضنا في مجدل شمس — الشمال، والشحن والتركيب لكافة أنحاء البلاد.')}</p>
            <a href={whatsappLink(t('مرحباً فرشة، أريد الاستفسار عن الأثاث والتفصيل.'), settings.contact.whatsappNumber)} target="_blank" rel="noreferrer" className="exp-btn" style={btn(port ? 20 : 700, port ? 300 : 440, port ? 220 : 250, port ? 48 : 54, port ? 16 : 19)}><span>{t('اطلب عبر واتساب')}</span><WhatsAppIcon size={Math.max(15, 19 * S)} /></a>
            <div className="exp-el" style={{ left: (port ? 220 : 380) * X, top: (port ? 420 : 280) * Y }}><LineArtSofa width={port ? 150 : 330} geom={geom} /></div>
            <div className="exp-el" style={{ left: (port ? 40 : 120) * X, top: (port ? 440 : 380) * Y }}><LineArtArmchair width={port ? 85 : 220} geom={geom} /></div>
            <GiantWord word={word3} left={port ? 45 : 400} baseline={port ? 755 : 700} width={port ? 300 : 640} phase={phases[3]} phaseTick={phaseTick} geom={geom} />
          </section>
        </div>

        {/* hint */}
        {idx === 0 && <div className="exp-progress-hint intro-hide" style={{ left: '50%', transform: 'translateX(-50%)', bottom: 18 * Y, fontSize: Math.max(11, 13 * S), transition: 'opacity .4s ease 3s' }}>
          <span>{t('مرّر أو اسحب للأسفل')}</span><ChevronDown size={Math.max(13, 16 * S)} />
        </div>}
      </div>
    </div>
  )
}
