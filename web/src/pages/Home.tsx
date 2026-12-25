import { useState } from 'react'
import { Link } from 'react-router-dom'
import Sky from '../components/Sky'
import morningData from '../data/morning.json'
import { IOS_LABEL, IOS_URL, PLAY_STORE_URL } from '../lib/links'
import { currentPeriod, type Period } from '../lib/period'
import './Home.css'

const PERIODS: { value: Period; label: string }[] = [
  { value: 'morning', label: 'Morning' },
  { value: 'evening', label: 'Evening' },
]

// "Protect Yourself From All Harm": short, repeated three times, and part of both sets.
const DHIKR = morningData['13']

const SCREENS = [
  {
    shot: 'morning-2',
    alt: 'Ayat al-Kursi in the app, in Arabic with its English translation',
    title: 'Read one dhikr at a time',
    text: 'All the morning and evening adkar from Hisnul Muslim, in Arabic with an English translation you can switch off. The app counts the repetitions and moves on when you finish.',
  },
  {
    shot: 'home-dark',
    alt: 'The home screen in the dark theme, showing a 23 day streak and the last seven days',
    title: 'See the days add up',
    text: 'Finish both sets and the day counts towards your streak. The last seven days are always on the home screen, so you know where you stand.',
  },
  {
    shot: 'settings-light',
    alt: 'The settings screen with morning and evening reminder times',
    title: 'Get reminded at your own times',
    text: 'Pick one time for the morning and one for the evening. Tap the reminder and the right adkar opens.',
  },
]

function Phone({ shot, alt, className = '' }: { shot: string; alt: string; className?: string }) {
  return (
    <div className={`phone ${className}`}>
      <img src={`/shots/${shot}.webp`} alt={alt} width={640} height={1390} />
    </div>
  )
}

function DhikrCounter() {
  const [left, setLeft] = useState(DHIKR.repeatCount)
  const done = left === 0

  return (
    <section className="try">
      <div className="try-inner">
        <h2>{DHIKR.title}</h2>
        <p className="try-arabic" dir="rtl" lang="ar">
          {DHIKR.adkar[0]}
        </p>
        <p className="try-translation">{DHIKR.translation[0]}</p>
        <button
          type="button"
          className={`try-counter ${done ? 'is-done' : ''}`}
          onClick={() => setLeft(done ? DHIKR.repeatCount : left - 1)}
          aria-label={done ? 'Completed. Start again' : `Count one repetition, ${left} left`}
        >
          {done ? (
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : (
            <span key={left}>{left}</span>
          )}
        </button>
        <p className="try-hint" aria-live="polite">
          {done ? 'Done. May Allah accept it.' : 'Recite it, then tap. Three times, morning and evening.'}
        </p>
      </div>
    </section>
  )
}

export default function Home() {
  const [period, setPeriod] = useState<Period>(currentPeriod)

  return (
    <div className="home">
      <section className="hero">
        <Sky period={period} />
        <div className="hero-inner">
          <div className="hero-text">
            <h1>Remember Allah, morning and evening</h1>
            <p>
              Adkar Champ brings you the daily adkar from Hisnul Muslim, reminds you when it is time,
              and keeps count of the days you finish.
            </p>
            <div className="hero-actions">
              <a href={PLAY_STORE_URL} className="btn btn-light" target="_blank" rel="noopener noreferrer">
                Get it on Google Play
              </a>
              <a href={IOS_URL} className="btn btn-light" target="_blank" rel="noopener noreferrer">
                {IOS_LABEL}
              </a>
              <Link to={`/${period}`} className="btn btn-outline">
                Read {period} adkar here
              </Link>
            </div>
            <div className="period-switch" role="group" aria-label="Time of day">
              {PERIODS.map(({ value, label }) => (
                <button key={value} type="button" aria-pressed={period === value} onClick={() => setPeriod(value)}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="hero-phone">
            <Phone
              shot="home-light"
              alt="The Adkar Champ home screen with today's adkar and a 23 day streak"
              className={period === 'morning' ? '' : 'is-hidden'}
            />
            <Phone
              shot="evening-2"
              alt="An evening dhikr in the app, with its translation and repetition counter"
              className={period === 'evening' ? '' : 'is-hidden'}
            />
          </div>
        </div>
      </section>

      <DhikrCounter />

      <section className="screens">
        {SCREENS.map((screen) => (
          <article key={screen.shot} className="screen">
            <div className="screen-shot">
              <Phone shot={screen.shot} alt={screen.alt} />
            </div>
            <div className="screen-text">
              <h2>{screen.title}</h2>
              <p>{screen.text}</p>
            </div>
          </article>
        ))}
      </section>

      <section className="plain">
        <h2>Free, and yours to keep</h2>
        <ul>
          <li>
            <strong>Works offline.</strong> The adkar are inside the app, so you can read them anywhere.
          </li>
          <li>
            <strong>No account needed.</strong> Sign in only if you want your streak on more than one device.
          </li>
          <li>
            <strong>Open source.</strong> Anyone can{' '}
            <a href="https://github.com/zameel7/adkar-streak" target="_blank" rel="noopener noreferrer">
              read the code on GitHub
            </a>
            .
          </li>
        </ul>
        <div className="plain-actions">
          <a href={PLAY_STORE_URL} className="btn btn-primary" target="_blank" rel="noopener noreferrer">
            Get it on Google Play
          </a>
          <a href={IOS_URL} className="btn btn-primary" target="_blank" rel="noopener noreferrer">
            {IOS_LABEL}
          </a>
        </div>
      </section>
    </div>
  )
}
