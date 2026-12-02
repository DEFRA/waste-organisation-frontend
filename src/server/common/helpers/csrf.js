import crumb from '@hapi/crumb'

import { config } from '../../../config/config.js'

export const csrfKey = 'security-crumb'

/*
 * CSRF protection. Every POST to a route must carry a
 * `security-crumb` field matching the `security-crumb` cookie, or get rejected
 * with a 403. hapi/crumb doesn't check PUT, PATCH or DELETE unless it's
 * switched to `restful` mode but we don't care. Forms include it with the `crumb`
 * value the nunjucks context provides (src/config/nunjucks/context/context.js) from
 * hapi/crumb:
 *
 *   <input type="hidden" name="security-crumb" value="{{ crumb }}">
 *
 * Routes called by other services (e.g. the cdp-uploader and GOV.UK Pay
 * callbacks, the Defra ID sign-in callback), which can't know the crumb, can be
 * exempted with `options: { plugins: { crumb: false } }`, and skipped with
 * `skip` rather than left to crumb's own `crumb: false` handling, which still generates
 * a new crumb on those routes. The sign-in callback runs in the user's browser,
 * so it would replace their cookie and break any form already open in another tab.
 *
 * Routes that never render a form (static files, health checks) are exempted the
 * same way, so they don't set the crumb cookie on every response.
 */
const isExempt = (request) => request.route.settings.plugins.crumb === false

export const csrf = {
  plugin: crumb,
  options: {
    key: csrfKey,
    addToViewContext: false,
    skip: isExempt,
    cookieOptions: {
      isSecure: config.get('session.cookie.secure'),
      isSameSite: config.get('session.cookie.sameSite'),
      isHttpOnly: true
    }
  }
}
