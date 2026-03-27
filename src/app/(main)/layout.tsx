import ShopShell from '@/components/layout/ShopShell'

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return <ShopShell>{children}</ShopShell>
}
