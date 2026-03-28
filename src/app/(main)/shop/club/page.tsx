import { Metadata } from 'next'
import { redirect } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { ShieldAlert, Crown, ArrowRight, Lock } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Le Vault — Club Cadran VIP',
  description: 'Garde-temps exclusifs et éditions limitées réservés aux membres VIP du Club Cadran.',
}
export const dynamic = 'force-dynamic'

const levelWeights: Record<string, number> = { NONE: 0, SILVER: 1, GOLD: 2, PLATINUM: 3 }

export default async function ClubVaultPage() {
  const session = await auth()
  if (!session?.user?.id) redirect('/auth/connexion?callbackUrl=/shop/club')

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { vipLevel: true, name: true }
  })

  const vipLevel = user?.vipLevel ?? 'NONE'
  const isVip = levelWeights[vipLevel] > 0

  if (!isVip) {
    return (
      <div className="min-h-screen bg-[#f4f7fb] pt-32 pb-20 px-4">
        <div className="max-w-md mx-auto text-center">
          <div className="w-20 h-20 bg-white rounded-lg border border-[#e2e8f0] flex items-center justify-center mx-auto mb-8 shadow-sm">
            <Lock size={32} className="text-[#cbd5e1]" strokeWidth={1.5} />
          </div>
          <p className="page-kicker mb-3">Accès Restreint</p>
          <h1 className="page-title mb-6">Le Vault Privé</h1>
          <p className="text-[#637089] text-sm leading-relaxed mb-10">
            Cet espace d'exception est exclusivement réservé aux membres du Club Cadran.
            Découvrez des pièces uniques et des éditions limitées inaccessibles au grand public.
          </p>
          <div className="p-6 bg-white border border-[#e2e8f0] rounded-lg">
            <p className="text-[10px] font-bold text-[#c6902f] tracking-widest uppercase mb-4">Rejoindre le Club</p>
            <p className="text-xs text-[#637089] mb-6">Cumulativement à vos achats, vous débloquerez de nouveaux niveaux de privilèges.</p>
            <Link href="/shop/profile" className="btn-gold w-full">
              Voir mon statut VIP
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // User is VIP
  const exclusiveProducts = await prisma.product.findMany({
    where: { 
      isActive: true, 
      minVipLevel: { not: 'NONE' } 
    },
    include: {
      images: { orderBy: { position: 'asc' }, take: 1 },
      brand: true,
      category: true,
    },
    orderBy: { price: 'desc' }
  })

  const userWeight = levelWeights[vipLevel]
  const accessible = exclusiveProducts.filter(p => levelWeights[p.minVipLevel] <= userWeight)
  const locked = exclusiveProducts.filter(p => levelWeights[p.minVipLevel] > userWeight)

  return (
    <div className="min-h-screen bg-[#f4f7fb] pt-24 pb-20">
      {/* Header */}
      <div className="bg-white border-b border-[#e2e8f0] py-16 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(36,213,209,0.03)_0%,transparent_60%)]" />
        <div className="max-w-7xl mx-auto px-4 md:px-8 text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#fff8eb] border border-[#f5ddb1] rounded-full text-[10px] font-bold uppercase tracking-widest text-[#b08030] mb-6">
            <Crown size={12} />
            Membre {vipLevel}
          </div>
          <h1 className="page-title mb-6">Le Vault</h1>
          <p className="text-[#637089] max-w-2xl mx-auto text-sm leading-relaxed">
            Bienvenue dans la réserve privée, {user?.name}. Découvrez des pièces d'horlogerie d'exception réservées à nos membres les plus fidèles.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-8 py-16 space-y-16">
        {accessible.length === 0 && locked.length === 0 && (
          <div className="text-center py-20 bg-white rounded-lg border border-[#e2e8f0]">
             <p className="text-[#637089] italic">Le Vault est actuellement en cours de réapprovisionnement.</p>
          </div>
        )}

        {accessible.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-8 pb-4 border-b border-[#f1f5f9]">
              <h2 className="text-xl font-bold text-[#0d1b3e]">Vos Accès Privilèges</h2>
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#24bcb8]">{accessible.length} pièces</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {accessible.map(p => (
                <Link key={p.id} href={`/shop/products/${p.slug}`} className="group relative bg-white border border-[#e2e8f0] rounded-lg overflow-hidden transition-all hover:border-[#c3d0e4]">
                  <div className="aspect-[4/5] relative bg-[#f8fafc]">
                    {p.images[0] && (
                      <Image src={p.images[0].url} alt={p.name} fill className="object-contain" />
                    )}
                    <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm border border-[#e2e8f0] px-3 py-1 rounded-sm">
                      <span className="text-[9px] text-[#0d1b3e] font-bold tracking-widest uppercase">Exclusivité {p.minVipLevel}</span>
                    </div>
                  </div>
                  <div className="p-6 text-center">
                    <p className="text-[10px] text-[#24bcb8] font-bold uppercase tracking-widest mb-1">{p.brand?.name}</p>
                    <h3 className="text-base font-bold text-[#0d1b3e] mb-3 line-clamp-1">{p.name}</h3>
                    <div className="inline-flex items-center gap-2 text-xs font-bold text-[#0d1b3e] group-hover:text-[#24bcb8] transition-colors">
                      Demander l'accès <ArrowRight size={14} />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {locked.length > 0 && (
          <section className="opacity-60 hover:opacity-100 transition-opacity duration-500">
             <div className="flex items-center justify-between mb-8 pb-4 border-b border-[#f1f5f9]">
              <h2 className="text-xl font-bold text-[#637089] flex items-center gap-3">
                <span>Collections Réservées</span>
                <span className="px-2 py-0.5 bg-[#f1f5f9] text-[9px] font-bold rounded text-[#94a3b8] uppercase tracking-widest">Verrouillé</span>
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 grayscale">
              {locked.map(p => (
                <div key={p.id} className="bg-[#f8fafc] border border-[#e2e8f0] rounded-lg overflow-hidden">
                  <div className="aspect-[4/5] relative opacity-50">
                    {p.images[0] && (
                      <Image src={p.images[0].url} alt={p.name} fill className="object-contain blur-sm" />
                    )}
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="bg-white/90 border border-[#e2e8f0] p-4 text-center backdrop-blur-md rounded-lg">
                        <p className="text-[9px] text-[#637089] uppercase tracking-widest mb-1 font-bold">Niveau requis</p>
                        <p className="text-[#b08030] font-bold text-sm tracking-[0.2em]">{p.minVipLevel}</p>
                      </div>
                    </div>
                  </div>
                  <div className="p-6 text-center">
                    <p className="text-[10px] text-[#94a3b8] font-bold uppercase tracking-widest mb-1">Pièce Signature</p>
                    <h3 className="text-sm font-bold text-[#94a3b8]">Consultation restreinte</h3>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
