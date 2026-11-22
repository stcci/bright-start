import { useState } from 'react'
import {
  ArrowUpRight,
  Check,
  Flame,
  GraduationCap,
  Heart,
  Home,
  MessageSquare,
  Plus,
  Smile,
  ThumbsUp,
  Trash2,
  Zap,
} from 'lucide-react'
import {
  AvatarCircle,
  AvatarStack,
  IconCircleButton,
  Pill,
  StatusBadge,
  WidgetCard,
} from './WidgetPrimitives'

export function MessageThreadCard() {
  const [reply, setReply] = useState('')
  const [sentReplies, setSentReplies] = useState<string[]>([])

  function submitReply(e: React.FormEvent) {
    e.preventDefault()
    if (!reply.trim()) return
    setSentReplies((prev) => [...prev, reply.trim()])
    setReply('')
  }

  return (
    <WidgetCard className="col-span-12 lg:col-span-7">
      <div className="mb-4 flex items-start gap-3">
        <AvatarCircle initials="SL" size="md" />
        <div className="flex-1">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="font-[Montserrat] text-sm font-bold">Samantha Lusan</span>
            <span className="text-[11px] text-[#64748b]">Yesterday, 10:12 am</span>
          </div>
          <p className="mt-0.5 text-xs text-[#64748b]">samantha@brightstart.edu.gh</p>
        </div>
        <div className="flex items-center gap-2 text-[#64748b]">
          <button type="button" aria-label="Forward" className="hover:text-[#1f2937]">
            <ArrowUpRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Delete"
            className="text-[#ef4444]/70 hover:text-[#ef4444]"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <p className="mb-5 text-sm leading-relaxed text-[#1f2937]">
        Yes, they&apos;ve introduced new APIs for smoother and more dynamic STEM reporting
        dashboards. The enhancements will make it easier to create more engaging learning
        environments across all seven districts.
      </p>

      {sentReplies.length > 0 && (
        <div className="mb-4 space-y-1.5">
          {sentReplies.map((r, i) => (
            <div
              key={i}
              className="rounded-xl bg-[#f6f8fc] px-3 py-2 text-xs text-[#1f2937]"
            >
              <span className="font-semibold text-[#28458b]">You:</span> {r}
            </div>
          ))}
        </div>
      )}

      <form
        onSubmit={submitReply}
        className="flex items-center gap-2.5 border-t border-[#e2e8f0] pt-4"
      >
        <input
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          placeholder="Type a reply…"
          className="flex-1 bg-transparent text-[13px] text-[#1f2937] placeholder:text-[#64748b] focus:outline-none"
        />
        <div className="flex items-center gap-1.5 text-[#64748b]">
          {[
            { label: 'Smile', Icon: Smile },
            { label: 'Heart', Icon: Heart },
            { label: 'Flame', Icon: Flame },
            { label: 'Zap', Icon: Zap },
            { label: 'ThumbsUp', Icon: ThumbsUp },
          ].map(({ label, Icon }) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              onClick={() => setReply((r) => `${r}${r ? ' ' : ''}[${label}]`)}
              className="rounded-full p-1 transition-colors hover:bg-[#f6f8fc] hover:text-[#28458b]"
            >
              <Icon className="h-4 w-4" />
            </button>
          ))}
          <IconCircleButton variant="dark" label="Send reply" className="ml-1 h-7 w-7" onClick={() => {}}>
            <Plus className="h-4 w-4" />
          </IconCircleButton>
        </div>
      </form>
    </WidgetCard>
  )
}

export function TodaysTodoCard() {
  const [tab, setTab] = useState<'scheduled' | 'notes'>('scheduled')
  const items =
    tab === 'scheduled'
      ? [
          { name: 'District review meeting', time: '09:00 – 09:45' },
          { name: "Martha's teacher training", time: '11:30 – 12:00' },
          { name: 'STEM lab handover', time: '14:00 – 15:30' },
        ]
      : [
          { name: 'Verify Ahanta-West lab inventory', time: 'Priority • STEM Kit' },
          { name: 'Upload Term 2 quiz scores', time: 'Due Friday' },
        ]

  return (
    <WidgetCard className="col-span-12 lg:col-span-5">
      <div className="mb-4">
        <h3 className="font-[Montserrat] text-base font-extrabold">Today&apos;s To Do</h3>
        <p className="mb-3.5 text-xs text-[#64748b]">September 12</p>
        <div className="flex gap-1.5">
          <Pill
            variant={tab === 'scheduled' ? 'primary' : 'ghost'}
            onClick={() => setTab('scheduled')}
          >
            Scheduled
          </Pill>
          <Pill
            variant={tab === 'notes' ? 'primary' : 'outline'}
            onClick={() => setTab('notes')}
          >
            Notes
          </Pill>
        </div>
      </div>

      <div className="divide-y divide-[#e2e8f0]">
        {items.map((item) => (
          <div key={item.name} className="py-2.5 first:pt-0 last:pb-0">
            <p className="font-[Montserrat] text-[13px] font-bold">{item.name}</p>
            <p className="text-[11px] text-[#64748b]">{item.time}</p>
          </div>
        ))}
      </div>
    </WidgetCard>
  )
}

