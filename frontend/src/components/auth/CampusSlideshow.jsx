import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import './campus-auth.css'

const slides = [
  {
    image:
      'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1800&q=85',
    video:
      'https://videos.pexels.com/video-files/7683332/7683332-hd_1920_1080_30fps.mp4',
    alt: 'University buildings surrounding a green campus courtyard',
    eyebrow: 'YOUR CAMPUS, CONNECTED',
    title: 'Find your people. Find your place.',
    detail: 'Campus life, helpful resources, and new opportunities in one loop.',
  },
  {
    image:
      'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1800&q=85',
    video:
      'https://videos.pexels.com/video-files/38684065/16431978_1920_1080_25fps.mp4',
    alt: 'Students celebrating together on campus',
    eyebrow: 'MADE FOR CAMPUS LIFE',
    title: 'Every new connection starts somewhere.',
    detail: 'Meet classmates, discover events, and make more of every day.',
  },
  {
    image:
      'https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=1800&q=85',
    alt: 'Students walking together through a university campus',
    eyebrow: 'STUDY. SHARE. GROW.',
    title: 'Your next chapter is a campus away.',
    detail: 'One welcoming place for the people and things that move you forward.',
  },
]

export default function CampusSlideshow({ children }) {
  const [active, setActive] = useState(0)
  const [playing, setPlaying] = useState(true)
  const videoRef = useRef(null)

  useEffect(() => {
    if (!playing) return undefined
    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % slides.length)
    }, 9000)

    return () => window.clearInterval(timer)
  }, [playing])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    if (playing) {
      video.play().catch(() => {})
    } else {
      video.pause()
    }
  }, [active, playing])

  const slide = slides[active]
  const showSlide = (offset) => {
    setActive((current) => (current + offset + slides.length) % slides.length)
  }

  return (
    <div className="campus-auth-backdrop" aria-label="CampusLoop campus slideshow">
      {slides.map((item, index) => (
        <img
          key={item.image}
          className={`campus-auth-photo${index === active ? ' is-active' : ''}`}
          src={item.image}
          alt={item.alt}
          aria-hidden={index !== active}
        />
      ))}
      <div className="campus-auth-shade" />
      <div className="campus-auth-card">
        <section className="campus-auth-form">
          <div className="campus-auth-brand" aria-label="CampusLoop">
            <span className="campus-auth-mark">C</span>
            <span>Campus<span>Loop</span></span>
          </div>
          <div className="campus-auth-content">{children}</div>
        </section>

        <aside className="campus-auth-story" aria-live="polite">
          <div className="campus-auth-story-media" key={slide.eyebrow}>
            {slide.video ? (
              <video
                ref={videoRef}
                autoPlay={playing}
                loop
                muted
                playsInline
                preload="metadata"
                poster={slide.image}
                aria-label={slide.alt}
              >
                <source src={slide.video} type="video/mp4" />
              </video>
            ) : (
              <img src={slide.image} alt={slide.alt} />
            )}
          </div>
          <div className="campus-auth-slide-dots" aria-label="Choose campus slide">
            <button
              type="button"
              className="campus-auth-slide-control"
              aria-label="Previous slide"
              onClick={() => showSlide(-1)}
            >
              <ChevronLeft size={15} />
            </button>
            {slides.map((item, index) => (
              <button
                key={item.eyebrow}
                type="button"
                className={index === active ? 'is-active' : ''}
                aria-label={`Show slide ${index + 1}: ${item.eyebrow}`}
                aria-pressed={index === active}
                onClick={() => setActive(index)}
              />
            ))}
            <button
              type="button"
              className="campus-auth-slide-control"
              aria-label="Next slide"
              onClick={() => showSlide(1)}
            >
              <ChevronRight size={15} />
            </button>
            <button
              type="button"
              className="campus-auth-slide-control campus-auth-play-control"
              aria-label={playing ? 'Pause slideshow' : 'Play slideshow'}
              aria-pressed={playing}
              onClick={() => setPlaying((value) => !value)}
            >
              {playing ? <Pause size={13} /> : <Play size={13} />}
            </button>
          </div>
          <span className="campus-auth-eyebrow">{slide.eyebrow}</span>
          <h2>{slide.title}</h2>
          <p>{slide.detail}</p>
          <div className="campus-auth-counter">
            <span>0{active + 1}</span>
            <span className="campus-auth-counter-rule" />
            <span>0{slides.length}</span>
          </div>
        </aside>
      </div>
    </div>
  )
}
