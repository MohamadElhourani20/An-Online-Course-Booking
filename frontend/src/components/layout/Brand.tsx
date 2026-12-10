import { Link } from 'react-router'
import logo from '../../assets/logo.svg'
import { cn } from '../../lib/utils'

export function Brand({ light = false, className }: { light?: boolean; className?: string }) {
  return (
    <Link
      to="/"
      className={cn('flex items-center gap-2.5', className)}
      aria-label="For Education – home"
    >
      <img src={logo} alt="" width={40} height={32} className="h-8 w-auto" />
      <span
        className={cn('text-lg font-bold tracking-tight', light ? 'text-white' : 'text-navy-900')}
      >
        For education
      </span>
    </Link>
  )
}
