import { signOut } from 'next-auth/react'

export async function logoutAndRedirect(path = '/') {
  await signOut({ redirect: false })

  if (typeof window !== 'undefined') {
    window.location.assign(path)
  }
}
