import { useEffect, useState } from 'react'
import clsx from 'clsx'
import { PROFILE_PHOTO_EVENT, getProfilePhotoUrl } from '../../lib/profilePicture'
import { hashColor, initials } from '../../lib/format'
import { useStore } from '../../lib/store'
import type { PhotoVisibility } from '../../lib/auth'

/**
 * A member's avatar — shows their stored profile picture when one is present
 * and the viewer is allowed to see it, and falls back to coloured initials
 * otherwise (including when the picture is set to private and the viewer is not
 * the owner). Reacts to profile-picture changes anywhere in the app.
 */
export function ProfileAvatar({
  accountId,
  name,
  size = 'md',
  visibility = 'public',
  className,
}: {
  accountId: string
  name: string
  size?: 'sm' | 'md' | 'lg'
  visibility?: PhotoVisibility
  className?: string
}) {
  const { actor } = useStore()
  const [url, setUrl] = useState<string | null>(null)
  const canSee = accountId === actor.id || visibility !== 'private'

  useEffect(() => {
    let active = true
    if (!canSee) {
      setUrl(null)
      return
    }
    void getProfilePhotoUrl(accountId).then((u) => {
      if (active) setUrl(u)
    })
    const sync = () => {
      if (!active) return
      void getProfilePhotoUrl(accountId).then((u) => { if (active) setUrl(u) })
    }
    window.addEventListener(PROFILE_PHOTO_EVENT, sync)
    return () => {
      active = false
      window.removeEventListener(PROFILE_PHOTO_EVENT, sync)
    }
  }, [accountId, canSee])

  const sizeClass = size === 'sm' ? 'avatar--sm' : size === 'lg' ? 'avatar--lg' : 'avatar--md'

  if (url) {
    return (
      <img
        className={clsx('avatar', 'avatar--photo', sizeClass, className)}
        src={url}
        alt={`${name}'s profile picture`}
        loading="lazy"
      />
    )
  }
  return (
    <span
      className={clsx('avatar', sizeClass, className)}
      style={{ background: `color-mix(in oklab, ${hashColor(name)} 22%, transparent)`, color: hashColor(name) }}
      aria-label={name}
    >
      {initials(name)}
    </span>
  )
}
