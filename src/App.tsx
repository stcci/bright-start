import { useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Images,
  LogIn,
  Mail,
  MapPin,
  Menu,
  Phone,
  Users,
  X,
} from 'lucide-react'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  DISTRICTS,
  FAQS,
  HERO_STATS,
  PARTNERS,
  PILLARS,
  type School,
} from '@/data/brightstart'
import { WidgetCardsShowcase } from '@/components/brightstart/WidgetCardsShowcase'
import { FoundationsShowcase } from '@/components/brightstart/FoundationsShowcase'

const PILLAR_ICONS = {
  users: Users,
  book: BookOpen,
  building: Building2,
}

export function App() {
  const [view, setView] = useState<'landing' | 'foundations' | 'widgets'>('landing')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [activeDistrictKey, setActiveDistrictKey] = useState('stma')
  const [loginOpen, setLoginOpen] = useState(false)
  const [galleryOpen, setGalleryOpen] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [loginEmail, setLoginEmail] = useState('')
  const [loginStatus, setLoginStatus] = useState<string | null>(null)
  const [selectedSchool, setSelectedSchool] = useState<{
    districtName: string
    school: School
  } | null>(null)

  const activeDistrict =
    DISTRICTS.find((d) => d.key === activeDistrictKey) ?? DISTRICTS[0]

  function handlePrototypeLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoginStatus(
      `Prototype sign-in preview for ${loginEmail || 'educator@brightstart.org'}. Connect to the PHP LMS backend to authenticate live sessions.`
    )
  }

  return (
    <div className="min-h-screen bg-white text-[#1f2937]">
      {/* Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-[#e2e8f0] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-[76px] max-w-[1200px] items-center justify-between gap-6 px-6">
          <a href="#hero" className="flex items-center gap-2.5">
            <img src="/logo.PNG" alt="Bright Start Logo" className="h-9 w-auto" />
            <span className="font-[Montserrat] text-lg font-extrabold tracking-wide text-[#17243a]">
              BRIGHT <span className="text-[#f9a21a]">START</span>
            </span>
          </a>

          <nav className="hidden items-center gap-7 md:flex">
            {[
              { label: 'Home', href: '#hero' },
              { label: 'About', href: '#about' },
              { label: 'Pillars', href: '#pillars' },
              { label: 'Districts', href: '#districts' },
              { label: 'FAQs', href: '#faq' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-sm font-semibold text-[#475569] transition-colors hover:text-[#28458b]"
              >
                {item.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => setGalleryOpen(true)}
              className="text-sm font-semibold text-[#475569] transition-colors hover:text-[#28458b]"
            >
              Gallery
            </button>
          </nav>

          <div className="flex items-center gap-3">
            <div className="hidden rounded-full border border-[#e2e8f0] bg-[#f6f8fc] p-0.5 sm:flex">
              <button
                type="button"
                onClick={() => setView('landing')}
                className={`rounded-full px-3 py-1 font-[Montserrat] text-xs font-semibold transition-colors ${
                  view === 'landing' ? 'bg-[#17243a] text-white' : 'text-[#64748b] hover:text-[#17243a]'
                }`}
              >
                Landing
              </button>
              <button
                type="button"
                onClick={() => setView('foundations')}
                className={`rounded-full px-3 py-1 font-[Montserrat] text-xs font-semibold transition-colors ${
                  view === 'foundations' ? 'bg-[#17243a] text-white' : 'text-[#64748b] hover:text-[#17243a]'
                }`}
              >
                Foundations
              </button>
              <button
                type="button"
                onClick={() => setView('widgets')}
                className={`rounded-full px-3 py-1 font-[Montserrat] text-xs font-semibold transition-colors ${
                  view === 'widgets' ? 'bg-[#17243a] text-white' : 'text-[#64748b] hover:text-[#17243a]'
                }`}
              >
                Widget Kit
              </button>
            </div>
            <Button
              onClick={() => {
                setLoginStatus(null)
                setLoginOpen(true)
              }}
              className="rounded-full bg-[#28458b] px-5 font-[Montserrat] text-sm font-semibold text-white hover:bg-[#203a78]"
            >
              Portal Log In
            </Button>
            <button
              type="button"
              aria-label="Toggle Menu"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#17243a] md:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-[#e2e8f0] bg-white px-6 py-4 md:hidden">
            <div className="flex flex-col gap-3">
              {['Home:#hero', 'About:#about', 'Pillars:#pillars', 'Districts:#districts', 'FAQs:#faq'].map(
                (entry) => {
                  const [label, href] = entry.split(':')
                  return (
                    <a
                      key={href}
                      href={href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="text-sm font-semibold text-[#475569]"
                    >
                      {label}
                    </a>
                  )
                }
              )}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false)
                  setGalleryOpen(true)
                }}
                className="text-left text-sm font-semibold text-[#475569]"
              >
                Gallery
              </button>
            </div>
          </div>
        )}
      </header>

      {view === 'widgets' ? (
        <WidgetCardsShowcase />
      ) : view === 'foundations' ? (
        <FoundationsShowcase />
      ) : (
        <>
      {/* Hero */}
      <section
        id="hero"
        className="relative overflow-hidden bg-[#17243a] pb-36 pt-20 text-white md:pt-24"
      >
        <div
          className="absolute inset-0 bg-cover bg-center opacity-35"
          style={{ backgroundImage: "url('/ste.jpg')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#17243a]/95 via-[#28458b]/75 to-[#17243a]/85" />

        <div className="relative z-10 mx-auto max-w-[1200px] px-6">
          <div className="max-w-[820px]">
            <Badge className="mb-6 rounded-full border border-[#f9a21a]/45 bg-[#f9a21a]/15 px-4 py-1.5 font-[Montserrat] text-[11px] font-semibold tracking-wider text-[#fef3dc] uppercase hover:bg-[#f9a21a]/20">
              Jubilee &amp; TEN Partners Initiative • Western Region, Ghana
            </Badge>
            <h1 className="font-[Montserrat] text-4xl leading-[1.12] font-extrabold tracking-tight text-white sm:text-5xl md:text-[58px]">
              Inspiring Excellence Through STEM Education
            </h1>
            <p className="mt-5 max-w-[660px] text-base leading-relaxed text-[#e2e8f0] sm:text-lg">
              The Bright Start Project is revolutionizing public education across seven coastal
              districts in Ghana&apos;s Western Region through teacher capacity building, STEM
              learning materials, and modern school infrastructure.
            </p>
            <div className="mt-8 flex flex-wrap gap-3.5">
              <a
                href="#about"
                className="inline-flex h-12 items-center justify-center rounded-full bg-[#f9a21a] px-7 font-[Montserrat] text-sm font-bold text-[#17243a] shadow-lg shadow-[#f9a21a]/25 transition-colors hover:bg-[#e58d0b]"
              >
                Explore the Project <ArrowRight className="ml-2 h-4 w-4" />
              </a>
              <Button
                variant="outline"
                onClick={() => {
                  setLoginStatus(null)
                  setLoginOpen(true)
                }}
                className="h-12 rounded-full border-white/80 bg-transparent px-7 font-[Montserrat] text-sm font-semibold text-white hover:bg-white/10 hover:text-white"
              >
                Log In to LMS Portal
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Elevated Stats Bar */}
      <div className="relative z-20 mx-auto -mt-16 max-w-[1200px] px-6">
        <Card className="rounded-2xl border-[#f1f5f9] bg-white shadow-[0_20px_44px_-10px_rgba(23,36,58,0.16)]">
          <CardContent className="grid grid-cols-2 gap-6 px-6 py-7 md:grid-cols-4 md:px-10">
            {HERO_STATS.map((stat) => (
              <div key={stat.label} className="text-center">
                <div
                  className={`font-[Montserrat] text-3xl font-extrabold md:text-4xl ${
                    stat.accent ? 'text-[#f9a21a]' : 'text-[#28458b]'
                  }`}
                >
                  {stat.value}
                </div>
                <div className="mt-1 text-sm font-semibold text-[#64748b]">{stat.label}</div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* About Section */}
      <section id="about" className="py-20 md:py-24">
        <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-6 md:grid-cols-2 md:gap-16">
          <div className="overflow-hidden rounded-2xl shadow-[0_20px_44px_-10px_rgba(23,36,58,0.14)]">
            <img
              src="/teach.png"
              alt="Classroom in Ghana's Western Region"
              className="h-[380px] w-full object-cover md:h-[420px]"
              loading="lazy"
            />
          </div>
          <div>
            <p className="font-[Montserrat] text-xs font-bold tracking-[0.12em] text-[#e58d0b] uppercase">
              About the Project
            </p>
            <h2 className="mt-2.5 font-[Montserrat] text-3xl leading-tight font-bold tracking-tight text-[#17243a] md:text-4xl">
              Transforming Public Education Across Coastal Ghana
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#475569]">
              Sponsored by Jubilee and TEN partners, the Bright Start Project is a transformative
              initiative aimed at revolutionizing public education in the coastal districts of
              Ghana&apos;s Western Region through sustainable STEM foundations.
            </p>
            <ul className="mt-6 space-y-3">
              {[
                'Enhancing Teacher Capacity Building',
                'Providing Essential Teaching and Learning Materials',
                'Delivering Vital Infrastructural Support',
              ].map((item) => (
                <li key={item} className="flex items-center gap-3 text-[15px] font-semibold text-[#28458b]">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#f9a21a]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Three Pillars */}
      <section id="pillars" className="bg-[#f6f8fc] py-20 md:py-24">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="mx-auto max-w-[660px] text-center">
            <p className="font-[Montserrat] text-xs font-bold tracking-[0.12em] text-[#e58d0b] uppercase">
              Our Three Pillars
            </p>
            <h2 className="mt-2.5 font-[Montserrat] text-3xl font-bold tracking-tight text-[#17243a] md:text-4xl">
              The Foundation of Our Approach
            </h2>
            <p className="mt-3 text-base text-[#64748b]">
              Three interconnected pillars designed to create lasting educational impact.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {PILLARS.map((pillar, idx) => {
              const Icon = PILLAR_ICONS[pillar.icon]
              return (
                <Card
                  key={pillar.title}
                  className="rounded-2xl border-[#e2e8f0] bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
                >
                  <CardContent className="p-8">
                    <div
                      className={`mb-5 inline-flex h-12 w-12 items-center justify-center rounded-xl ${
                        idx === 1 ? 'bg-[#fef3dc] text-[#e58d0b]' : 'bg-[#e8edf8] text-[#28458b]'
                      }`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>
                    <p
                      className={`font-[Montserrat] text-xs font-bold tracking-wider uppercase ${
                        idx === 1 ? 'text-[#e58d0b]' : 'text-[#28458b]'
                      }`}
                    >
                      {pillar.tag}
                    </p>
                    <h3 className="mt-2 font-[Montserrat] text-xl font-bold text-[#17243a]">
                      {pillar.title}
                    </h3>
                    <p className="mt-3 text-[15px] leading-relaxed text-[#475569]">
                      {pillar.description}
                    </p>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      </section>

      {/* Covered Districts */}
      <section id="districts" className="py-20 md:py-24">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="mx-auto max-w-[660px] text-center">
            <p className="font-[Montserrat] text-xs font-bold tracking-[0.12em] text-[#e58d0b] uppercase">
              Regional Reach
            </p>
            <h2 className="mt-2.5 font-[Montserrat] text-3xl font-bold tracking-tight text-[#17243a] md:text-4xl">
              Covered Coastal Districts
            </h2>
            <p className="mt-3 text-base text-[#64748b]">
              Seven coastal districts and fourteen partner schools across Ghana&apos;s Western
              Region.
            </p>
          </div>

          <div className="mt-12 grid gap-9 lg:grid-cols-2">
            {/* Interactive Coastal Corridor Card */}
            <div className="flex flex-col justify-between gap-6 rounded-2xl bg-[#17243a] p-8 text-white">
              <div>
                <p className="font-[Montserrat] text-[11px] font-bold tracking-[0.12em] text-[#f9a21a] uppercase">
                  Western Region Coastal Corridor
                </p>
                <h3 className="mt-1.5 font-[Montserrat] text-2xl font-bold">
                  7 Districts • 14 Partner Schools
                </h3>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {DISTRICTS.map((d) => {
                  const isActive = d.key === activeDistrictKey
                  return (
                    <button
                      key={d.key}
                      type="button"
                      onClick={() => setActiveDistrictKey(d.key)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-[Montserrat] text-xs font-semibold transition-all ${
                        isActive
                          ? 'bg-[#f9a21a] font-bold text-[#17243a]'
                          : 'bg-[#203a78] text-white hover:bg-[#3254a0]'
                      }`}
                    >
                      <MapPin className="h-3.5 w-3.5" />
                      {d.short}
                    </button>
                  )
                })}
              </div>

              <div className="rounded-xl border border-[#3254a0] bg-[#1a2f52] p-5">
                <p className="font-[Montserrat] text-[11px] font-bold tracking-wider text-[#f9a21a] uppercase">
                  Selected: {activeDistrict.name}
                </p>
                <div className="mt-3 space-y-2">
                  {activeDistrict.schools.map((school) => (
                    <button
                      key={school.name}
                      type="button"
                      onClick={() =>
                        setSelectedSchool({ districtName: activeDistrict.name, school })
                      }
                      className="flex w-full items-center justify-between rounded-lg bg-white/5 px-3.5 py-2.5 text-left text-sm text-white transition-colors hover:bg-white/15"
                    >
                      <span>{school.name}</span>
                      <Images className="h-4 w-4 shrink-0 text-[#f9a21a]" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* District Directory */}
            <div className="flex flex-col gap-2.5">
              {DISTRICTS.map((d) => {
                const isActive = d.key === activeDistrictKey
                return (
                  <button
                    key={d.key}
                    type="button"
                    onClick={() => setActiveDistrictKey(d.key)}
                    className={`flex items-center justify-between rounded-xl border px-4 py-3.5 text-left transition-all ${
                      isActive
                        ? 'border-[#28458b] bg-[#f1f5fb]'
                        : 'border-[#e2e8f0] bg-[#f6f8fc] hover:border-[#3254a0]'
                    }`}
                  >
                    <span
                      className={`font-[Montserrat] text-sm ${
                        isActive ? 'font-bold text-[#28458b]' : 'font-semibold text-[#17243a]'
                      }`}
                    >
                      {d.name}
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        isActive ? 'text-[#e58d0b]' : 'text-[#64748b]'
                      }`}
                    >
                      {d.schools.length} Schools{isActive ? ' • Active' : ''}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Focus on STEM & LMS */}
      <section className="bg-[#1a2f52] py-20 text-white">
        <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-6 md:grid-cols-2 md:gap-16">
          <div>
            <p className="font-[Montserrat] text-xs font-bold tracking-[0.12em] text-[#f9a21a] uppercase">
              STEM + Digital LMS
            </p>
            <h2 className="mt-2.5 font-[Montserrat] text-3xl leading-tight font-bold md:text-4xl">
              Focus on STEM Education &amp; Digital Progress Tracking
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#e2e8f0]">
              Through teacher training workshops, Learning Management System (LMS) development, and
              STEM-focused Teaching &amp; Learning Materials, both students and teachers gain the
              tools for meaningful scientific exploration—backed by monitoring &amp; evaluation
              frameworks that sustain long-term impact.
            </p>
            <Button
              onClick={() => {
                setLoginStatus(null)
                setLoginOpen(true)
              }}
              className="mt-7 h-11 rounded-full bg-[#f9a21a] px-7 font-[Montserrat] text-sm font-bold text-[#17243a] hover:bg-[#e58d0b]"
            >
              Explore LMS Portal <LogIn className="ml-2 h-4 w-4" />
            </Button>
          </div>
          <div className="overflow-hidden rounded-2xl shadow-2xl">
            <img
              src="/STEM.jpg"
              alt="Hands-on STEM laboratory session"
              className="h-[360px] w-full object-cover md:h-[400px]"
              loading="lazy"
            />
          </div>
        </div>
      </section>

      {/* Partners */}
      <section id="partners" className="bg-[#f6f8fc] py-20">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="text-center">
            <p className="font-[Montserrat] text-xs font-bold tracking-[0.12em] text-[#e58d0b] uppercase">
              Our Partners
            </p>
            <h2 className="mt-2 font-[Montserrat] text-3xl font-bold text-[#17243a]">
              Collaborating for Educational Transformation
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-5">
            {PARTNERS.map((p) => {
              const card = (
                <div className="flex h-24 items-center justify-center rounded-xl border border-[#e2e8f0] bg-white px-5 py-4 transition-all hover:-translate-y-0.5 hover:shadow-md">
                  <img src={p.logo} alt={p.name} className="max-h-14 w-auto object-contain" />
                </div>
              )
              return p.url ? (
                <a key={p.name} href={p.url} target="_blank" rel="noopener noreferrer">
                  {card}
                </a>
              ) : (
                <div key={p.name}>{card}</div>
              )
            })}
          </div>

          <div className="mt-10 text-center">
            <p className="font-[Montserrat] text-[11px] font-bold tracking-[0.12em] text-[#64748b] uppercase">
              Implemented By
            </p>
            <div className="mt-3 inline-flex rounded-xl border border-[#e2e8f0] bg-white px-8 py-4">
              <img src="/stcci.png" alt="STCCI" className="h-14 w-auto object-contain" />
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-20 md:py-24">
        <div className="mx-auto max-w-[840px] px-6">
          <div className="text-center">
            <p className="font-[Montserrat] text-xs font-bold tracking-[0.12em] text-[#e58d0b] uppercase">
              Frequently Asked Questions
            </p>
            <h2 className="mt-2.5 font-[Montserrat] text-3xl font-bold text-[#17243a] md:text-4xl">
              Common Questions About the Bright Start Portal
            </h2>
          </div>

          <Accordion defaultValue={['faq-0']} className="mt-10 space-y-3">
            {FAQS.map((item, idx) => (
              <AccordionItem
                key={item.q}
                value={`faq-${idx}`}
                className="rounded-xl border border-[#e2e8f0] bg-[#f6f8fc] px-6 data-[state=open]:border-[#28458b] data-[state=open]:bg-[#f1f5fb]"
              >
                <AccordionTrigger className="py-4 text-left font-[Montserrat] text-base font-semibold text-[#17243a] hover:no-underline data-[state=open]:text-[#28458b]">
                  {item.q}
                </AccordionTrigger>
                <AccordionContent className="pb-5 text-[15px] leading-relaxed text-[#475569]">
                  {item.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="bg-gradient-to-br from-[#28458b] to-[#1a2f52] py-20 text-center text-white">
        <div className="mx-auto max-w-[760px] px-6">
          <h2 className="font-[Montserrat] text-3xl font-extrabold md:text-4xl">
            Join Us in Transforming Education
          </h2>
          <p className="mt-4 text-base text-[#e2e8f0] md:text-lg">
            Together, we can create sustainable and meaningful improvements in the educational
            landscape of Ghana&apos;s Western Region.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3.5">
            <Button
              onClick={() => {
                setLoginStatus(null)
                setLoginOpen(true)
              }}
              className="h-12 rounded-full bg-[#f9a21a] px-8 font-[Montserrat] text-sm font-bold text-[#17243a] hover:bg-[#e58d0b]"
            >
              Log In to Portal
            </Button>
            <a
              href="#footer"
              className="inline-flex h-12 items-center justify-center rounded-full border border-white/80 bg-transparent px-8 font-[Montserrat] text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              Contact Support
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer id="footer" className="bg-[#17243a] pt-16 pb-10 text-[#94a3b8]">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="grid gap-10 border-b border-white/10 pb-10 md:grid-cols-3">
            <div>
              <h4 className="font-[Montserrat] text-base font-bold text-white">
                Bright Start Project
              </h4>
              <p className="mt-3 max-w-sm text-sm leading-relaxed">
                Transforming education in Ghana&apos;s Western Region through STEM education,
                teacher training, and infrastructure development.
              </p>
            </div>
            <div>
              <h4 className="font-[Montserrat] text-base font-bold text-white">Quick Links</h4>
              <ul className="mt-3 space-y-2 text-sm">
                <li><a href="#hero" className="hover:text-[#f9a21a]">Home</a></li>
                <li><a href="#about" className="hover:text-[#f9a21a]">About Project</a></li>
                <li><a href="#pillars" className="hover:text-[#f9a21a]">Our Three Pillars</a></li>
                <li><a href="#districts" className="hover:text-[#f9a21a]">Covered Districts</a></li>
                <li><a href="#faq" className="hover:text-[#f9a21a]">FAQs &amp; Support</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-[Montserrat] text-base font-bold text-white">Contact Us</h4>
              <ul className="mt-3 space-y-2.5 text-sm">
                <li className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[#f9a21a]" /> Sekondi-Takoradi, Ghana
                </li>
                <li>
                  <a
                    href="mailto:stcci.ghana@gmail.com"
                    className="flex items-center gap-2 hover:text-[#f9a21a]"
                  >
                    <Mail className="h-4 w-4 text-[#f9a21a]" /> stcci.ghana@gmail.com
                  </a>
                </li>
                <li>
                  <a
                    href="tel:+233244694781"
                    className="flex items-center gap-2 hover:text-[#f9a21a]"
                  >
                    <Phone className="h-4 w-4 text-[#f9a21a]" /> +233 24 469 4781
                  </a>
                </li>
              </ul>
            </div>
          </div>
          <p className="mt-7 text-center text-xs">
            &copy; 2025 Bright Start Project. All rights reserved. • Sponsored by Jubilee &amp; TEN
            Partners • Implemented by STCCI
          </p>
        </div>
      </footer>
        </>
      )}

      {/* Portal Login Dialog */}
      <Dialog open={loginOpen} onOpenChange={setLoginOpen}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle className="font-[Montserrat] text-xl font-bold text-[#17243a]">
              Bright Start LMS Portal
            </DialogTitle>
            <DialogDescription>
              Sign in with your educator, coordinator, or administrator account.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePrototypeLogin} className="mt-2 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="login-email">Email</Label>
              <Input
                id="login-email"
                type="email"
                placeholder="educator@brightstart.org"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="login-password">Password</Label>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  aria-label="Toggle password visibility"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-[#64748b] hover:text-[#17243a]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            {loginStatus && (
              <div className="rounded-lg border border-[#28458b]/20 bg-[#f1f5fb] p-3 text-xs text-[#28458b]">
                {loginStatus}
              </div>
            )}
            <Button
              type="submit"
              className="w-full rounded-full bg-[#28458b] font-[Montserrat] font-semibold text-white hover:bg-[#203a78]"
            >
              Log In
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* School Photo Dialog */}
      <Dialog open={!!selectedSchool} onOpenChange={() => setSelectedSchool(null)}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <p className="font-[Montserrat] text-xs font-bold tracking-wider text-[#e58d0b] uppercase">
              {selectedSchool?.districtName}
            </p>
            <DialogTitle className="font-[Montserrat] text-lg font-bold text-[#17243a]">
              {selectedSchool?.school.name}
            </DialogTitle>
          </DialogHeader>
          {selectedSchool && (
            <img
              src={selectedSchool.school.img}
              alt={selectedSchool.school.name}
              className="mt-2 h-72 w-full rounded-xl object-cover"
            />
          )}
        </DialogContent>
      </Dialog>

      {/* In-App Gallery Preview Dialog */}
      <Dialog open={galleryOpen} onOpenChange={setGalleryOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-[820px]">
          <DialogHeader>
            <DialogTitle className="font-[Montserrat] text-xl font-bold text-[#17243a]">
              Partner Schools Gallery
            </DialogTitle>
            <DialogDescription>
              14 partner schools across 7 coastal districts in Ghana&apos;s Western Region.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            {DISTRICTS.flatMap((d) =>
              d.schools.map((s) => (
                <div
                  key={s.name}
                  className="overflow-hidden rounded-xl border border-[#e2e8f0] bg-[#f6f8fc]"
                >
                  <img src={s.img} alt={s.name} className="h-44 w-full object-cover" loading="lazy" />
                  <div className="p-3">
                    <p className="font-[Montserrat] text-[10px] font-bold tracking-wider text-[#e58d0b] uppercase">
                      {d.short}
                    </p>
                    <p className="mt-0.5 font-[Montserrat] text-sm font-semibold text-[#17243a]">
                      {s.name}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default App
