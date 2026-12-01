import { useState } from 'react'
import { format, parseISO } from 'date-fns'
import {
  Baby as BabyIcon,
  Heart,
  Pencil,
  Plus,
  Ruler,
  Scale,
  Settings,
  X,
} from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { PageHeader } from '@/components'
import { db } from '@/db'
import { formatAge } from './age'
import { BabyEditSheet } from './BabyEditSheet'
import { useObjectUrl } from './useObjectUrl'

async function latestOfType(type: 'weight' | 'height') {
  const rows = await db.logs.where('type').equals(type).toArray()
  rows.sort((a, b) => b.at.localeCompare(a.at))
  return rows[0]
}

export function BabyView() {
  const [editing, setEditing] = useState(false)

  const baby = useLiveQuery(() => db.baby.toCollection().first(), [])
  const latestWeight = useLiveQuery(() => latestOfType('weight'), [])
  const latestHeight = useLiveQuery(() => latestOfType('height'), [])

  const photoUrl = useObjectUrl(baby?.photoBlob)

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader
        title="My Baby"
        icon={BabyIcon}
        actions={
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="rounded-full p-2 text-white/90 hover:bg-white/15"
              aria-label="Edit profile"
            >
              <Pencil className="size-5" />
            </button>
            <Link
              to="/settings"
              className="rounded-full p-2 text-white/90 hover:bg-white/15"
              aria-label="Settings"
            >
              <Settings className="size-5" />
            </Link>
          </div>
        }
      />

      <div className="flex flex-1 flex-col gap-5 px-4 py-5">
        <section className="rounded-3xl bg-lilac px-4 py-5 shadow-sm">
          <div className="flex flex-col items-center text-center">
            <span className="flex size-24 items-center justify-center overflow-hidden rounded-full bg-surface shadow-sm">
              {photoUrl ? (
                <img src={photoUrl} alt="" className="size-full object-cover" />
              ) : (
                <BabyIcon className="size-10 text-primary" aria-hidden />
              )}
            </span>
            <h2 className="mt-3 text-xl font-bold text-ink">{baby?.name ?? 'My Baby'}</h2>
            <p className="mt-1 text-sm text-muted">
              {baby?.dateOfBirth ? formatAge(baby.dateOfBirth) : 'Add date of birth'}
            </p>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-surface px-3 py-3 text-left shadow-sm">
              <Scale className="size-5 text-sky-500" aria-hidden />
              <p className="mt-2 text-lg font-bold text-ink">
                {latestWeight?.value != null
                  ? `${latestWeight.value} ${latestWeight.unit ?? 'kg'}`
                  : '—'}
              </p>
              <p className="text-xs text-muted">
                {latestWeight
                  ? `(Last: ${format(parseISO(latestWeight.at), 'MMM d')})`
                  : 'No weight yet'}
              </p>
            </div>
            <div className="rounded-2xl bg-surface px-3 py-3 text-left shadow-sm">
              <Ruler className="size-5 text-sky-500" aria-hidden />
              <p className="mt-2 text-lg font-bold text-ink">
                {latestHeight?.value != null
                  ? `${latestHeight.value} ${latestHeight.unit ?? 'cm'}`
                  : '—'}
              </p>
              <p className="text-xs text-muted">
                {latestHeight
                  ? `(Last: ${format(parseISO(latestHeight.at), 'MMM d')})`
                  : 'No height yet'}
              </p>
            </div>
          </div>
        </section>

        <section>
          <h3 className="mb-3 text-base font-bold text-ink">Preferences</h3>
          <ul className="flex flex-col gap-2">
            <li className="flex items-start gap-3 rounded-2xl bg-surface px-4 py-3 shadow-sm">
              <Heart className="mt-0.5 size-5 shrink-0 fill-rose-400 text-rose-400" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Likes
                </p>
                <p className="text-sm text-ink">{baby?.likes || '—'}</p>
              </div>
            </li>
            <li className="flex items-start gap-3 rounded-2xl bg-surface px-4 py-3 shadow-sm">
              <X className="mt-0.5 size-5 shrink-0 text-danger" strokeWidth={3} />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Dislikes
                </p>
                <p className="text-sm text-ink">{baby?.dislikes || '—'}</p>
              </div>
            </li>
          </ul>
        </section>

        <section>
          <h3 className="mb-3 text-base font-bold text-ink">Health Info</h3>
          <ul className="flex flex-col gap-2">
            <li className="flex items-start gap-3 rounded-2xl bg-surface px-4 py-3 shadow-sm">
              <Plus className="mt-0.5 size-5 shrink-0 text-success" strokeWidth={3} />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Allergies
                </p>
                <p className="text-sm text-ink">{baby?.allergies || '—'}</p>
              </div>
            </li>
            <li className="flex items-start gap-3 rounded-2xl bg-surface px-4 py-3 shadow-sm">
              <Plus className="mt-0.5 size-5 shrink-0 text-success" strokeWidth={3} />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Vaccination notes
                </p>
                <p className="text-sm text-ink">{baby?.vaccinationNotes || '—'}</p>
              </div>
            </li>
          </ul>
        </section>
      </div>

      <BabyEditSheet open={editing} baby={baby} onClose={() => setEditing(false)} />
    </div>
  )
}
