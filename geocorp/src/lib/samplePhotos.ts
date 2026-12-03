/**
 * Sample photo library.
 *
 * The images are imported through Vite so they are bundled with the app and get
 * a hashed URL at build time. That means the galleries work from any location —
 * the preview host, a static export, or the Tauri bundle — with no dependency on
 * an absolute `/photos/...` path being served.
 */
import cityAerial from '../assets/photos/city-aerial.jpg'
import energyPlant from '../assets/photos/energy-plant.jpg'
import energy from '../assets/photos/energy.jpg'
import healthcareLab from '../assets/photos/healthcare-lab.jpg'
import healthcare from '../assets/photos/healthcare.jpg'
import hq from '../assets/photos/hq.jpg'
import logisticsWarehouse from '../assets/photos/logistics-warehouse.jpg'
import logistics from '../assets/photos/logistics.jpg'
import manufacturingFloor from '../assets/photos/manufacturing-floor.jpg'
import manufacturing from '../assets/photos/manufacturing.jpg'
import retailStore from '../assets/photos/retail-store.jpg'
import retail from '../assets/photos/retail.jpg'
import site from '../assets/photos/site.jpg'
import teamMeeting from '../assets/photos/team-meeting.jpg'
import technologyOffice from '../assets/photos/technology-office.jpg'
import technology from '../assets/photos/technology.jpg'

export interface SamplePhoto {
  src: string
  name: string
  caption: string
  takenAt: string
}

/** One exterior and one interior shot per category, plus four shared shots. */
export const CATEGORY_PHOTOS: Record<string, SamplePhoto[]> = {
  manufacturing: [
    { src: manufacturing, name: 'plant-exterior.jpg', caption: 'Plant exterior', takenAt: '2026-09-14T09:12:00Z' },
    { src: manufacturingFloor, name: 'production-line.jpg', caption: 'Production line', takenAt: '2026-08-22T10:35:00Z' },
  ],
  logistics: [
    { src: logistics, name: 'distribution-hub.jpg', caption: 'Distribution hub', takenAt: '2026-09-02T14:20:00Z' },
    { src: logisticsWarehouse, name: 'warehouse-floor.jpg', caption: 'Warehouse floor', takenAt: '2026-07-30T08:05:00Z' },
  ],
  retail: [
    { src: retail, name: 'storefront.jpg', caption: 'Storefront', takenAt: '2026-10-01T16:45:00Z' },
    { src: retailStore, name: 'store-interior.jpg', caption: 'Store interior', takenAt: '2026-09-19T11:10:00Z' },
  ],
  technology: [
    { src: technology, name: 'campus.jpg', caption: 'Campus', takenAt: '2026-08-11T13:00:00Z' },
    { src: technologyOffice, name: 'development-floor.jpg', caption: 'Development floor', takenAt: '2026-06-28T09:40:00Z' },
  ],
  energy: [
    { src: energy, name: 'substation.jpg', caption: 'Substation', takenAt: '2026-09-25T15:30:00Z' },
    { src: energyPlant, name: 'generation-site.jpg', caption: 'Generation site', takenAt: '2026-05-16T07:55:00Z' },
  ],
  healthcare: [
    { src: healthcare, name: 'clinic-exterior.jpg', caption: 'Clinic exterior', takenAt: '2026-07-08T12:15:00Z' },
    { src: healthcareLab, name: 'laboratory.jpg', caption: 'Laboratory', takenAt: '2026-04-27T10:25:00Z' },
  ],
}

/** Shared shots every company can draw from, in a stable order. */
export const SHARED_PHOTOS: SamplePhoto[] = [
  { src: hq, name: 'head-office.jpg', caption: 'Group head office', takenAt: '2026-08-02T16:40:00Z' },
  { src: site, name: 'site-overview.jpg', caption: 'Site overview', takenAt: '2026-07-21T11:05:00Z' },
  { src: teamMeeting, name: 'team-meeting.jpg', caption: 'Management review', takenAt: '2026-06-12T13:30:00Z' },
  { src: cityAerial, name: 'city-aerial.jpg', caption: 'Region at dusk', takenAt: '2026-03-05T18:10:00Z' },
]

/** Every image available to the gallery picker. */
export const ALL_SAMPLE_PHOTOS: SamplePhoto[] = [
  ...Object.values(CATEGORY_PHOTOS).flat(),
  ...SHARED_PHOTOS,
]
