export interface AdminUser {
  id: string
  name: string
  email: string
  role: 'super_admin' | 'content_admin' | 'program_admin'
}

export interface AdminStorySummary {
  id: string
  title: string
  storyCategory: string
  schoolName: string
  districtShort: string
  beforeCount: number
  afterCount: number
  visibility: 'public' | 'private'
  updatedAt: string
}

export interface AdminGallerySummary {
  id: string
  title: string
  districtShort: string
  category: 'schools' | 'workshop'
  mediaType: 'image' | 'video'
  uploadedAt: string
  visibility: 'public' | 'private'
}

export interface AdminDistrictSummary {
  key: string
  short: string
  name: string
  schoolsCount: number
  storiesCount: number
  mediaCount: number
}

export type AdminDateMode = 'before' | 'on' | 'after'
export type AdminSortBy = 'newest' | 'oldest' | 'title'
export type AdminStatusFilter = 'all' | 'public' | 'private'

export interface AdminFilterState {
  status: AdminStatusFilter
  year: string
  date: string
  dateMode: AdminDateMode
  sortBy: AdminSortBy
}

export const DEFAULT_ADMIN_FILTERS: AdminFilterState = {
  status: 'all',
  year: 'all',
  date: '',
  dateMode: 'after',
  sortBy: 'newest',
}