export function NewMessagesCountCard() {
  return (
    <WidgetCard
      variant="primary"
      className="col-span-12 flex flex-col items-center justify-center px-5 py-7 text-center sm:col-span-6 lg:col-span-3"
    >
      <div className="mb-5 grid grid-cols-2 gap-2">
        {['SL', 'JK', 'MR', 'PO'].map((initials) => (
          <AvatarCircle key={initials} initials={initials} size="md" tone="glass" />
        ))}
      </div>
      <div className="font-[Montserrat] text-[22px] font-extrabold">27 New Messages</div>
      <div className="mt-1 text-xs text-white/65">+ 12 People</div>
    </WidgetCard>
  )
}

export function WelcomeBackCard() {
  const [read, setRead] = useState(false)
  return (
    <WidgetCard className="col-span-12 lg:col-span-5">
      <div className="mb-3 flex items-start justify-between">
        <div>
          <p className="text-[11px] text-[#64748b]">Welcome back!</p>
          <h3 className="font-[Montserrat] text-lg font-extrabold">Samantha Lusan</h3>
        </div>
        <AvatarCircle initials="SL" size="md" />
      </div>

      <div className="mb-3.5 flex items-center justify-between text-xs">
        <span className="text-[#64748b]">Yesterday, 10:12 am</span>
        <button
          type="button"
          onClick={() => setRead(true)}
          className="font-semibold text-[#28458b] hover:underline"
        >
          {read ? 'Marked as read' : 'Mark as read'}
        </button>
      </div>

      <div className="flex items-start gap-3 rounded-[14px] bg-[#f6f8fc] p-3.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#17243a] text-white">
          <MessageSquare className="h-4 w-4" />
        </div>
        <p className="text-xs leading-relaxed text-[#1f2937]">
          Catch up this week to review our progress on integrating new STEM resources into the
          Ahanta West district curriculum.
        </p>
      </div>
    </WidgetCard>
  )
}

export function CalendarDateCard() {
  return (
    <WidgetCard className="col-span-12 flex min-h-[160px] flex-col justify-between sm:col-span-6 lg:col-span-4">
      <div>
        <p className="text-xs text-[#64748b]">Wednesday</p>
        <div className="font-[Montserrat] text-5xl leading-none font-extrabold text-[#28458b]">
          Dec 14
        </div>
      </div>
      <div className="mt-5 flex items-center gap-2.5">
        <AvatarCircle initials="SL" size="sm" />
        <div>
          <p className="font-[Montserrat] text-[13px] font-bold">Happy Birthday!</p>
          <p className="text-xs text-[#64748b]">S. Lusan</p>
        </div>
      </div>
    </WidgetCard>
  )
}

