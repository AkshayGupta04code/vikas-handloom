import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../auth/AuthContext'
import type { Category, Product, ProductPage } from '../lib/types'
import { BUSINESS, fmt, telLink } from '../lib/business'
import ProductCard from '../components/ProductCard'
import SearchBar from '../components/SearchBar'
import { CategoryCard } from './Categories'

const img = (n: string) => `/images/home/${n}.jpg`

function Tile({ to, src, label, className = '', pos = '50% 50%' }: { to: string; src: string; label: string; className?: string; pos?: string }) {
  return (
    <Link to={to} aria-label={label} className={`group relative block overflow-hidden rounded-[28px] bg-sand ${className}`}>
      <img src={img(src)} alt="" loading="lazy" draggable={false} style={{ objectPosition: pos }} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
    </Link>
  )
}

const Arrow = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12h14M13 6l6 6-6 6" /></svg>
)

const ROUND: [string, string, string][] = [
  ['carpet-brown', 'Carpets', '/shop'], ['curtain-grey', 'Curtains', '/shop'], ['saree-purple', 'Sarees', '/shop'], ['hero-cushions', 'Cushions', '/shop'],
  ['bedsheets', 'Bedsheets', '/shop'], ['doormat', 'Door mats', '/shop'], ['bolsters', 'Bolsters', '/shop'], ['batik-green', 'Fabrics', '/shop'],
]
const GRID: [string, string, string[], string][] = [
  ['curtain-brown', '50% 50%', ['#5a141e', '#e4d6bd', '#b98b2e'], 'Curtains'], ['saree-purple', '50% 50%', ['#4b1766', '#b98b2e'], 'Sarees'],
  ['rugs-oval', '40% 50%', ['#d4607a', '#2f8f6a', '#2f5fa8'], 'Rugs'], ['suit-teal', '50% 50%', ['#6a8f93'], 'Suits'],
  ['carpet-brown', '50% 50%', ['#3b1d12', '#e4d6bd'], 'Carpets'], ['bedsheets', '50% 50%', ['#a3414a', '#7a8f4a'], 'Bedsheets'],
  ['bolsters', '50% 50%', ['#4fb4d8'], 'Bolsters'], ['batik-green', '50% 50%', ['#9bbf3a', '#b4552b'], 'Fabrics'],
]

function Row({ title, q, link }: { title: string; q: string; link: string }) {
  const [items, setItems] = useState<Product[]>([])
  useEffect(() => { api<ProductPage>(`/api/products?${q}&size_=4`).then((d) => setItems(d.items)).catch(() => {}) }, [q])
  if (!items.length) return null
  return (
    <section className="container-x mt-14"><div className="mb-4 flex items-end justify-between"><h2 className="text-2xl font-semibold sm:text-3xl">{title}</h2><Link to={link} className="text-sm text-maroon underline">View all</Link></div>
      <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div></section>
  )
}

