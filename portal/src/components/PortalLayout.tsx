import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { LogOut } from 'lucide-react'
import { ConfirmationModal, NoticeCallout } from '@brightstart/ui'
import { api } from '@/api'
import { PortalSidebar, type NoticeAnchor } from '@/components/PortalSidebar'
import { PortalTopbar } from '@/components/PortalTopbar'
import { useAuth } from '@/context/useAuth'
import {
  DEFAULT_PORTAL_FILTERS,
  type PortalFilterState,
  type PortalOverviewResponse,
} from '@/types'

export interface PortalOutletContext {
  searchQuery: string
  filters: PortalFilterState
  statsOpen: boolean
  overview: PortalOverviewResponse | null
  overviewLoading: boolean
  overviewError: string
}

interface ComingSoonNoticeState {
  id: number
  label: string
  anchor: NoticeAnchor | null
}

function buildPreviewOverview(
  user: NonNullable<ReturnType<typeof useAuth>['user']>,
): PortalOverviewResponse {
  const isRegion = user.role === 'regional_director'
  const isDistrict =
    user.role === 'district_director' ||
    user.role === 'siso' ||
    user.role === 'stem_coordinator'
  const isTeacher = user.role === 'teacher'

  return {
    scopeKind: isRegion ? 'region' : isDistrict ? 'district' : 'school',
    regionName: 'Western Region',
    assignedDistrict: user.districtName
      ? {
          id: user.districtId ?? 'preview-district',
          name: user.districtName,
          shortName: user.districtShortName ?? 'STMA',
          accentColor: '#28458b',
        }
      : null,
    assignedSchool: user.schoolName
      ? {
          id: user.schoolId ?? 'preview-school',
          name: user.schoolName,
          community: user.schoolCommunity ?? 'Essaman',
          coverImageUrl: '/images/schools/stjohn.jpg',
        }
      : null,
    stats: {
      districtsCount: isRegion ? 7 : 1,
      schoolsCount: isRegion ? 14 : isDistrict ? 2 : 1,
      educatorsCount: isTeacher ? null : isRegion ? 42 : isDistrict ? 8 : 4,
      activeEducatorsCount: isTeacher ? null : isRegion ? 39 : isDistrict ? 8 : 4,
      loginsLast30Days: isTeacher ? 3 : isRegion ? 64 : isDistrict ? 16 : 7,
    },
    roleBreakdown: isTeacher
      ? null
      : {
          regional_director: isRegion ? 1 : 0,
          district_director: isRegion ? 7 : isDistrict ? 1 : 0,
          siso: isRegion ? 7 : isDistrict ? 1 : 0,
          stem_coordinator: isRegion ? 7 : isDistrict ? 1 : 0,
          headteacher: isRegion ? 14 : isDistrict ? 2 : 1,
          teacher: isRegion ? 28 : isDistrict ? 4 : 3,
        },
    districts: [
      {
        id: 'preview-stma',
        slug: 'stma',
        name: user.districtName ?? 'Sekondi-Takoradi Metropolitan Assembly',
        shortName: user.districtShortName ?? 'STMA',
        accentColor: '#28458b',
        logoUrl: null,
        schoolCount: 2,
        educatorCount: isTeacher ? null : 6,
      },
    ],
    schools: [
      {
        id: 'preview-stjohn',
        districtId: 'preview-stma',
        districtShortName: user.districtShortName ?? 'STMA',
        districtAccentColor: '#28458b',
        name: user.schoolName ?? 'St. John The Baptist Catholic Primary (Essaman)',
        community: user.schoolCommunity ?? 'Essaman',
        coverImageUrl: '/images/schools/stjohn.jpg',
        educatorCount: isTeacher ? null : 4,
      },
    ],
    recentLogins: [
      {
        id: 'preview-login-1',
        userId: user.id,
        userName: user.name,
        role: user.role,
        districtShortName: user.districtShortName,
        loggedInAt: new Date().toISOString(),
      },
    ],
  }
}

