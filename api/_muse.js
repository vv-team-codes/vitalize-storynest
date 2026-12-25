/* Which service runs Muse for this site (server-side only).
 *
 * Muse Video 2 and Muse Image 2 can be bought from Meta directly or from
 * fal.ai. The keys are not interchangeable: a fal key sent to Meta is refused
 * with 401. The person's key was made at fal.ai (25 Dec 2026), so:
 *   FAL_KEY                       -> fal.ai
 *   META_API_KEY shaped like a fal key ("id:secret") -> fal.ai
 *   any other META_API_KEY        -> Meta
 *   MUSE_PROVIDER = fal | meta    -> forces the choice for META_API_KEY
 * The file name starts with "_" so Vercel does not publish it as an endpoint.
 *
 * fal facts checked on 25 Dec 2026 (fal.ai/models/meta/.../llms.txt):
 *   video $0.08 per second, 4-30 s, 720p only; images $0.01 each, no quality
 *   setting, up to 4.6 megapixels.
 */
'use strict';

const FAL_VIDEO_APP = 'meta/muse-video-2';
const FAL_VIDEO_SUBMIT = 'https://queue.fal.run/' + FAL_VIDEO_APP + '/reference-to-video';
const FAL_IMAGE_EDIT = 'https://fal.run/meta/muse-image-2/edit';
// Free call that needs a valid key; it makes nothing.
const FAL_KEY_CHECK = 'https://api.fal.ai/v1/models/pricing?endpoint_id=meta%2Fmuse-video-2%2Freference-to-video';
const META_KEY_CHECK = 'https://api.meta.ai/v1/models';

function museAuth(env) {
  const e = env || process.env;
  const fal = String(e.FAL_KEY || '').trim();
  if (fal) return { provider: 'fal', key: fal };
  const key = String(e.META_API_KEY || '').trim();
  if (!key) return null;
  const forced = String(e.MUSE_PROVIDER || '').toLowerCase();
  if (forced === 'fal' || forced === 'meta') return { provider: forced, key: key };
  return { provider: /^[A-Za-z0-9-]{8,}:[A-Za-z0-9_-]{8,}$/.test(key) ? 'fal' : 'meta', key: key };
}
const authHeader = (m) => (m.provider === 'fal' ? 'Key ' : 'Bearer ') + m.key;

// Children's photos: fal keeps no copy of the request, and finished files
// are deleted from its storage after a day (the site saves its own copy).
const FAL_PRIVACY = {
  'X-Fal-Store-IO': '0',
  'X-Fal-Object-Lifecycle-Preference': '{"expiration_duration_seconds":86400}',
};

/** fal answers 403 for an empty balance as well as for a refused key. */
function falErrorStatus(status, message) {
  if (/balance|top up|billing/i.test(String(message || ''))) return 402;
  return status;
}

module.exports = { FAL_VIDEO_APP, FAL_VIDEO_SUBMIT, FAL_IMAGE_EDIT, FAL_KEY_CHECK, META_KEY_CHECK, FAL_PRIVACY, museAuth, authHeader, falErrorStatus };
