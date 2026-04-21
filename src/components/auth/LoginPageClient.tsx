'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Eye, EyeOff, ArrowLeft } from 'lucide-react'
import { signIn } from 'next-auth/react'
import toast from 'react-hot-toast'
import GoogleRedirectOverlay from '@/components/auth/GoogleRedirectOverlay'
import LoginMotionIcon from '@/components/lottie/LoginMotionIcon'
import Loading01MotionIcon from '@/components/lottie/Loading01MotionIcon'
import GoogleSpinLoader from '@/components/lottie/GoogleSpinLoader'

export default function LoginPageClient() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const callbackUrl = searchParams.get('callbackUrl') ?? '/'
  const reason = searchParams.get('reason')
  const authError = searchParams.get('error')
  const [form, setForm] = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [googlePhase, setGooglePhase] = useState<'redirecting' | 'chooser' | 'finalizing'>('redirecting')
  const [showPassword, setShowPassword] = useState(false)
  const [loginHovered, setLoginHovered] = useState(false)

  const reasonMessage =
    reason === 'cart'
      ? 'Connectez-vous pour ajouter des articles a votre panier.'
      : reason === 'wishlist'
        ? 'Connectez-vous pour gerer vos favoris.'
        : reason === 'support'
          ? "Connectez-vous pour contacter l'assistance."
          : null

  const authErrorMessage =
    authError === 'AccessDenied'
      ? "Nous n'avons pas pu valider votre compte Google."
      : authError === 'Configuration'
        ? "La connexion Google n'est pas encore configuree sur cet environnement."
        : authError
          ? "La connexion Google n'a pas abouti. Reessayez dans un instant."
          : null

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setLoading(true)
    const res = await signIn('credentials', { ...form, redirect: false, callbackUrl })
    setLoading(false)

    if (res?.error) {
      toast.error('Email ou mot de passe incorrect')
      return
    }

    const target = (() => {
      if (res?.url) {
        try {
          const url = new URL(res.url)
          return `${url.pathname}${url.search}`
        } catch {
          return res.url
        }
      }
      return callbackUrl
    })()

    if (typeof window !== 'undefined') {
      window.location.assign(target)
      return
    }

    router.push(target)
    router.refresh()
  }

  const handleGoogleSignIn = async () => {
    try {
      setGoogleLoading(true)
      setGooglePhase('redirecting')
      await signIn('google', { callbackUrl })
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

        <div className="w-full max-w-[480px] bg-white border border-[#e2e8f0] rounded-lg p-8 sm:p-10">
          <div className="mb-8 text-left">
            <h1 className="text-3xl font-bold text-[#0d1b3e] mb-2 tracking-tight">Connexion</h1>
            <p className="text-sm text-[#637089]">Accedez a votre compte personnel ou professionnel</p>
          </div>

          {(reasonMessage || authErrorMessage) && (
            <div className="mb-6 p-4 bg-[#f8fafc] border border-[#e2e8f0] rounded text-sm text-[#0d1b3e] font-medium leading-relaxed">
              {reasonMessage || authErrorMessage}
            </div>
          )}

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

          <div className="relative mb-8 text-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#f1f5f9]" />
            </div>
            <span className="relative px-4 bg-white text-xs font-semibold text-[#637089]">
              Ou connectez-vous avec votre e-mail
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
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

            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={form.password}
                onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
                className="w-full px-4 py-3 bg-white border border-[#e2e8f0] rounded-md focus:outline-none focus:border-[#24bcb8] text-[#0d1b3e] text-sm pr-12 transition-all"
                placeholder="Mot de passe"
              />
              <button
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#94a3b8] hover:text-[#0d1b3e] transition-colors"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <div className="text-right">
              <Link href="/auth/forgot-password" className="text-sm font-bold text-[#0d1b3e] hover:underline">
                Mot de passe oublie ?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              onMouseEnter={() => setLoginHovered(true)}
              onMouseLeave={() => setLoginHovered(false)}
              onFocus={() => setLoginHovered(true)}
              onBlur={() => setLoginHovered(false)}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-[#0d1b3e] py-4 font-bold text-white transition-all hover:bg-[#1a2d5e]"
            >
              {loading ? (
                <Loading01MotionIcon active className="h-5 w-5 text-white" size={20} />
              ) : (
                <>
                  <LoginMotionIcon
                    active={loginHovered}
                    className="h-5 w-5"
                    size={20}
                  />
                  Se connecter
                </>
              )}
            </button>
          </form>

          <div className="mt-12">
            <h2 className="text-xl font-bold text-[#0d1b3e] mb-2 tracking-tight">Creer un compte</h2>
            <p className="text-sm text-[#637089] mb-6">Vous n'avez pas encore de compte ? Creez-en un, personnel ou professionnel.</p>
            <Link
              href="/auth/register"
              className="w-full h-12 flex items-center justify-center border border-[#e2e8f0] rounded-md text-[#0d1b3e] font-bold text-sm hover:bg-[#f8fafc] transition-all"
            >
              Creer un compte
            </Link>
          </div>
        </div>
      </div>
    </>
  )
}
