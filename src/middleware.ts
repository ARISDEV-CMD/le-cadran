import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'

const authSecret = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl
  const callbackUrl = pathname + req.nextUrl.search
  const token = await getToken({
    req,
    secret: authSecret,
    secureCookie: req.nextUrl.protocol === 'https:',
  })

  // Protéger les routes admin
  if (pathname.startsWith('/admin')) {
    if (!token) {
      return NextResponse.redirect(new URL(`/auth/login?callbackUrl=${encodeURIComponent(callbackUrl)}`, req.url))
    }
    const role = (token as any).role
    if (!['ADMIN', 'SUPER_ADMIN'].includes(role)) {
      return NextResponse.redirect(new URL('/', req.url))
    }
  }

  // Protéger les routes client authentifiées
  const protectedPaths = ['/shop/checkout', '/shop/orders', '/shop/profile']
  if (protectedPaths.some(p => pathname.startsWith(p))) {
    if (!token) {
      return NextResponse.redirect(new URL(`/auth/login?callbackUrl=${encodeURIComponent(callbackUrl)}`, req.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*', '/shop/checkout', '/shop/orders/:path*', '/shop/profile/:path*'],
}
