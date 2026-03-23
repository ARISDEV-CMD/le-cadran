import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import CartDrawer from '@/components/layout/CartDrawer'

export default function ShopShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col min-h-screen bg-ivory">
      <Navbar />
      <CartDrawer />
      <main id="main-content" className="flex-1">{children}</main>
      <Footer />
    </div>
  )
}
