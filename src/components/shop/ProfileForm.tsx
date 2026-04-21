'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import Loading01MotionIcon from '@/components/lottie/Loading01MotionIcon'
import LogoutMotionIcon from '@/components/lottie/LogoutMotionIcon'
import UserCheckMotionIcon from '@/components/lottie/UserCheckMotionIcon'
import UserRoundPenMotionIcon from '@/components/lottie/UserRoundPenMotionIcon'
import { cn } from '@/lib/utils'
import { logoutAndRedirect } from '@/lib/auth-client'
import PhoneInput from '@/components/ui/PhoneInput'
import { parseStoredPhone } from '@/lib/phone'

export default function ProfileForm({
  initialName,
  initialPhone,
  email,
}: {
  initialName: string
  initialPhone: string
  email: string
}) {
  const initialInternationalPhone = useMemo(
    () => parseStoredPhone(initialPhone).international,
    [initialPhone]
  )
  const [name, setName] = useState(initialName)
  const [savedName, setSavedName] = useState(initialName)
  const [phone, setPhone] = useState(initialInternationalPhone)
  const [savedPhone, setSavedPhone] = useState(initialInternationalPhone)
  const [loading, setLoading] = useState(false)
  const [phoneError, setPhoneError] = useState('')
  const [isSaveHovered, setIsSaveHovered] = useState(false)
  const [isLogoutHovered, setIsLogoutHovered] = useState(false)
  const [showSaveSuccess, setShowSaveSuccess] = useState(false)
  const [saveSuccessToken, setSaveSuccessToken] = useState(0)
  const saveSuccessResetRef = useRef<number | null>(null)

  useEffect(() => {
    setName(initialName)
    setSavedName(initialName)
  }, [initialName])

  useEffect(() => {
    setPhone(initialInternationalPhone)
    setSavedPhone(initialInternationalPhone)
  }, [initialInternationalPhone])

  const hasProfileChanges =
    name.trim() !== savedName.trim() || phone !== savedPhone

  useEffect(() => {
    if (!hasProfileChanges || !showSaveSuccess) return
    setShowSaveSuccess(false)
  }, [hasProfileChanges, showSaveSuccess])

  useEffect(() => {
    return () => {
      if (saveSuccessResetRef.current) {
        window.clearTimeout(saveSuccessResetRef.current)
      }
    }
  }, [])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (phone && phoneError) {
      toast.error(phoneError)
      return
    }
    if (!hasProfileChanges) {
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/users/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error || 'Impossible de mettre à jour le profil')
      toast.success('Profil mis à jour')
      setSavedName(name)
      setSavedPhone(phone)
      setShowSaveSuccess(true)
      setSaveSuccessToken((current) => current + 1)

      if (saveSuccessResetRef.current) {
        window.clearTimeout(saveSuccessResetRef.current)
      }

      saveSuccessResetRef.current = window.setTimeout(() => {
        setShowSaveSuccess(false)
      }, 1800)
    } catch (err: any) {
      toast.error(err?.message ?? 'Erreur mise à jour du profil')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label className="text-xs tracking-widest uppercase text-silver-400 mb-2 block font-sans">
          Email
        </label>
        <input value={email} disabled className="input-luxury opacity-70" />
      </div>

      <div>
        <label className="text-xs tracking-widest uppercase text-silver-400 mb-2 block font-sans">
          Nom
        </label>
        <input value={name} onChange={(e) => setName(e.target.value)} className="input-luxury" placeholder="Votre nom" />
      </div>

      <div>
        <PhoneInput
          label="Téléphone"
          value={phone}
          onChange={setPhone}
          onMetaChange={(meta) => setPhoneError(meta.international && !meta.isValid ? meta.message : '')}
          shellClassName="items-start"
          buttonClassName="input-luxury h-[50px] rounded-[12px] px-3 py-0"
          inputClassName="input-luxury"
          helperText={phoneError || undefined}
          helperClassName={cn(phoneError ? 'text-red-500' : undefined)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
        <button
          type="submit"
          disabled={loading}
          onMouseEnter={() => setIsSaveHovered(true)}
          onMouseLeave={() => setIsSaveHovered(false)}
          onFocus={() => setIsSaveHovered(true)}
          onBlur={() => setIsSaveHovered(false)}
          className={cn(
            'btn-gold w-full justify-center',
            (hasProfileChanges || showSaveSuccess) && 'gap-2',
            loading && 'opacity-80'
          )}
        >
          {loading ? (
            <span className="flex items-center gap-2">
              <Loading01MotionIcon active className="h-4 w-4 text-dark-700" size={16} />
              Enregistrement…
            </span>
          ) : (
            <>
              {showSaveSuccess ? (
                <UserCheckMotionIcon
                  active
                  playToken={saveSuccessToken}
                  className="h-4 w-4"
                />
              ) : hasProfileChanges ? (
                <UserRoundPenMotionIcon active={isSaveHovered} className="h-4 w-4" />
              ) : null}
              {showSaveSuccess ? 'Enregistre' : 'Enregistrer'}
            </>
          )}
        </button>
        <button
          type="button"
          onMouseEnter={() => setIsLogoutHovered(true)}
          onMouseLeave={() => setIsLogoutHovered(false)}
          onFocus={() => setIsLogoutHovered(true)}
          onBlur={() => setIsLogoutHovered(false)}
          onClick={() => void logoutAndRedirect('/')}
          className="btn-outline w-full justify-center gap-2"
        >
          <LogoutMotionIcon active={isLogoutHovered} className="h-4 w-4" />
          Se déconnecter
        </button>
      </div>
    </form>
  )
}
