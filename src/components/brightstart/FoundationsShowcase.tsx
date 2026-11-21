import {
  PRIMITIVE_COLORS,
  RADIUS_SCALE,
  SEMANTIC_TOKENS,
  SPACING_SCALE,
  TYPOGRAPHY_STYLES,
} from '@/styles/tokens'
import { WidgetCard } from './WidgetPrimitives'

export function FoundationsShowcase() {
  return (
    <section className="min-h-screen bg-[#f6f8fc] py-12">
      <div className="mx-auto max-w-[1200px] space-y-10 px-6">
        <div>
          <p className="font-[Montserrat] text-xs font-bold tracking-[0.12em] text-[#e58d0b] uppercase">
            Design System Foundations
          </p>
          <h1 className="mt-1 font-[Montserrat] text-3xl font-extrabold text-[#17243a]">
            Bright Start _ TEN Project — Tokens &amp; Type Scale
          </h1>
          <p className="mt-2 text-sm text-[#475569]">
            Synced directly from the Figma variables and text styles (Primitives, Semantic Colors,
            Spacing, Radius, and Typography).
          </p>
        </div>

        {/* Color Palettes */}
        <WidgetCard>
          <h2 className="mb-5 font-[Montserrat] text-lg font-bold text-[#17243a]">
            Color Primitives
          </h2>
          <div className="space-y-6">
            {(
              [
                ['Brand Blue', PRIMITIVE_COLORS.blue],
                ['Accent Amber', PRIMITIVE_COLORS.amber],
                ['Neutrals', PRIMITIVE_COLORS.gray],
                ['TEN & Status', { ...PRIMITIVE_COLORS.ten, ...PRIMITIVE_COLORS.status }],
              ] as const
            ).map(([group, swatches]) => (
              <div key={group}>
                <p className="mb-2.5 font-[Montserrat] text-xs font-bold tracking-wider text-[#64748b] uppercase">
                  {group}
                </p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-7">
                  {Object.entries(swatches).map(([shade, hex]) => (
                    <div
                      key={shade}
                      className="overflow-hidden rounded-xl border border-[#e2e8f0] bg-white"
                    >
                      <div className="h-14 w-full" style={{ backgroundColor: hex }} />
                      <div className="p-2">
                        <p className="font-[Montserrat] text-xs font-bold text-[#17243a]">
                          {shade}
                        </p>
                        <p className="font-mono text-[11px] text-[#64748b]">{hex}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </WidgetCard>

        {/* Semantic Tokens */}
        <WidgetCard>
          <h2 className="mb-5 font-[Montserrat] text-lg font-bold text-[#17243a]">
            Semantic Tokens
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {SEMANTIC_TOKENS.map((item) => (
              <div
                key={item.token}
                className="flex items-center gap-3 rounded-xl border border-[#e2e8f0] bg-[#f6f8fc] p-3"
              >
                <div
                  className="h-9 w-9 shrink-0 rounded-lg border border-[#cbd5e1]"
                  style={{ backgroundColor: item.value }}
                />
                <div className="min-w-0">
                  <p className="truncate font-mono text-xs font-semibold text-[#17243a]">
                    {item.token}
                  </p>
                  <p className="text-[11px] text-[#64748b]">
                    {item.ref} · {item.value}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </WidgetCard>

        {/* Typography */}
        <WidgetCard>
          <h2 className="mb-5 font-[Montserrat] text-lg font-bold text-[#17243a]">
            Typography Scale (Montserrat &amp; Open Sans)
          </h2>
          <div className="divide-y divide-[#e2e8f0]">
            {TYPOGRAPHY_STYLES.map((t) => (
              <div
                key={t.name}
                className="flex flex-col justify-between gap-2 py-3.5 md:flex-row md:items-center"
              >
                <div className="md:w-64">
                  <p className="font-[Montserrat] text-xs font-bold text-[#28458b]">{t.name}</p>
                  <p className="text-[11px] text-[#64748b]">
                    {t.font} · {t.size}/{t.lineHeight}px
                  </p>
                </div>
                <p
                  className="flex-1 truncate text-[#17243a]"
                  style={{
                    fontFamily: t.font.startsWith('Montserrat') ? 'Montserrat' : 'Open Sans',
                    fontSize: `${Math.min(t.size, 36)}px`,
                    fontWeight: t.font.includes('ExtraBold')
                      ? 800
                      : t.font.includes('Bold')
                        ? 700
                        : t.font.includes('SemiBold')
                          ? 600
                          : 400,
                    lineHeight: 1.2,
                  }}
                >
                  Inspiring Excellence Through STEM
                </p>
              </div>
            ))}
          </div>
        </WidgetCard>

        {/* Spacing & Radius */}
        <div className="grid gap-6 md:grid-cols-2">
          <WidgetCard>
            <h2 className="mb-4 font-[Montserrat] text-lg font-bold text-[#17243a]">
              Spacing Scale
            </h2>
            <div className="space-y-2.5">
              {SPACING_SCALE.map((s) => (
                <div key={s.name} className="flex items-center gap-3">
                  <span className="w-24 font-mono text-xs text-[#64748b]">{s.name}</span>
                  <div
                    className="h-3 rounded bg-[#28458b]"
                    style={{ width: `${Math.min(s.px * 2.2, 220)}px` }}
                  />
                  <span className="text-xs font-semibold text-[#17243a]">{s.px}px</span>
                </div>
              ))}
            </div>
          </WidgetCard>

          <WidgetCard>
            <h2 className="mb-4 font-[Montserrat] text-lg font-bold text-[#17243a]">
              Corner Radius Scale
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {RADIUS_SCALE.map((r) => (
                <div
                  key={r.name}
                  className="flex flex-col items-center rounded-xl border border-[#e2e8f0] bg-[#f6f8fc] p-3"
                >
                  <div
                    className="mb-2 h-12 w-12 border-2 border-[#28458b] bg-[#e8edf8]"
                    style={{ borderRadius: r.px }}
                  />
                  <p className="font-mono text-[11px] font-semibold text-[#17243a]">{r.name}</p>
                  <p className="text-[11px] text-[#64748b]">{r.px}</p>
                </div>
              ))}
            </div>
          </WidgetCard>
        </div>
      </div>
    </section>
  )
}
