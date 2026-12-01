import { useEffect, useState } from 'react'
import { Sheet, PhotoPicker } from '@/components'
import { db, type BabyProfile } from '@/db'
import { compressImage } from '@/lib/imageCompress'
import { useObjectUrl } from './useObjectUrl'

interface BabyEditSheetProps {
  open: boolean
  baby: BabyProfile | undefined
  onClose: () => void
}

export function BabyEditSheet({ open, baby, onClose }: BabyEditSheetProps) {
  const [name, setName] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [sex, setSex] = useState<BabyProfile['sex']>('')
  const [likes, setLikes] = useState('')
  const [dislikes, setDislikes] = useState('')
  const [allergies, setAllergies] = useState('')
  const [vaccinationNotes, setVaccinationNotes] = useState('')
  const [photoBlob, setPhotoBlob] = useState<Blob | undefined>()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const previewUrl = useObjectUrl(photoBlob)

  useEffect(() => {
    if (!open) return
    setName(baby?.name ?? '')
    setDateOfBirth(baby?.dateOfBirth ?? '')
    setSex(baby?.sex ?? '')
    setLikes(baby?.likes ?? '')
    setDislikes(baby?.dislikes ?? '')
    setAllergies(baby?.allergies ?? '')
    setVaccinationNotes(baby?.vaccinationNotes ?? '')
    setPhotoBlob(baby?.photoBlob)
    setError(null)
  }, [open, baby])

  const handlePick = async (file: File) => {
    const compressed = await compressImage(file)
    setPhotoBlob(compressed)
  }

  const handleSave = async () => {
    if (!name.trim()) {
      setError('Please enter a name')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const profile: BabyProfile = {
        id: baby?.id ?? 'baby-default',
        name: name.trim(),
        dateOfBirth,
        sex,
        likes: likes.trim(),
        dislikes: dislikes.trim(),
        allergies: allergies.trim(),
        vaccinationNotes: vaccinationNotes.trim(),
      }
      if (photoBlob) profile.photoBlob = photoBlob
      await db.baby.put(profile)
      onClose()
    } catch {
      setError('Could not save profile.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Sheet open={open} title="Edit profile" onClose={onClose}>
      <div className="flex flex-col gap-3">
        <PhotoPicker
          label="Baby photo"
          previewUrl={previewUrl}
          onPick={(file) => void handlePick(file)}
        />

        <label className="block text-sm font-medium text-ink">
          Name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1.5 w-full rounded-2xl border border-border bg-lilac-soft px-4 py-3 outline-none focus:border-primary"
          />
        </label>

        <label className="block text-sm font-medium text-ink">
          Date of birth
          <input
            type="date"
            value={dateOfBirth}
            onChange={(e) => setDateOfBirth(e.target.value)}
            className="mt-1.5 w-full rounded-2xl border border-border bg-lilac-soft px-4 py-3 outline-none focus:border-primary"
          />
        </label>

        <label className="block text-sm font-medium text-ink">
          Sex
          <select
            value={sex}
            onChange={(e) => setSex(e.target.value as BabyProfile['sex'])}
            className="mt-1.5 w-full rounded-2xl border border-border bg-lilac-soft px-4 py-3 outline-none focus:border-primary"
          >
            <option value="">Prefer not to say</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
        </label>

        <label className="block text-sm font-medium text-ink">
          Likes
          <input
            value={likes}
            onChange={(e) => setLikes(e.target.value)}
            className="mt-1.5 w-full rounded-2xl border border-border bg-lilac-soft px-4 py-3 outline-none focus:border-primary"
          />
        </label>

        <label className="block text-sm font-medium text-ink">
          Dislikes
          <input
            value={dislikes}
            onChange={(e) => setDislikes(e.target.value)}
            className="mt-1.5 w-full rounded-2xl border border-border bg-lilac-soft px-4 py-3 outline-none focus:border-primary"
          />
        </label>

        <label className="block text-sm font-medium text-ink">
          Allergies
          <textarea
            value={allergies}
            onChange={(e) => setAllergies(e.target.value)}
            rows={2}
            className="mt-1.5 w-full resize-none rounded-2xl border border-border bg-lilac-soft px-4 py-3 outline-none focus:border-primary"
          />
        </label>

        <label className="block text-sm font-medium text-ink">
          Vaccination notes
          <textarea
            value={vaccinationNotes}
            onChange={(e) => setVaccinationNotes(e.target.value)}
            rows={2}
            className="mt-1.5 w-full resize-none rounded-2xl border border-border bg-lilac-soft px-4 py-3 outline-none focus:border-primary"
          />
        </label>

        {error ? <p className="text-sm text-danger">{error}</p> : null}

        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className="mt-1 rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Save profile'}
        </button>
      </div>
    </Sheet>
  )
}
