/**
 * Shared DOM event names.
 *
 * A leaf module on purpose: pages and stores can listen for (or dispatch)
 * these without importing the heavy implementations that own the state
 * (rasterLayers, basemaps, …) — keeping route-level code-splitting intact.
 */
/** Raster layer list changed (import/remove/index progress). Owner: rasterLayers. */
export const RASTER_EVENT = 'geocorp:raster'
/** A profile flush reached the server — every queued record is now durable
 *  on the server (companies always LWW-merge). Owner: profileFile. */
export const PROFILE_FLUSHED_EVENT = 'geocorp:profile-flushed'

/** Re-check whether this device's sign-in session is still valid (server said "sessions changed"). */
export const SESSION_CHECK_EVENT = 'geocorp:session-check'
/** Pull the shared audit trail / notifications now (server said "journal changed"). */
export const JOURNAL_PULL_EVENT = 'geocorp:journal-pull'
