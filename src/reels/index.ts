import type { ComponentType } from 'react'
import type { SupportId } from '../content'
import ErpReel from './ErpReel'
import FreshstoreReel from './FreshstoreReel'
import NsiReel from './NsiReel'
import TaskReel from './TaskReel'

/** Illustrations for the projects whose real screens cannot be shown. */
export const REELS: Record<SupportId, ComponentType<{ playing: boolean }>> = {
  erp: ErpReel,
  task: TaskReel,
  freshstore: FreshstoreReel,
  nsi: NsiReel,
}
