'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, ArrowLeft } from 'lucide-react'
import { signIn } from 'next-auth/react'
import toast from 'react-hot-toast'
import GoogleRedirectOverlay from '@/components/auth/GoogleRedirectOverlay'
import Loading01MotionIcon from '@/components/lottie/Loading01MotionIcon'
import GoogleSpinLoader from '@/components/lottie/GoogleSpinLoader'
import PhoneInput from '@/components/ui/PhoneInput'
import { cn } from '@/lib/utils'

export default function RegisterPage() {
  const router = useRouter()
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' })
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [googlePhase, setGooglePhase] = useState<'redirecting' | 'chooser' | 'finalizing'>('redirecting')
  const [showPassword, setShowPassword] = useState(false)
  const [phoneError, setPhoneError] = useState('')

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (form.phone && phoneError) {
      toast.error(phoneError)
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        throw new Error(data?.error || 'Erreur lors de la creation du compte')
      }
      router.push('/auth/login')
    } catch (err: any) {
      toast.error(err?.message || 'Erreur lors de la creation du compte')
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleSignIn = async () => {
    try {
      setGoogleLoading(true)
      setGooglePhase('redirecting')
      await signIn('google', { callbackUrl: '/shop/profile' })
    } catch {
      setGoogleLoading(false)
      toast.error('Impossible de lancer la connexion Google pour le moment.')
    }
  }

  useEffect(() => {
    if (!googleLoading) return

    const chooserTimer = window.setTimeout(() => setGooglePhase('chooser'), 1200)
    const finalizingTimer = window.setTimeout(() => setGooglePhase('finalizing'), 5000)

    return () => {
      window.clearTimeout(chooserTimer)
      window.clearTimeout(finalizingTimer)
    }
  }, [googleLoading])

  return (
    <>
      <GoogleRedirectOverlay open={googleLoading} phase={googlePhase} />
      <div className="min-h-screen bg-[#f4f7fb] flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-[480px] mb-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-sm font-bold text-[#0d1b3e] hover:text-[#24bcb8] transition-colors"
          >
            <ArrowLeft size={16} strokeWidth={2.5} />
            <span className="underline underline-offset-2">Retour</span>
          </Link>
        </div>

        <div className="w-full max-w-[480px] bg-white border border-[#e2e8f0] rounded-lg p-8 sm:p-10 shadow-none">
          <div className="mb-8 text-left">
            <h1 className="text-3xl font-bold text-[#0d1b3e] mb-2 tracking-tight">Creer un compte</h1>
            <p className="text-sm text-[#637089]">
              Rejoignez la boutique Le Cadran et gardez toutes vos commandes, favoris et conseils au meme endroit.
            </p>
          </div>

          <div className="mb-8">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={googleLoading}
              className="flex w-full items-center justify-center gap-3 rounded-md border border-[#e2e8f0] bg-white py-3 transition-colors hover:bg-[#f8fafc]"
            >
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
              </svg>
              <span className="flex items-center gap-2 text-sm font-bold text-[#0d1b3e]">
                {googleLoading ? <GoogleSpinLoader className="h-4 w-4" size={16} /> : null}
                {googleLoading ? 'Redirection vers Google...' : 'Continuer avec Google'}
              </span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-4">
              <div>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                  className="w-full px-4 py-3 bg-white border border-[#e2e8f0] rounded-md focus:outline-none focus:border-[#24bcb8] text-[#0d1b3e] text-sm transition-all"
                  placeholder="Nom complet (ex: Jean Dupont)"
                />
              </div>

              <div>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                  className="w-full px-4 py-3 bg-white border border-[#e2e8f0] rounded-md focus:outline-none focus:border-[#24bcb8] text-[#0d1b3e] text-sm transition-all"
                  placeholder="Adresse e-mail"
                />
              </div>

              <PhoneInput
                label="Telephone"
                value={form.phone}
                onChange={(phone) => setForm((current) => ({ ...current, phone }))}
                onMetaChange={(meta) => setPhoneError(meta.international && !meta.isValid ? meta.message : '')}
                shellClassName="items-start"
                buttonClassName="rounded-md border-[#e2e8f0]"
                inputClassName="rounded-md border-[#e2e8f0] focus:border-[#24bcb8]"
                helperText={phoneError || undefined}
                helperClassName={cn('text-[#637089]', phoneError && 'text-red-500')}
              />

              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={form.password}
                  onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
                  className="w-full px-4 py-3 bg-white border border-[#e2e8f0] rounded-md focus:outline-none focus:border-[#24bcb8] text-[#0d1b3e] text-sm pr-12 transition-all"
                  placeholder="Creer un mot de passe"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#94a3b8] hover:text-[#0d1b3e] transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <p className="text-[11px] text-[#637089] leading-relaxed">
              En creant un compte, vous acceptez nos <span className="underline italic">Conditions generales</span> et notre{' '}
              <span className="underline italic">Politique de confidentialite</span>.
            </p>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-[#0d1b3e] text-white font-bold rounded-md hover:bg-[#1a2d5e] transition-all flex items-center justify-center mt-2"
            >
              {loading ? (
                <Loading01MotionIcon active className="h-5 w-5 text-white" size={20} />
              ) : (
                'Creer mon compte'
              )}
            </button>
          </form>

          <div className="mt-10 pt-8 border-t border-[#f1f5f9] text-center">
            <p className="text-sm text-[#637089]">
              Vous avez deja un compte ?{' '}
              <Link href="/auth/login" className="font-bold text-[#0d1b3e] hover:text-[#24bcb8] transition-colors whitespace-nowrap">
                Connectez-vous ici
              </Link>
            </p>
          </div>
        </div>
      </div>
    </>
  )
}
