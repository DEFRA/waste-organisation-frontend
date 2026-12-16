import { JSDOM } from 'jsdom'
import { initialiseServer } from '../../../test-utils/initialise-server.js'
import { withCrumb } from '../../../test-utils/csrf.js'
import { paths, pathTo } from '../../../config/paths.js'
import { statusCodes } from '../constants/status-codes.js'

/* The UK permit question is an open route with a form, so needs no signed-in user. */
describe('CSRF protection', () => {
  let server

  beforeAll(async () => {
    server = await initialiseServer()
  })

  afterAll(async () => {
    await server.stop({ timeout: 0 })
  })

  test('a form page sets the crumb cookie and puts the same crumb in the form', async () => {
    const { result, headers } = await server.inject({
      method: 'GET',
      url: paths.ukPermit
    })

    const cookie = [headers['set-cookie']]
      .flat()
      .find((c) => c.startsWith('authenticity_token='))
    expect(cookie).toBeDefined()
    expect(cookie).toContain('HttpOnly')

    const { document } = new JSDOM(result).window
    const field = document.querySelector(
      'form input[name="authenticity_token"]'
    )
    expect(field.value).toBe(
      cookie.split(';')[0].slice('authenticity_token='.length)
    )
  })

  test('rejects a form post without a crumb', async () => {
    const { statusCode } = await server.inject({
      method: 'POST',
      url: paths.ukPermit,
      payload: { isPermit: 'no' }
    })

    expect(statusCode).toBe(statusCodes.forbidden)
  })

  test('rejects a form post whose crumb does not match the cookie', async () => {
    const { statusCode } = await server.inject({
      method: 'POST',
      url: paths.ukPermit,
      headers: { cookie: 'authenticity_token=from-the-cookie' },
      payload: { isPermit: 'no', authenticity_token: 'something-else' }
    })

    expect(statusCode).toBe(statusCodes.forbidden)
  })

  test('accepts a form post with a matching crumb', async () => {
    const { statusCode } = await server.inject(
      withCrumb({
        method: 'POST',
        url: paths.ukPermit,
        payload: { isPermit: 'no' }
      })
    )

    expect(statusCode).toBe(statusCodes.found)
  })

  test.each(['/public/assets-manifest.json', '/favicon.ico', paths.health])(
    'does not set the crumb cookie on %s, which has no forms',
    async (url) => {
      const { headers } = await server.inject({ method: 'GET', url })

      const cookies = [headers['set-cookie'] ?? []].flat()
      expect(cookies.some((c) => c.startsWith('authenticity_token='))).toBe(
        false
      )
    }
  )

  /*
   * Exempt routes must leave the cookie alone: the sign-in callback runs in the
   * user's browser, and a new cookie there would break forms open in other tabs.
   * The request sends no crumb cookie on purpose: with one, crumb would reuse it
   * and set no new cookie even on a route that isn't exempt, so the test couldn't fail.
   */
  test('an exempt route neither checks nor sets the crumb cookie', async () => {
    const { statusCode, headers } = await server.inject({
      method: 'POST',
      url: pathTo(paths.spreadsheetUploadCallback, { organisationId: 'org-1' }),
      payload: {}
    })

    // Not checked: a post without a crumb would otherwise get a 403.
    expect(statusCode).toBe(statusCodes.ok)
    // Not set: no new crumb cookie.
    const cookies = [headers['set-cookie'] ?? []].flat()
    expect(cookies.some((c) => c.startsWith('authenticity_token='))).toBe(false)
  })
})
