import { useState, type FormEvent } from 'react'
import { publicApi } from '../api/services'
import { errorMessage } from '../api/client'
import newsletter from '../assets/newsletter.png'
import { Button } from './ui/Button'
import { Alert } from './ui/Feedback'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Newsletter sign-up band. Subscriptions are stored in the database. */
export function NewsletterForm() {
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ kind: 'success' | 'error'; text: string } | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!emailPattern.test(email)) {
      setResult({ kind: 'error', text: 'Please enter a valid email address.' })
      return
    }
    setBusy(true)
    try {
      const res = await publicApi.subscribe(email)
      setResult({ kind: 'success', text: res.message })
      setEmail('')
    } catch (err) {
      setResult({ kind: 'error', text: errorMessage(err) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="bg-navy-900 text-white" aria-labelledby="newsletter-title">
      <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 sm:px-6 md:grid-cols-2">
        <img
          src={newsletter}
          alt=""
          width={420}
          height={300}
          loading="lazy"
          className="mx-auto hidden max-h-64 w-auto md:block"
        />
        <div>
          <h2 id="newsletter-title" className="text-2xl font-bold text-white">
            Stay up to date
          </h2>
          <p className="mt-2 text-navy-100">
            Subscribe to hear about new courses. No spam – unsubscribe any time.
          </p>
          <form onSubmit={submit} noValidate className="mt-5 flex flex-col gap-3 sm:flex-row">
            <label htmlFor="newsletter-email" className="sr-only">
              Email address
            </label>
            <input
              id="newsletter-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              className="h-12 flex-1 rounded-lg border-0 bg-white px-4 text-slate-900 placeholder:text-slate-400"
            />
            <Button type="submit" size="lg" loading={busy}>
              Subscribe
            </Button>
          </form>
          {result && (
            <Alert kind={result.kind} className="mt-3">
              {result.text}
            </Alert>
          )}
        </div>
      </div>
    </section>
  )
}
