import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import Sky from '../components/Sky'
import { IOS_LABEL, IOS_URL, PLAY_STORE_URL } from '../lib/links'
import { currentPeriod } from '../lib/period'
import './Download.css'

/**
 * vercel.json already sends phones from /download to their own store. This catches what it can't: an iPad asking for
 * desktop pages calls itself a Mac (so a Mac with a touch screen is an iPad), and visits that never reach the server.
 */
function storeForDevice(): string | null {
  const ua = navigator.userAgent
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return IOS_URL
  if (/Android/.test(ua)) return PLAY_STORE_URL
  return null
}

export default function Download() {
  useEffect(() => {
    const store = storeForDevice()
    if (store) window.location.replace(store)
  }, [])

  return (
    <section className="download">
      <Sky period={currentPeriod()} />
      <div className="download-inner">
        <img src="/icon-192.png" alt="" width={84} height={84} />
        <h1>Get Adkar Champ on your phone</h1>
        <p>The morning and evening adkar, with reminders and a streak. Free, no account needed.</p>
        <div className="download-stores">
          <a href={IOS_URL} className="btn btn-light" rel="noopener noreferrer">
            {IOS_LABEL}
          </a>
          <a href={PLAY_STORE_URL} className="btn btn-light" rel="noopener noreferrer">
            Get it on Google Play
          </a>
        </div>
        <p className="download-small">
          iPhone and iPad with iOS 15.1 or newer, Android 7.0 or newer
          <br />
          <Link to="/">More about Adkar Champ</Link>
        </p>
      </div>
    </section>
  )
}
