/**
 * Fixed vocabularies used by the site's filters and the admin's pickers.
 * Kept separate from content.json so the admin can import them without
 * pulling the content module into its own bundle.
 */
import type { CoverStyle, Discipline, SocialId, TechGroup } from './types'

export const DISCIPLINES: { id: Discipline | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'development', label: 'Development' },
  { id: 'design', label: 'Design' },
  { id: 'creative-technology', label: 'Creative Technology' },
  { id: 'experiments', label: 'Experiments' },
]

export const TECH_FILTERS: { id: TechGroup | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'react', label: 'React' },
  { id: 'python', label: 'Python' },
  { id: 'typescript', label: 'TypeScript' },
  { id: 'framer', label: 'Framer' },
  { id: 'figma', label: 'Figma' },
  { id: 'supabase', label: 'Supabase' },
  { id: 'other', label: 'Other' },
]

export const COVER_STYLES: { id: CoverStyle; label: string }[] = [
  { id: 'civic', label: 'Civic — map grid' },
  { id: 'signal', label: 'Signal — risk waves' },
  { id: 'bistro', label: 'Bistro — warm rings' },
  { id: 'gallery', label: 'Gallery — frames' },
]

export const SOCIAL_PLATFORMS: { id: SocialId; label: string }[] = [
  { id: 'github', label: 'GitHub' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'behance', label: 'Behance' },
  { id: 'dribbble', label: 'Dribbble' },
  { id: 'x', label: 'X' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'website', label: 'Website' },
]
