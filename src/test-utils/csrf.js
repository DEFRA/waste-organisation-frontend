import { csrfKey } from '../server/common/helpers/csrf.js'

/*
 * Tests posting a form sends a CSRF crumb (see src/server/common/helpers/csrf.js):
 * the same value in the `security-crumb` cookie and the `security-crumb` payload field.
 * Wrap the server.inject options with this to add both, e.g.
 *
 *   await server.inject(withCrumb({ method: 'POST', url, payload: { name } }))
 */
export const testCrumb = 'test-crumb'

export const withCrumb = (options) => ({
  ...options,
  headers: {
    ...options.headers,
    cookie: [options.headers?.cookie, `${csrfKey}=${testCrumb}`]
      .filter(Boolean)
      .join('; ')
  },
  payload: { ...options.payload, [csrfKey]: testCrumb }
})
