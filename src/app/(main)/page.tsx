import ShopHomePage from './shop/page'

export const revalidate = 300

export default async function RootPage() {
  return <ShopHomePage />
}
