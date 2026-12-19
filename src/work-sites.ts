import type { Point } from './state'
import {restJobIcon} from './rest-prep'
import { shopArt } from './shop-art'

export type WorkSite = {
  id: string
  jobId: 'train' | 'boat' | 'balloon' | 'windmill'
  point: Point
  name: string
  icon: string
  label: string
}

// Placed in genuine open scenic spots on the 1000x610 hand-drawn map so they
// stay clear of all 19 buildings, signs and activity badges.
export const WORK_SITES: readonly WorkSite[] = [
  { id: 'train', jobId: 'train', point: [275, 42], name: '北草地小火车站', icon: '🚂', label: '休息打工：小火车送包裹' },
  { id: 'boat', jobId: 'boat', point: [36, 404], name: '小河帆船渡口', icon: '⛵', label: '休息打工：小帆船河边送信' },
  { id: 'balloon', jobId: 'balloon', point: [586, 224], name: '月牙池热气球坪', icon: '🎈', label: '休息打工：热气球看云朵' },
  { id: 'windmill', jobId: 'windmill', point: [272, 566], name: '阳光风车草坪', icon: '🌾', label: '休息打工：风车草坪晒果干' },
]

export function workSiteArt() {
  return '<div id="work-sites" class="work-sites" aria-label="休息打工驿站">' + WORK_SITES.map(site =>
    '<button type="button" class="work-site" data-work="' + site.id + '" data-guide="restJob-' + site.jobId + '" aria-label="' + site.label + '" title="' + site.label + '">' +
      '<i class="work-site-leaf" aria-hidden="true">'+shopArt('leaf')+'</i>' +
      '<span class="work-site-picture" aria-hidden="true"><img src="'+restJobIcon(site.jobId)+'" alt=""></span>' +
      '<i class="work-site-coin" aria-hidden="true">'+shopArt('coin')+'</i>' +
    '</button>'
  ).join('') + '</div>'
}
