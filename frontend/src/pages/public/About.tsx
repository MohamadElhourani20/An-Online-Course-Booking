import { BookOpenCheck, ShieldCheck, Users } from 'lucide-react'
import { ButtonLink } from '../../components/ui/Button'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'

const values = [
  {
    icon: BookOpenCheck,
    title: 'Simple booking',
    text: 'Students find a course and reserve a seat in a few clicks, with instant confirmation.',
  },
  {
    icon: Users,
    title: 'Built for three roles',
    text: 'Students, instructors and administrators each get a dashboard tailored to their tasks.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure by design',
    text: 'Permissions are enforced on the server, passwords are hashed and every input is validated.',
  },
]

export default function About() {
  useDocumentTitle('About')
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold">About For Education</h1>
      <p className="mt-4 text-lg text-slate-700">
        For Education is an online course booking and management system. It was created as a
        Computer Systems Engineering graduation project and demonstrates a complete full-stack web
        application: a React single-page application talking to a Laravel REST API backed by a
        MySQL-compatible database.
      </p>
      <ul className="mt-8 grid gap-6 md:grid-cols-3">
        {values.map((v) => (
          <li key={v.title} className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-navy-100">
            <v.icon className="mb-3 size-8 text-teal-700" aria-hidden />
            <h2 className="text-lg font-semibold">{v.title}</h2>
            <p className="mt-2 text-sm text-slate-600">{v.text}</p>
          </li>
        ))}
      </ul>
      <h2 className="mt-10 text-xl font-semibold">How the workflow works</h2>
      <ol className="mt-3 list-decimal space-y-2 pl-6 text-slate-700">
        <li>Instructors create a course and submit it for approval.</li>
        <li>Administrators review it and approve or reject it (with a reason).</li>
        <li>Approved courses are published and appear in the public catalogue.</li>
        <li>Students book a seat; the system prevents duplicate bookings and overbooking.</li>
      </ol>
      <p className="mt-8 text-sm text-slate-500">
        All names, e-mail addresses and contact details shown in this demo are fictional.
      </p>
      <ButtonLink to="/courses" className="mt-6">
        Browse courses
      </ButtonLink>
    </div>
  )
}
