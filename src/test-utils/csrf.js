import { csrfKey } from '../server/common/helpers/csrf.js'

/*
 * Tests posting a form sends a CSRF crumb (see src/server/common/helpers/csrf.js):
 * the same value in the `authenticity_token` cookie and the `authenticity_token` payload field.
 * Wrap the server.inject options with this to add both, e.g.
 *
 *   await server.inject(withCrumb({ method: 'POST', url, payload: { name } }))
 */
const testCrumb = 'test-crumb'

export const withCrumb = (options) => ({
  ...options,
  headers: { ...options.headers, cookie: `${csrfKey}=${testCrumb}` },
  payload: { ...options.payload, [csrfKey]: testCrumb }
})
