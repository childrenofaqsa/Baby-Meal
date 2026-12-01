import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function isStandaloneDisplay(): boolean {
  if (window.matchMedia('(display-mode: standalone)').matches) return true
  const nav = navigator as Navigator & { standalone?: boolean }
  return nav.standalone === true
}

export function InstallSection() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null)
  const [hidden, setHidden] = useState(() => isStandaloneDisplay())

  useEffect(() => {
    if (hidden) return

    const onBeforeInstall = (event: Event) => {
      event.preventDefault()
      setDeferred(event as BeforeInstallPromptEvent)
    }

    const onInstalled = () => {
      setHidden(true)
      setDeferred(null)
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [hidden])

  if (hidden || !deferred) return null

  const handleInstall = async () => {
    await deferred.prompt()
    const { outcome } = await deferred.userChoice
    if (outcome === 'accepted') setHidden(true)
    setDeferred(null)
  }

  return (
    <section>
      <h2 className="mb-3 text-base font-bold text-ink">Install app</h2>
      <div className="rounded-2xl bg-surface p-4 shadow-sm">
        <p className="text-sm text-muted">
          Add Baby Meal Planner to your home screen for quicker access and a full-screen
          experience.
        </p>
        <button
          type="button"
          onClick={() => void handleInstall()}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-white hover:bg-primary-dark"
        >
          <Download className="size-4" />
          Install as app
        </button>
      </div>
    </section>
  )
}