export function PortalLayout() {
  const { user, isPreviewMode, logout, switchPreviewRole } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileExpanded, setMobileExpanded] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [filters, setFilters] = useState<PortalFilterState>(DEFAULT_PORTAL_FILTERS)
  const [statsOpen, setStatsOpen] = useState(true)
  const [comingSoonNotice, setComingSoonNotice] = useState<ComingSoonNoticeState | null>(null)
  const noticeRef = useRef<HTMLDivElement>(null)
  const [signOutModalOpen, setSignOutModalOpen] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)

  const {
    data: overviewData,
    isLoading: overviewLoading,
    error: overviewQueryError,
  } = useQuery<PortalOverviewResponse>({
    queryKey: ['portal', 'overview', user?.id, user?.role],
    queryFn: () => api.getOverview(),
    enabled: Boolean(user && !isPreviewMode),
    staleTime: 2 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
  })

  const overview =
    isPreviewMode && user ? buildPreviewOverview(user) : (overviewData ?? null)

  const overviewError =
    overviewQueryError instanceof Error ? overviewQueryError.message : ''

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'BS'

  useEffect(() => {
    if (!comingSoonNotice) return

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setComingSoonNotice(null)
    }
    const onPointerDown = (e: MouseEvent) => {
      if (noticeRef.current && !noticeRef.current.contains(e.target as Node)) {
        setComingSoonNotice(null)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onPointerDown)

    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onPointerDown)
      document.body.style.overflow = prevOverflow
    }
  }, [comingSoonNotice])

  async function handleConfirmSignOut() {
    setIsSigningOut(true)
    try {
      await logout()
      setSignOutModalOpen(false)
      navigate('/login', { replace: true })
    } finally {
      setIsSigningOut(false)
    }
  }

  if (!user) return null

  const publicSiteUrl = import.meta.env.VITE_PUBLIC_SITE_URL || 'http://localhost:5174'
  const isProfileRoute = location.pathname.startsWith('/profile')
  const isDirectoryRoute = location.pathname.startsWith('/directory')
  const hideSearchTopbar = isProfileRoute

  const scopePillLabel =
    user.schoolName ?? user.districtShortName ?? user.districtName ?? 'Western Region'

  const searchPlaceholder = isDirectoryRoute
    ? 'Search educators, schools, or communities...'
    : 'Search schools, districts, or recent activity...'

  const anchoredTop =
    comingSoonNotice?.anchor && typeof window !== 'undefined'
      ? Math.max(76, Math.min(comingSoonNotice.anchor.top - 52, window.innerHeight - 156))
      : undefined

  return (
    <div className="flex min-h-dvh bg-white text-[#17243a]">
      <PortalSidebar
        role={user.role}
        collapsed={sidebarCollapsed}
        mobileExpanded={mobileExpanded}
        publicSiteUrl={publicSiteUrl}
        onToggleCollapse={() => {
          setComingSoonNotice(null)
          setSidebarCollapsed((prev) => !prev)
        }}
        onOpenMobileExpanded={() => {
          setComingSoonNotice(null)
          setMobileExpanded(true)
        }}
        onCloseMobileExpanded={() => setMobileExpanded(false)}
        onSelectComingSoon={(label, anchor) =>
          setComingSoonNotice({ id: Date.now(), label, anchor })
        }
        onSignOut={() => setSignOutModalOpen(true)}
      />

      <div className="flex min-w-0 flex-1 flex-col bg-white">
        {!hideSearchTopbar && (
          <PortalTopbar
            placeholder={searchPlaceholder}
            searchQuery={searchQuery}
            filters={filters}
            showFilterControl={isDirectoryRoute}
            userInitials={initials}
            userAvatarUrl={user.avatarUrl ?? null}
            userLabel={user.email || user.name}
            userRole={user.role}
            scopePillLabel={scopePillLabel}
            isPreviewMode={isPreviewMode}
            statsOpen={statsOpen}
            onToggleStats={() => setStatsOpen((prev) => !prev)}
            onSearchChange={setSearchQuery}
            onApplyFilters={setFilters}
            onQuickPatchFilters={setFilters}
            onResetAllFilters={() => setFilters(DEFAULT_PORTAL_FILTERS)}
            onSwitchPreviewRole={switchPreviewRole}
          />
        )}

        <main
          className={
            isProfileRoute
              ? 'mx-auto w-full max-w-[1160px] flex-1 px-4 pt-6 pb-12 sm:px-6 lg:px-9'
              : 'mx-auto w-full max-w-[1440px] flex-1 px-3 pt-3 pb-10 sm:px-6 lg:px-9'
          }
        >
          <Outlet
            context={
              {
                searchQuery,
                filters,
                statsOpen,
                overview,
                overviewLoading,
                overviewError,
              } satisfies PortalOutletContext
            }
          />
        </main>
      </div>

      {comingSoonNotice && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setComingSoonNotice(null)}
            className="bs-overlay-enter fixed inset-0 z-[45] bg-[#0b1220]/30 backdrop-blur-[1.5px]"
          />

          <div
            ref={noticeRef}
            style={
              comingSoonNotice.anchor && anchoredTop !== undefined
                ? {
                    top: `${anchoredTop}px`,
                    left: `${comingSoonNotice.anchor.left}px`,
                    maxWidth: `min(340px, calc(100vw - ${comingSoonNotice.anchor.left + 16}px))`,
                  }
                : undefined
            }
            className={
              comingSoonNotice.anchor
                ? 'fixed z-50 w-full'
                : 'fixed inset-x-4 top-20 z-50 mx-auto max-w-[360px]'
            }
          >
            <NoticeCallout
              key={comingSoonNotice.id}
              title={`${comingSoonNotice.label} — Coming Soon`}
              arrowPosition={comingSoonNotice.anchor ? 'left-center' : 'none'}
              tone="blue"
              onDismiss={() => setComingSoonNotice(null)}
            >
              The <strong>{comingSoonNotice.label}</strong> module is the next LMS phase for your
              role. Use Dashboard, Educators &amp; Schools, and Account while we build out the
              curriculum and evidence tables.
            </NoticeCallout>
          </div>
        </>
      )}

      <ConfirmationModal
        open={signOutModalOpen}
        variant="danger"
        icon={LogOut}
        title="Sign out?"
        description="You'll be returned to the portal sign-in screen."
        confirmLabel={isSigningOut ? 'Signing out…' : 'Sign out'}
        cancelLabel="Cancel"
        isConfirming={isSigningOut}
        onConfirm={handleConfirmSignOut}
        onClose={() => setSignOutModalOpen(false)}
      />
    </div>
  )
}
