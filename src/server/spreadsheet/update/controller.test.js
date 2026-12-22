import { beforeAll, afterAll, describe, expect } from 'vitest'
import {
  initialiseServer,
  wreckGetMock,
  wreckPostMock,
  wreckPutMock
} from '../../../test-utils/initialise-server.js'
import { paths, pathTo } from '../../../config/paths.js'
import { JSDOM } from 'jsdom'
import { setupAuthedUserSession } from '../../../test-utils/session-helper.js'
import { spreadsheet } from '../content.js'
import { config } from '../../../config/config.js'

const { preSharedKey } = config.get('fileUpload')

describe('update spreadsheet upload controller', () => {
  let server

  beforeAll(async () => {
    server = await initialiseServer()
  })

  afterAll(async () => {
    await server.stop({ timeout: 0 })
  })

  test('begin upload renders', async () => {
    const credentials = await setupAuthedUserSession(server)
    credentials.currentOrganisationId = 'abc-123'

    wreckPostMock.mockReturnValue({
      payload: { uploadUrl: 'http://example.com/test' }
    })

    const { statusCode, payload } = await server.inject({
      method: 'GET',
      url: pathTo(paths.updateSpreadsheetUpload, {
        organisationId: credentials.currentOrganisationId
      }),
      auth: {
        strategy: 'session',
        credentials
      }
    })
    const { document } = new JSDOM(payload).window
    expect(statusCode).toBe(200)
    const form = document.querySelectorAll('form')[0]
    expect(form.action).toEqual('http://example.com/test')
  })

  test('upload file input is required', async () => {
    const credentials = await setupAuthedUserSession(server)
    credentials.currentOrganisationId = 'abc-123'

    wreckPostMock.mockReturnValue({
      payload: { uploadUrl: 'http://example.com/test' }
    })

    const { payload } = await server.inject({
      method: 'GET',
      url: pathTo(paths.updateSpreadsheetUpload, {
        organisationId: credentials.currentOrganisationId
      }),
      auth: {
        strategy: 'session',
        credentials
      }
    })
    const { document } = new JSDOM(payload).window
    const fileInput = document.querySelector('input[type="file"]')
    expect(fileInput.hasAttribute('required')).toBe(true)
  })

  test('begin upload defaults to initiate domain when upload not provided', async () => {
    const credentials = await setupAuthedUserSession(server)
    credentials.currentOrganisationId = 'abc-123'

    wreckPostMock.mockReturnValue({
      payload: { uploadUrl: '/test' }
    })

    const { statusCode, payload } = await server.inject({
      method: 'GET',
      url: pathTo(paths.updateSpreadsheetUpload, {
        organisationId: credentials.currentOrganisationId
      }),
      auth: {
        strategy: 'session',
        credentials
      }
    })
    const { document } = new JSDOM(payload).window
    expect(statusCode).toBe(200)
    const form = document.querySelectorAll('form')[0]
    expect(form.action).toEqual('/test')
  })

  test('begin upload returns 500 when initiate upload fails', async () => {
    const credentials = await setupAuthedUserSession(server)
    credentials.currentOrganisationId = 'abc-123'

    wreckPostMock.mockImplementation(async () => {
      throw new Error('upload service down')
    })

    const { statusCode } = await server.inject({
      method: 'GET',
      url: pathTo(paths.updateSpreadsheetUpload, {
        organisationId: credentials.currentOrganisationId
      }),
      auth: {
        strategy: 'session',
        credentials
      }
    })
    expect(statusCode).toBe(500)
  })

  test('file uploaded page renders', async () => {
    const credentials = await setupAuthedUserSession(server)
    credentials.currentOrganisationId = 'abc-123'

    const pageContent = spreadsheet.spreadsheetUploaded({}, 'Joe Bloggs Ltd')

    const { statusCode, payload } = await server.inject({
      method: 'GET',
      url: pathTo(paths.updateSpreadsheetUploaded, {
        organisationId: credentials.currentOrganisationId
      }),
      auth: {
        strategy: 'session',
        credentials
      }
    })
    const { document } = new JSDOM(payload).window
    expect(statusCode).toBe(200)
    const heading = document.querySelectorAll('h1.govuk-panel__title')[0]
      .textContent
    expect(heading).toEqual(expect.stringContaining(pageContent.heading.text))
  })

  test('callback does not require session auth', async () => {
    wreckPutMock.mockReturnValue({
      payload: { message: 'success', spreadsheet: {} }
    })

    const { statusCode, payload } = await server.inject({
      method: 'POST',
      url: pathTo(paths.updateSpreadsheetUploadCallback, {
        organisationId: 'abc-321'
      }),
      payload: {
        metadata: { preSharedKey },
        form: { thing: { fileId: '123' } }
      }
    })
    expect(statusCode).toBe(200)
    expect(JSON.parse(payload)).toEqual({ message: 'success' })
  })

  test('callback passes uploadType metadata to backend', async () => {
    wreckPutMock.mockReturnValue({
      payload: { message: 'success', spreadsheet: {} }
    })

    await server.inject({
      method: 'POST',
      url: pathTo(paths.updateSpreadsheetUploadCallback, {
        organisationId: 'abc-321'
      }),
      payload: {
        metadata: { preSharedKey, uploadType: 'update' },
        form: { thing: { fileId: '123' } }
      }
    })

    const putPayload = wreckPutMock.mock.calls[0][1].payload
    expect(putPayload.spreadsheet.uploadType).toBe('update')
  })

  test('callback passes referenceNumber metadata to backend', async () => {
    wreckPutMock.mockReturnValue({
      payload: { message: 'success', spreadsheet: {} }
    })

    await server.inject({
      method: 'POST',
      url: pathTo(paths.updateSpreadsheetUploadCallback, {
        organisationId: 'abc-321'
      }),
      payload: {
        metadata: { preSharedKey, referenceNumber: 'ref-456' },
        form: { thing: { fileId: '123' } }
      }
    })

    const putPayload = wreckPutMock.mock.calls[0][1].payload
    expect(putPayload.spreadsheet.referenceNumber).toBe('ref-456')
  })

  test('callback ignores missing spreadsheets', async () => {
    wreckPutMock.mockReturnValue({
      payload: { message: 'success', spreadsheet: {} }
    })

    const { statusCode, payload } = await server.inject({
      method: 'POST',
      url: pathTo(paths.updateSpreadsheetUploadCallback, {
        organisationId: 'abc-321'
      }),
      payload: { metadata: { preSharedKey } }
    })
    expect(statusCode).toBe(200)
    expect(JSON.parse(payload)).toEqual({ message: 'success' })
  })

  test('callback rejects invalid auth token', async () => {
    const { statusCode } = await server.inject({
      method: 'POST',
      url: pathTo(paths.updateSpreadsheetUploadCallback, {
        organisationId: 'abc-321'
      }),
      payload: { metadata: { preSharedKey: 'fish' } }
    })
    expect(statusCode).toBe(403)
  })

  test('callback retries callback in event of error', async () => {
    wreckPutMock.mockImplementation(async () => {
      throw Error()
    })

    const { statusCode } = await server.inject({
      method: 'POST',
      url: pathTo(paths.updateSpreadsheetUploadCallback, {
        organisationId: 'abc-321'
      }),
      payload: {
        metadata: { preSharedKey },
        form: { thing: { fileId: '123' } }
      }
    })
    expect(statusCode).toBe(502)
  })

  test('callback retries callback when no data', async () => {
    wreckPutMock.mockReturnValue({ payload: { message: 'success' } })
    const { statusCode } = await server.inject({
      method: 'POST',
      url: pathTo(paths.updateSpreadsheetUploadCallback, {
        organisationId: 'abc-321'
      }),
      payload: {
        metadata: { preSharedKey },
        form: { thing: { fileId: '123' } }
      }
    })
    expect(statusCode).toBe(502)
  })

  test.each([
    ['is less than a month away', 10, true],
    ['is more than a month away', 90, false]
  ])(
    'update upload page shows the payment approaching notice when the due date %s',
    async (_, days, shown) => {
      const initialFlag = config.get('featureFlags.serviceCharge')
      config.set('featureFlags.serviceCharge', true)
      const credentials = await setupAuthedUserSession(server)
      credentials.currentOrganisationId = 'abc-123'
      credentials.currentOrganisationName = 'ORG NAME'
      wreckPostMock.mockReturnValue({
        payload: { uploadUrl: 'http://example.com/test' }
      })
      wreckGetMock.mockReturnValue({
        payload: {
          organisation: {
            organisationId: 'orgid',
            disableAfter: new Date(
              Date.now() + days * 24 * 60 * 60 * 1000
            ).toISOString(),
            users: ['6310cc75-8c51-46cd-9fb2-93656667ca69'],
            paymentPeriods: []
          },
          apiCodes: [
            {
              code: 'f81e62f4-3875-488f-bbe3-3cb0be5fde5b',
              name: 'API Code 1',
              isDisabled: false
            }
          ]
        }
      })

      let payload
      try {
        ;({ payload } = await server.inject({
          method: 'GET',
          url: pathTo(paths.updateSpreadsheetUpload, {
            organisationId: credentials.currentOrganisationId
          }),
          auth: {
            strategy: 'session',
            credentials
          }
        }))
      } finally {
        config.set('featureFlags.serviceCharge', initialFlag)
      }

      const { document } = new JSDOM(payload).window
      const infoBanner = document.querySelector(
        '[data-testid="app-important-banner"]'
      )

      if (shown) {
        expect(infoBanner).not.toBeNull()
        expect(
          infoBanner.querySelector('.govuk-notification-banner__heading')
            .textContent
        ).toEqual(
          expect.stringContaining(
            `Pay your annual service charge for ORG NAME by `
          )
        )
      } else {
        expect(infoBanner).toBeNull()
      }
    }
  )
})
