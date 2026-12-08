import { type FormEvent } from 'react'
import { Loader2, MapPin, Pencil, Trash2, Users } from 'lucide-react'
import {
  ConfirmationModal,
  SelectDropdown,
  ShimmerImage,
  type SelectOption,
} from '@brightstart/ui'
import type { LinkedCategoryItem } from '@/modules/gallery/galleryCategoriesData'
import { DirectoryImageField, DirectoryModal } from '@/modules/directory/DirectoryModal'
import type { DirectorySchool } from '@/modules/directory/directoryTypes'

interface SchoolCardProps {
  school: DirectorySchool
  onEdit: (school: DirectorySchool) => void
  onDelete: (school: DirectorySchool) => void
}

export function SchoolCard({ school, onEdit, onDelete }: SchoolCardProps) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-[22px] border border-[#e6eaf0] bg-white transition-[border-color,box-shadow] duration-[var(--bs-duration-base)] ease-[var(--bs-ease-standard)] hover:border-[#cfd8e6] hover:shadow-[0_14px_34px_-16px_rgba(23,36,58,0.16)]">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#f1f5f9]">
        <ShimmerImage
          src={school.coverImageUrl ?? ''}
          alt={school.name}
          fallbackVariant="cover"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
        <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11.5px] font-bold text-[#17243a] shadow-xs backdrop-blur-xs">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: school.districtAccentColor }}
          />
          <span>{school.districtShortName}</span>
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-heading text-[15.5px] leading-snug font-bold text-[#17243a]">
          {school.name}
        </h3>

        <div className="mt-1.5 flex items-center gap-1.5 text-[13px] font-medium text-[#64748b]">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#94a3b8]" />
          <span className="truncate">{school.community}</span>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[#f1f3f6] pt-3">
          <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#64748b]">
            <Users className="h-3.5 w-3.5 text-[#94a3b8]" />
            <span>
              {school.userCount} {school.userCount === 1 ? 'educator' : 'educators'}
            </span>
          </span>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onEdit(school)}
              aria-label={`Edit ${school.name}`}
              className="bs-tactile inline-flex h-8 w-8 items-center justify-center rounded-full text-[#475569] hover:bg-[#eff4fb] hover:text-[#28458b]"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(school)}
              aria-label={`Delete ${school.name}`}
              className="bs-tactile inline-flex h-8 w-8 items-center justify-center rounded-full text-[#64748b] hover:bg-[#fef2f2] hover:text-[#cc2222]"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}

interface SchoolModalsProps {
  modalOpen: boolean
  editingSchool: DirectorySchool | null
  name: string
  community: string
  districtId: string
  districtOptions: SelectOption[]
  lockDistrict?: boolean
  coverImageUrl: string | null
  mediaLibrary: LinkedCategoryItem[]
  submitting: boolean
  formError: string
  onNameChange: (value: string) => void
  onCommunityChange: (value: string) => void
  onDistrictChange: (value: string) => void
  onCoverSelected: (key: string, url: string) => void
  onCoverCleared: () => void
  onSubmit: (e: FormEvent) => void
  onCloseModal: () => void
  deleteTarget: DirectorySchool | null
  deleting: boolean
  deleteError: string
  onConfirmDelete: () => void
  onCloseDelete: () => void
}

export function SchoolModals({
  modalOpen,
  editingSchool,
  name,
  community,
  districtId,
  districtOptions,
  lockDistrict = false,
  coverImageUrl,
  mediaLibrary,
  submitting,
  formError,
  onNameChange,
  onCommunityChange,
  onDistrictChange,
  onCoverSelected,
  onCoverCleared,
  onSubmit,
  onCloseModal,
  deleteTarget,
  deleting,
  deleteError,
  onConfirmDelete,
  onCloseDelete,
}: SchoolModalsProps) {
  return (
    <>
      <DirectoryModal
        open={modalOpen}
        kicker="Directory · Schools"
        title={editingSchool ? 'Edit Partner School' : 'Add Partner School'}
        subtitle="Changes sync directly to the public website school map and gallery selectors."
        busy={submitting}
        onClose={onCloseModal}
      >
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[13.5px] font-medium text-[#b91c1c]"
            >
              {formError}
            </div>
          )}

          <div>
            <label
              htmlFor="school-name"
              className="mb-1.5 block text-[13.5px] font-semibold text-[#17243a]"
            >
              School name
            </label>
            <input
              id="school-name"
              type="text"
              required
              disabled={submitting}
              value={name}
              onChange={(e) => onNameChange(e.target.value)}
              placeholder="e.g. Axim Methodist Basic School"
              className="h-11 w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] px-3.5 text-[14px] text-[#17243a] outline-none transition-colors placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="school-community"
                className="mb-1.5 block text-[13.5px] font-semibold text-[#17243a]"
              >
                Community / town
              </label>
              <input
                id="school-community"
                type="text"
                required
                disabled={submitting}
                value={community}
                onChange={(e) => onCommunityChange(e.target.value)}
                placeholder="e.g. Axim"
                className="h-11 w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] px-3.5 text-[14px] text-[#17243a] outline-none transition-colors placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
              />
            </div>

            <div>
              <label
                htmlFor="school-district"
                className="mb-1.5 block text-[13.5px] font-semibold text-[#17243a]"
              >
                District
              </label>
              <SelectDropdown
                id="school-district"
                ariaLabel="Select district"
                value={districtId}
                onChange={onDistrictChange}
                options={districtOptions}
                placeholder="Select district"
                disabled={submitting || lockDistrict}
                size="lg"
              />
            </div>
          </div>

          <DirectoryImageField
            label="School cover photo"
            hint="Picked from Media Library"
            mediaLibrary={mediaLibrary}
            imageUrl={coverImageUrl}
            variant="cover"
            disabled={submitting}
            onSelected={onCoverSelected}
            onCleared={onCoverCleared}
          />

          <div className="flex items-center justify-end gap-2.5 border-t border-[#f1f3f6] pt-4">
            <button
              type="button"
              disabled={submitting}
              onClick={onCloseModal}
              className="bs-tactile rounded-full px-4 py-2.5 text-[14px] font-semibold text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#17243a]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              aria-busy={submitting}
              className="bs-tactile inline-flex min-w-[132px] items-center justify-center gap-2 rounded-full bg-[#28458b] px-5 py-2.5 font-heading text-[14px] font-bold text-white shadow-[0_10px_22px_-8px_rgba(40,69,139,0.5)] hover:bg-[#17243a] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Saving…</span>
                </>
              ) : (
                <span>{editingSchool ? 'Save changes' : 'Add school'}</span>
              )}
            </button>
          </div>
        </form>
      </DirectoryModal>

      <ConfirmationModal
        open={Boolean(deleteTarget)}
        variant="danger"
        icon={Trash2}
        title="Remove partner school?"
        description={
          deleteTarget
            ? `This removes ${deleteTarget.name} (${deleteTarget.districtShortName}) from the directory.`
            : undefined
        }
        confirmLabel={deleting ? 'Removing…' : 'Remove school'}
        cancelLabel="Cancel"
        isConfirming={deleting}
        onConfirm={onConfirmDelete}
        onClose={onCloseDelete}
      >
        {deleteError && (
          <div
            role="alert"
            className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[13.5px] font-medium text-[#b91c1c]"
          >
            {deleteError}
          </div>
        )}
      </ConfirmationModal>
    </>
  )
}
