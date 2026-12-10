import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@/context/AuthContext'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { AdminLayout } from '@/components/AdminLayout'
import { LoginPage } from '@/pages/LoginPage'
import { AcceptInvitePage } from '@/pages/AcceptInvitePage'
import { ResetPasswordPage } from '@/pages/ResetPasswordPage'
import { GalleryMediaPage } from '@/modules/gallery/GalleryMediaPage'
import { GalleryMediaUploadPage } from '@/modules/gallery/GalleryMediaUploadPage'
import { GalleryStoriesPage } from '@/modules/gallery/GalleryStoriesPage'
import { GalleryStoryDetailPage } from '@/modules/gallery/GalleryStoryDetailPage'
import { GalleryStoryEditorPage } from '@/modules/gallery/GalleryStoryEditorPage'
import { GalleryCategoriesPage } from '@/modules/gallery/GalleryCategoriesPage'
import { DirectorySchoolsPage } from '@/modules/directory/DirectorySchoolsPage'
import { DirectoryDistrictDetailPage } from '@/modules/directory/DirectoryDistrictDetailPage'
import { DirectoryDistrictsPage } from '@/modules/directory/DirectoryDistrictsPage'
import { DirectoryPartnersPage } from '@/modules/directory/DirectoryPartnersPage'
import { DirectoryUsersPage } from '@/modules/directory/DirectoryUsersPage'
import { AuditLogsPage } from '@/modules/audit/AuditLogsPage'
import { AccountPage } from '@/modules/profile/AccountPage'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/invite/:token" element={<AcceptInvitePage />} />
          <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<AdminLayout />}>
              {/* Active Focus Module: Gallery (all Soon modules trigger NoticeCallout without routing) */}
              <Route path="/" element={<Navigate to="/gallery" replace />} />
              <Route path="/gallery" element={<GalleryMediaPage />} />
              <Route path="/gallery/upload" element={<GalleryMediaUploadPage />} />
              <Route path="/gallery/stories" element={<GalleryStoriesPage />} />
              <Route path="/gallery/stories/new" element={<GalleryStoryEditorPage />} />
              <Route path="/gallery/stories/:storyId" element={<GalleryStoryDetailPage />} />
              <Route path="/gallery/stories/:storyId/edit" element={<GalleryStoryEditorPage />} />
              <Route path="/gallery/categories" element={<GalleryCategoriesPage />} />

              {/* Active Module: Directory (Schools, Districts, Partners, Users & Roles) */}
              <Route path="/directory" element={<Navigate to="/directory/schools" replace />} />
              <Route path="/directory/schools" element={<DirectorySchoolsPage />} />
              <Route path="/directory/districts" element={<DirectoryDistrictsPage />} />
              <Route path="/directory/districts/:districtId" element={<DirectoryDistrictDetailPage />} />
              <Route path="/directory/partners" element={<DirectoryPartnersPage />} />
              <Route path="/directory/users" element={<DirectoryUsersPage />} />

              {/* Active Module: Audit Logs & Login Telemetry */}
              <Route path="/audit" element={<AuditLogsPage />} />

              {/* Active Utility Page: Account & Profile */}
              <Route path="/profile" element={<AccountPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/gallery" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