export default function Home() {
  const { session } = useAuth()
  const [cats, setCats] = useState<Category[]>([])
  useEffect(() => { if (session) api<Category[]>('/api/categories').then(setCats).catch(() => {}) }, [session])

  return (
    <>
      <section className="container-x pt-4 lg:pt-6">
        <div className="grid gap-3 sm:gap-5 lg:h-[660px] lg:grid-cols-12 lg:grid-rows-2">
          <Tile to="/categories" src="hero-curtain" label="Explore collections" className="aspect-[4/3] lg:col-span-5 lg:row-span-2 lg:aspect-auto" pos="30% 50%" />
          <Tile to="/shop" src="hero-carpet" label="Shop carpets" className="aspect-[3/4] lg:col-span-3 lg:row-span-2 lg:aspect-auto" />
          <Tile to="/shop" src="hero-saree" label="Shop sarees" className="aspect-[16/9] lg:col-span-4 lg:aspect-auto" pos="50% 35%" />
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:col-span-4">
            <Tile to="/shop" src="hero-cushions" label="Shop cushions" className="aspect-square lg:aspect-auto" />
            <Tile to="/showroom" src="hero-mat" label="Virtual showroom" className="aspect-square bg-maroon lg:aspect-auto" />
          </div>
        </div>
        <div className="mt-5 max-w-xl"><SearchBar /></div>
      </section>

      <section className="container-x mt-12 lg:mt-16">
        <div className="flex gap-4 overflow-x-auto pb-3 lg:justify-between lg:overflow-visible">
          {ROUND.map(([s, l, to], i) => (
            <Link key={s} to={to} aria-label={l} className={`h-28 w-28 shrink-0 overflow-hidden rounded-full ring-4 ring-offset-4 ring-offset-ivory transition hover:-translate-y-1 lg:h-32 lg:w-32 ${i === 0 ? 'ring-gold' : 'ring-sand'}`}>
              <img src={img(s)} alt="" loading="lazy" draggable={false} className="h-full w-full object-cover" />
            </Link>
          ))}
        </div>
      </section>

      <section className="container-x mt-14 lg:mt-20">
        <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
          {GRID.map(([s, pos, dots, l]) => (
            <div key={s}>
              <Tile to="/shop" src={s} label={l} pos={pos} className="aspect-[4/5]" />
              <div className="mt-3 flex items-center gap-1.5">
                {dots.map((c) => <span key={c} className="h-3.5 w-3.5 rounded-full border-2 border-white ring-1 ring-sand" style={{ background: c }} />)}
                <span className="ml-auto h-5 w-16 rounded-full bg-maroon" aria-hidden />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="container-x mt-16 lg:mt-24">
        <div className="grid gap-3 sm:gap-5 lg:h-[520px] lg:grid-cols-12">
          <div className="relative aspect-[16/10] overflow-hidden rounded-[28px] bg-sand lg:col-span-7 lg:aspect-auto">
            <img src={img('carpet-brown')} alt="" loading="lazy" draggable={false} className="h-full w-full object-cover" style={{ objectPosition: '50% 40%' }} />
            <Link to="/shop" aria-label="Browse carpets" className="absolute bottom-6 right-6 grid h-16 w-16 place-items-center rounded-full bg-maroon text-white shadow-soft transition hover:scale-105"><Arrow /></Link>
          </div>
          <Tile to="/shop" src="rugs-oval" label="Shop rugs" className="aspect-[16/10] lg:col-span-5 lg:aspect-auto" pos="30% 70%" />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:mt-5 sm:gap-5 lg:h-[380px] lg:grid-cols-4">
          <Tile to="/shop" src="batik-brown" label="Fabrics" className="aspect-square lg:aspect-auto" />
          <Tile to="/shop" src="mats-pink" label="Mats" className="aspect-square lg:aspect-auto" pos="50% 60%" />
          <Tile to="/shop" src="hero-cushions" label="Cushions" className="aspect-square lg:aspect-auto" />
          <Tile to="/shop" src="hero-curtain" label="Curtains" className="aspect-square lg:aspect-auto" pos="70% 50%" />
        </div>
      </section>

      {session ? (
        <>
          <section className="container-x mt-14"><div className="mb-4 flex items-end justify-between"><h2 className="text-2xl font-semibold sm:text-3xl">Shop by category</h2><Link to="/categories" className="text-sm text-maroon underline">All categories</Link></div>
            <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">{cats.slice(0, 8).map((c, i) => <CategoryCard key={c.id} c={c} i={i} />)}</div></section>
          <Row title="Featured products" q="featured=true" link="/shop?featured=true" />
          <Row title="New arrivals" q="newArrival=true" link="/shop?newArrival=true" />
          <Row title="Popular collections" q="popular=true" link="/shop?popular=true" />
        </>
      ) : (
        <section className="container-x mt-14"><div className="flex flex-wrap items-center justify-between gap-4 rounded-[28px] bg-maroon-dark p-6 sm:p-8">
          <p className="max-w-xl text-white/80">Catalogue access is issued by the shop. Call to get your username and password.</p>
          <div className="flex flex-wrap gap-3"><Link to="/login" className="btn-gold">Login</Link><a href={telLink(BUSINESS.general[0])} className="btn border border-white/60 text-white hover:bg-white hover:text-maroon">Call {fmt(BUSINESS.general[0])}</a></div></div></section>
      )}
      <div className="h-16" />
    </>
  )
}
