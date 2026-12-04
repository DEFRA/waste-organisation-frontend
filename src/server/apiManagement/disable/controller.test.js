import { withCrumb } from '../../../test-utils/csrf.js'
import { expect, test } from 'vitest'
import {
  initialiseServer,
  wreckPutMock,
  wreckGetMock
} from '../../../test-utils/initialise-server'
import { paths, pathTo } from '../../../config/paths'
import { JSDOM } from 'jsdom'
import { apiManagement } from '../content'
import { faker } from '@faker-js/faker'
import { setupAuthedUserSession } from '../../../test-utils/session-helper'
const organisationName = 'ORG NAME'
const organisationId = 'ORG ID'

describe('apiDisable', () => {
  let server
  let credentials
  const pageContent = apiManagement.apiDisable({}, 'OrgName')

  beforeAll(async () => {
    server = await initialiseServer()
  })

  afterAll(async () => {
    await server.stop({ timeout: 0 })
  })

  beforeEach(async () => {
    credentials = await setupAuthedUserSession(server)
    credentials.currentOrganisationName = organisationName
    credentials.currentOrganisationId = organisationId
  })

  describe('GET', () => {
    test('should render the correct content on the page', async () => {
      const apiCode = faker.string.uuid()
      wreckGetMock.mockReturnValue({
        payload: { apiCodes: [{ code: apiCode }] }
      })

      const { payload } = await server.inject({
        method: 'GET',
        url: pathTo(paths.apiDisable, {
          apiCode
        }),
        auth: {
          strategy: 'session',
          credentials
        }
      })

      const { document } = new JSDOM(payload).window

      const pageHeading = document.querySelectorAll(
        '[data-testid="app-heading-title"]'
      )[0].textContent

      const pageCaption = document.querySelectorAll(
        '[data-testid="app-heading-caption"]'
      )[0].textContent

      expect(document.title).toEqual(
        expect.stringContaining(`${pageContent.title} |`)
      )
      expect(pageHeading).toEqual(
        expect.stringContaining(pageContent.heading.text)
      )
      expect(pageCaption.replace(/[\n\r\t ]+/gm, ' ')).toEqual(
        `If you agree this code ${apiCode} will no longer work.`
      )
    })

    test('should show 404 page if the api code is not found', async () => {
      const apiCode = faker.string.uuid()
      const differentApiCode = faker.string.uuid()
      wreckGetMock.mockReturnValue({
        payload: { apiCodes: [{ code: differentApiCode }] }
      })

      const response = await server.inject({
        method: 'GET',
        url: pathTo(paths.apiDisable, {
          apiCode
        }),
        auth: {
          strategy: 'session',
          credentials
        }
      })

      expect(response.statusCode).toEqual(404)
    })

    test('should show error message if there is an error', async () => {
      const apiCode = faker.string.uuid()
      wreckGetMock.mockReturnValue({
        payload: { apiCodes: [{ code: apiCode }] }
      })
      const expectedErrorMessage = pageContent.error.message
      server.injectYarState({ type: 'disableError', message: true })

      const { payload } = await server.inject({
        method: 'GET',
        url: pathTo(paths.apiDisable, { apiCode }),
        auth: {
          strategy: 'session',
          credentials
        }
      })

      const { document } = new JSDOM(payload).window

      const errorMessage = document.querySelectorAll(
        '.govuk-error-summary__body ul li'
      )[0].textContent

      expect(errorMessage).toEqual(
        expect.stringContaining(expectedErrorMessage)
      )
    })

    test.each(Object.entries(pageContent.questions))(
      'Should show question',
      async (key, value) => {
        const apiCode = faker.string.uuid()
        wreckGetMock.mockReturnValue({
          payload: { apiCodes: [{ code: apiCode }] }
        })
        const { payload } = await server.inject({
          method: 'GET',
          url: pathTo(paths.apiDisable, { apiCode }),
          auth: {
            strategy: 'session',
            credentials
          }
        })

        const { document } = new JSDOM(payload).window

        const radioLabel = document.querySelectorAll(
          `[data-testid="${key}-label"]`
        )[0].textContent

        expect(radioLabel).toEqual(expect.stringContaining(value))
      }
    )
  })

  describe('POST', () => {
    test('should redirect to login if yes is selected', async () => {
      const apiCode = faker.string.uuid()
      const { headers } = await server.inject(
        withCrumb({
          method: 'POST',
          url: pathTo(paths.apiDisable, {
            apiCode
          }),
          payload: {
            disable: 'yes'
          },
          auth: {
            strategy: 'session',
            credentials
          }
        })
      )

      expect(headers.location).toBe(paths.apiList)
      expect(wreckPutMock).toHaveBeenCalled()
    })

    test('should redirect to cannotUseService if no is selected', async () => {
      const { headers } = await server.inject(
        withCrumb({
          method: 'POST',
          url: pathTo(paths.apiDisable, {
            apiCode: faker.string.uuid()
          }),
          payload: {
            disable: 'no'
          },
          auth: {
            strategy: 'session',
            credentials
          }
        })
      )

      expect(headers.location).toBe(paths.apiList)
    })

    test.each([{}, { payload: {} }, { payload: { isPermit: 'foo' } }])(
      'should redirect to get endpoint if there is an error',
      async (payload) => {
        const apiCode = faker.string.uuid()

        const { headers } = await server.inject(
          withCrumb({
            method: 'POST',
            url: pathTo(paths.apiDisable, {
              apiCode
            }),
            auth: {
              strategy: 'session',
              credentials
            },
            ...payload
          })
        )

        expect(headers.location).toBe(
          pathTo(paths.apiDisable, {
            apiCode
          })
        )
      }
    )
  })
})
