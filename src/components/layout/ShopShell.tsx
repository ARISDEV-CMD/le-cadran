import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import CartDrawer from '@/components/layout/CartDrawer'
import ScrollToTopButton from '@/components/layout/ScrollToTopButton'
import PromoPopup from '@/components/shop/PromoPopup'
import { getNavCategoryRoots } from '@/lib/nav-categories'

export default async function ShopShell({ children }: { children: React.ReactNode }) {
  const categoryRoots = await getNavCategoryRoots()

  return (
    <div className="flex flex-col min-h-screen bg-ivory">
      <Navbar initialCategoryRoots={categoryRoots} />
      <CartDrawer />
      <ScrollToTopButton />
      <main id="main-content" className="flex-1">{children}</main>
      <PromoPopup />
      <Footer />
    </div>
  )
}