export function FindFriendsCard() {
  const [added, setAdded] = useState<string[]>([])
  const members = [
    { name: 'William Moore', email: 'william@brightstart.edu.gh', initials: 'WM', tone: 'blue' as const },
    { name: 'Linda Wilson', email: 'linda92@brightstart.edu.gh', initials: 'LW', tone: 'amber' as const },
    { name: 'Patricia Davis', email: 'patriciad@brightstart.edu.gh', initials: 'PD', tone: 'blueDark' as const },
  ]

  return (
    <WidgetCard className="col-span-12 lg:col-span-5">
      <h3 className="mb-4 font-[Montserrat] text-base font-extrabold">Find friends</h3>

      <div className="mb-4 flex items-center gap-2.5">
        <AvatarStack
          items={[
            { initials: 'JK', tone: 'blue' },
            { initials: 'MR', tone: 'amber' },
          ]}
          extraCount={2}
        />
        <Pill variant="outline" className="ml-2">
          Add friends
        </Pill>
        <IconCircleButton label="Add friend">
          <Plus className="h-4 w-4" />
        </IconCircleButton>
      </div>

      <div className="my-4 h-px bg-[#e2e8f0]" />

      <div className="mb-3 flex items-center justify-between">
        <span className="font-[Montserrat] text-[13px] font-bold">Other members</span>
        <span className="text-xs text-[#64748b]">27 friends</span>
      </div>

      <div className="divide-y divide-[#e2e8f0]">
        {members.map((m) => {
          const isAdded = added.includes(m.email)
          return (
            <div key={m.email} className="flex items-center gap-2.5 py-2">
              <AvatarCircle initials={m.initials} size="sm" tone={m.tone} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-[Montserrat] text-[13px] font-bold">{m.name}</p>
                <p className="truncate text-[11px] text-[#64748b]">{m.email}</p>
              </div>
              <IconCircleButton
                label={`Add ${m.name}`}
                variant={isAdded ? 'dark' : 'outline'}
                onClick={() =>
                  setAdded((prev) =>
                    isAdded ? prev.filter((x) => x !== m.email) : [...prev, m.email]
                  )
                }
              >
                {isAdded ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-4 w-4" />}
              </IconCircleButton>
            </div>
          )
        })}
      </div>

      <div className="mt-4 border-t border-[#e2e8f0] pt-4">
        <button
          type="button"
          className="inline-flex items-center gap-2.5 rounded-full bg-[#1f2937] py-2 pr-4 pl-2 font-[Montserrat] text-[13px] font-bold text-white transition-colors hover:bg-[#17243a]"
        >
          <AvatarCircle initials="SL" size="sm" tone="muted" className="border-2 border-white" />
          Send request
        </button>
      </div>
    </WidgetCard>
  )
}

export function LocationContactCard() {
  return (
    <WidgetCard className="col-span-12 lg:col-span-7">
      <div className="mb-5 flex items-center gap-3 rounded-[14px] bg-[#f6f8fc] px-4 py-3.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#e8edf8] text-[#28458b]">
          <Home className="h-5 w-5" />
        </div>
        <div>
          <p className="font-[Montserrat] text-[13px] font-semibold">
            712812 Parison Bila Vasta, Gerachvane
          </p>
          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[#64748b]">
            <span className="h-2 w-2 rounded-full bg-[#22c55e]" />
            <span>4 Active</span>
          </div>
        </div>
      </div>

      <h4 className="mb-3 font-[Montserrat] text-sm font-extrabold">Primary Contact</h4>
      <div className="divide-y divide-[#e2e8f0]">
        <div className="flex items-center justify-between py-2.5">
          <div className="flex items-center gap-2.5">
            <AvatarCircle initials="CS" size="sm" />
            <div>
              <p className="font-[Montserrat] text-[13px] font-bold">Carol Shaw</p>
              <p className="text-[11px] text-[#64748b]">District Coordinator</p>
            </div>
          </div>
          <AvatarStack
            overlap="sm"
            items={[
              { initials: 'JK', tone: 'blue' },
              { initials: 'MR', tone: 'amber' },
            ]}
          />
        </div>
        <div className="flex items-center justify-between py-2.5">
          <div className="flex items-center gap-2.5">
            <AvatarCircle initials="KA" size="sm" tone="amber" />
            <div>
              <p className="font-[Montserrat] text-[13px] font-bold">Kwame Asante</p>
              <p className="text-[11px] text-[#64748b]">STEM Lead, Western Region</p>
            </div>
          </div>
          <StatusBadge tone="green">Active</StatusBadge>
        </div>
      </div>
    </WidgetCard>
  )
}

export function SuggestionCard() {
  const [connected, setConnected] = useState(false)
  return (
    <WidgetCard className="col-span-12 text-center sm:col-span-6 lg:col-span-4">
      <p className="mb-3.5 text-left text-[11px] text-[#64748b]">Suggested connections</p>
      <div className="mx-auto mb-3 flex h-[72px] w-[72px] items-center justify-center rounded-full bg-gradient-to-br from-[#e8edf8] to-[#fef3dc] text-[#28458b]">
        <GraduationCap className="h-8 w-8" />
      </div>
      <h4 className="font-[Montserrat] text-[15px] font-extrabold">Add Safina</h4>
      <p className="text-xs font-semibold text-[#28458b]">@saffina28</p>
      <p className="text-[11px] text-[#64748b]">on LinkedIn</p>
      <div className="mt-3">
        <Pill
          variant={connected ? 'amber' : 'primary'}
          className="w-full"
          onClick={() => setConnected((v) => !v)}
        >
          {connected ? 'Connected' : 'Connect'}
        </Pill>
      </div>
      <div className="mt-3.5 flex justify-center gap-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-[#28458b]" />
        <span className="h-1.5 w-1.5 rounded-full bg-[#e2e8f0]" />
        <span className="h-1.5 w-1.5 rounded-full bg-[#e2e8f0]" />
      </div>
    </WidgetCard>
  )
}

export function BrandTileCard() {
  return (
    <WidgetCard
      variant="primary"
      className="col-span-12 flex flex-col items-center justify-center gap-2.5 text-center sm:col-span-6 lg:col-span-3"
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white p-2 shadow-xs">
        <img src="/logo.PNG" alt="BrightStart" className="h-full w-full object-contain" />
      </div>
      <h4 className="font-[Montserrat] text-lg font-extrabold text-white">Bright Start</h4>
      <p className="text-[11px] text-white/60">TEN Project · Ghana Education</p>
    </WidgetCard>
  )
}

export function WidgetCardsShowcase() {
  return (
    <section className="min-h-screen bg-[#edeef2] py-12">
      <div className="mx-auto max-w-[1100px] px-6">
        <p className="mb-8 font-[Montserrat] text-[13px] font-bold tracking-[0.06em] text-[#64748b] uppercase">
          Bright Start / TEN Project · Reusable Widget Cards
        </p>
        <div className="grid grid-cols-12 gap-5">
          <MessageThreadCard />
          <TodaysTodoCard />
          <NewMessagesCountCard />
          <WelcomeBackCard />
          <CalendarDateCard />
          <FindFriendsCard />
          <LocationContactCard />
          <SuggestionCard />
          <BrandTileCard />
        </div>
      </div>
    </section>
  )
}
