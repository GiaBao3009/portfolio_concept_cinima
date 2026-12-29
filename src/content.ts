/**
 * Facts that do not change with the language: ids, files, tools, links, timings.
 * All wording lives in src/i18n/en.ts and src/i18n/vi.ts.
 */

/** Entries with a null href are left off the site. */
export const contacts: { label: string; value: string; href: string | null }[] = [
  { label: 'Email', value: 'nguyenducgiabao3009@gmail.com', href: 'mailto:nguyenducgiabao3009@gmail.com' },
  { label: 'GitHub', value: 'GiaBao3009', href: 'https://github.com/GiaBao3009' },
  { label: 'LinkedIn', value: '', href: null },
]

export const scenes = [
  { id: 'intro', no: '01', land: 0.62 },
  { id: 'story', no: '02', land: 0 },
  { id: 'works', no: '03', land: 0 },
  { id: 'contact', no: '04', land: 0 },
] as const

/** Pictures for the three milestones, in order. */
export const milestoneImages = ['life-town', 'desk', 'city']

/**
 * Bao's own photographs, in the order they run along the film strips.
 * On the strip they are black and white; under the loupe they are in colour.
 */
export const rolls = {
  main: ['calico', 'coffee', 'wires', 'lamp', 'sea', 'pot', 'grey', 'dusk', 'desk', 'roofs', 'me', 'town'],
  loose: ['sea', 'grey', 'lamp', 'roofs', 'coffee', 'dusk', 'calico', 'pot', 'wires', 'town'],
}

/** Main features: real recordings. `cues` are the seconds at which each caption starts. */
export const features = [
  { id: 'workflow-platform', stack: ['React Flow', 'React', 'TypeScript', 'Zustand', 'Tailwind CSS', 'Temporal', 'Gemini AI'], length: 36.8, cues: [0, 12.7, 21.3, 28.5] },
  { id: 'chips-bill', stack: ['React', 'TypeScript', 'Tailwind CSS', 'Web Serial API'], length: 20.5, cues: [0, 4.6, 8.8, 16.6] },
  { id: 'chips-voting', stack: ['React', 'TypeScript', 'Tailwind CSS'], length: 27.7, cues: [0, 9.6, 18.4, 24] },
] as const

/** Second bill: company work, shown as illustrations. */
export const supporting = [
  { id: 'erp', stack: ['Angular', 'TypeScript', 'SCSS'] },
  { id: 'task', stack: ['React', 'TypeScript'] },
  { id: 'freshstore', stack: ['React', 'JavaScript', 'CSS'] },
  { id: 'nsi', stack: ['React', 'TypeScript', 'Tailwind CSS'] },
] as const

export type FeatureId = (typeof features)[number]['id']
export type SupportId = (typeof supporting)[number]['id']
export type ProjectId = FeatureId | SupportId
export const allProjects = [...features, ...supporting]
export const isFeature = (id: ProjectId): id is FeatureId => features.some((f) => f.id === id)
