import { JSDOM } from 'jsdom'

import { config } from '../../../config/config.js'
import { account } from '../content.js'
import { serviceCharge } from '../../serviceCharge/content.js'
import { paths } from '../../../config/paths.js'
import { statusCodes } from '../../common/constants/status-codes.js'
import {
  initialiseServer,
  wreckGetMock
} from '../../../test-utils/initialise-server.js'
import { setupAuthedUserSession } from '../../../test-utils/session-helper.js'
import { faker } from '@faker-js/faker'

const organisationName = 'Test Organisation'

describe('#accountController', () => {
  let server
  let credentials
  let initialServiceChargeFeatureFlag

  beforeEach(() => {
    wreckGetMock.mockReturnValue({
      payload: {
        organisation: {
          organisationId: 'orgid',
          disableAfter: '2026-10-01T00:00:00.000Z',
          users: ['6310cc75-8c51-46cd-9fb2-93656667ca69'],
          paymentPeriods: [
            {
              from: '2026-10-01T00:00:00.000Z',
              to: '2027-10-01T00:00:00.000Z',
              priceInPence: 4000
            }
          ]
        }
      }
    })
  })
  beforeAll(async () => {
    /* Pin "now" to before the mocks' disableAfter (2026-10-01) so the paid/green
    path is exercised deterministically. Fake only Date — leaving timers real so the
    hapi server and server.inject keep working. */
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-09-01T00:00:00.000Z'))
    initialServiceChargeFeatureFlag = config.get('featureFlags.serviceCharge')
    config.set('featureFlags.serviceCharge', true)
    server = await initialiseServer()
    credentials = await setupAuthedUserSession(server)
    credentials.currentOrganisationName = organisationName
    credentials.currentOrganisationId = 'org-1'
  })

  afterAll(async () => {
    config.set('featureFlags.serviceCharge', initialServiceChargeFeatureFlag)
    wreckGetMock.mockReset()
    vi.useRealTimers()
    await server.stop({ timeout: 0 })
  })

  test('returns 200 with correct page title and heading', async () => {
    const pageContent = account.account({}, organisationName)

    const { payload, statusCode } = await server.inject({
      method: 'GET',
      url: paths.account,
      auth: {
        strategy: 'session',
        credentials
      }
    })

    const { document } = new JSDOM(payload, { url: 'http://localhost' }).window

    expect(statusCode).toBe(statusCodes.ok)
    expect(document.title).toEqual(
      expect.stringContaining(`${pageContent.title} |`)
    )

    const pageHeading = document.querySelector(
      '[data-testid="app-heading-title"]'
    ).textContent

    expect(pageHeading).toEqual(
      expect.stringContaining(pageContent.heading.text)
    )

    const orgName = document.querySelector(
      '[data-testid="app-heading-organisation-name"]'
    ).textContent

    expect(orgName).toEqual(expect.stringContaining(organisationName))

    const switchButton = document.querySelector(
      '[data-testid="switch-organisation-button"]'
    )

    expect(switchButton).not.toBeNull()
    expect(switchButton.getAttribute('href')).toBe(paths.signinDefraIdCallback)
  })

  test('displays the report waste card with correct link', async () => {
    const { payload } = await server.inject({
      method: 'GET',
      url: paths.account,
      auth: {
        strategy: 'session',
        credentials
      }
    })

    const { document } = new JSDOM(payload, { url: 'http://localhost' }).window

    const reportWasteLink = document.querySelector(
      '[data-testid="report-waste-link"]'
    )

    expect(reportWasteLink).not.toBeNull()
    expect(reportWasteLink.getAttribute('href')).toBe(paths.nextAction)
    expect(reportWasteLink.textContent).toEqual(
      expect.stringContaining('Report receipt of waste')
    )
  })

  test('displays the manage account card with correct link', async () => {
    const { payload } = await server.inject({
      method: 'GET',
      url: paths.account,
      auth: {
        strategy: 'session',
        credentials
      }
    })

    const { document } = new JSDOM(payload, { url: 'http://localhost' }).window

    const manageAccountLink = document.querySelector(
      '[data-testid="manage-account-link"]'
    )

    expect(manageAccountLink).not.toBeNull()
    expect(manageAccountLink.getAttribute('href')).toBe(
      config.get('auth.defraId.accountManagementUrl')
    )
    expect(manageAccountLink.textContent).toEqual(
      expect.stringContaining('Manage account')
    )
  })

  test('page does not show important notice when service is paid', async () => {
    wreckGetMock.mockReturnValue({
      payload: {
        organisation: {
          organisationId: 'orgid',
          disableAfter: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
          users: ['6310cc75-8c51-46cd-9fb2-93656667ca69'],
          paymentPeriods: []
        }
      }
    })

    const { payload } = await server.inject({
      method: 'GET',
      url: paths.account,
      auth: {
        strategy: 'session',
        credentials
      }
    })

    const { document } = new JSDOM(payload, { url: 'http://localhost' }).window

    const infoBanner = document.querySelector(
      '[data-testid="app-important-banner"]'
    )
    expect(infoBanner).toBeNull()
  })

  test('page shows important notice when service it not paid', async () => {
    wreckGetMock.mockReturnValue({
      payload: {
        organisation: {
          organisationId: 'orgid',
          disableAfter: faker.date.past(),
          users: ['6310cc75-8c51-46cd-9fb2-93656667ca69'],
          paymentPeriods: [
            {
              from: '2026-10-01T00:00:00.000Z',
              to: '2027-10-01T00:00:00.000Z',
              priceInPence: 4000
            }
          ]
        }
      }
    })

    const { payload } = await server.inject({
      method: 'GET',
      url: paths.account,
      auth: {
        strategy: 'session',
        credentials
      }
    })

    const { document } = new JSDOM(payload, { url: 'http://localhost' }).window

    const notPaidNotice = serviceCharge.notPaidNotice(
      {},
      credentials.currentOrganisationName
    )

    const infoBanner = document.querySelector(
      '[data-testid="app-important-banner"]'
    )
    expect(infoBanner).not.toBeNull()
    expect(
      infoBanner.querySelector('.govuk-notification-banner__heading')
        .textContent
    ).toBe(notPaidNotice.heading)

    expect(infoBanner.querySelector('.govuk-body').textContent).toEqual(
      expect.stringContaining(notPaidNotice.body)
    )
  })

  test.each([
    ['exactly one month away', '2026-10-01T00:00:00.000Z'],
    ['two months away', '2026-11-01T00:00:00.000Z'],
    ['a year away', '2027-09-01T00:00:00.000Z']
  ])(
    'page does not show a payment notice when the due date is %s',
    async (_, disableAfter) => {
      /* This file's clock is fixed at 1 September 2026. */
      wreckGetMock.mockReturnValue({
        payload: {
          organisation: {
            organisationId: 'orgid',
            disableAfter,
            users: ['6310cc75-8c51-46cd-9fb2-93656667ca69'],
            paymentPeriods: []
          }
        }
      })

      const { payload } = await server.inject({
        method: 'GET',
        url: paths.account,
        auth: {
          strategy: 'session',
          credentials
        }
      })

      const { document } = new JSDOM(payload, { url: 'http://localhost' })
        .window

      expect(
        document.querySelector('[data-testid="app-important-banner"]')
      ).toBeNull()
    }
  )

  test('page shows the payment approaching notice in the month before the due date', async () => {
    const dueDate = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000)
    wreckGetMock.mockReturnValue({
      payload: {
        organisation: {
          organisationId: 'orgid',
          disableAfter: dueDate.toISOString(),
          users: ['6310cc75-8c51-46cd-9fb2-93656667ca69'],
          paymentPeriods: []
        }
      }
    })

    const { payload } = await server.inject({
      method: 'GET',
      url: paths.account,
      auth: {
        strategy: 'session',
        credentials
      }
    })

    const { document } = new JSDOM(payload, { url: 'http://localhost' }).window

    const infoBanner = document.querySelector(
      '[data-testid="app-important-banner"]'
    )
    expect(infoBanner).not.toBeNull()
    const heading = infoBanner.querySelector(
      '.govuk-notification-banner__heading'
    ).textContent
    expect(heading).toEqual(
      expect.stringContaining(
        `Pay your annual service charge for ${credentials.currentOrganisationName} by `
      )
    )
    expect(heading).toEqual(
      expect.stringContaining('so you can keep reporting waste movements.')
    )
  })

  test('overdue panel shows the period to pay for with a pay now link', async () => {
    wreckGetMock.mockReturnValue({
      payload: {
        organisation: {
          organisationId: 'orgid',
          disableAfter: '2027-01-31T00:00:00.000Z',
          users: ['6310cc75-8c51-46cd-9fb2-93656667ca69'],
          paymentPeriods: [
            {
              from: '2027-01-31T00:00:00.000Z',
              to: '2028-01-31T00:00:00.000Z',
              priceInPence: 4000
            }
          ]
        }
      }
    })

    /* The file's clock is fixed at 1 September 2026; move it past the due date for this request only. */
    vi.setSystemTime(new Date('2027-02-10T00:00:00.000Z'))
    let payload
    try {
      ;({ payload } = await server.inject({
        method: 'GET',
        url: paths.account,
        auth: {
          strategy: 'session',
          credentials
        }
      }))
    } finally {
      vi.setSystemTime(new Date('2026-09-01T00:00:00.000Z'))
    }

    const { document } = new JSDOM(payload, { url: 'http://localhost' }).window

    const period = document.querySelector(
      '[data-testid="service-charge-period"]'
    )
    expect(period.textContent.replace(/\s+/g, ' ').trim()).toBe(
      'For period January 2027 to January 2028. Pay now'
    )
    expect(
      period
        .querySelector('[data-testid="service-charge-pay-now-link"]')
        .getAttribute('href')
    ).toBe(paths.serviceCharge)
    expect(
      document.querySelector('[data-testid="service-charge-important-notice"]')
        .textContent
    ).toEqual(
      expect.stringContaining(
        `Pay your annual service charge for ${credentials.currentOrganisationName} so you can report waste movements.`
      )
    )
  })

  test('shows payment due state when service charge is enabled and unpaid', async () => {
    const expectedOrganisation = {
      disableAfter: faker.date.past(),
      paymentPeriods: []
    }

    wreckGetMock.mockReturnValue({
      payload: { organisation: expectedOrganisation }
    })

    const { payload } = await server.inject({
      method: 'GET',
      url: paths.account,
      auth: {
        strategy: 'session',
        credentials
      }
    })

    const { document } = new JSDOM(payload, { url: 'http://localhost' }).window

    const serviceChargeLink = document.querySelector(
      '[data-testid="service-charge-link"]'
    )

    const paymentDue = document.querySelector(
      '[data-testid="service-charge-next-payment-due"]'
    )

    const pageContent = account.account({}, organisationName)

    expect(serviceChargeLink).not.toBeNull()
    expect(serviceChargeLink.getAttribute('href')).toBe(paths.serviceCharge)
    expect(serviceChargeLink.textContent).toEqual(
      expect.stringContaining(pageContent.cards.serviceCharge.text)
    )

    const paymentDueTag = paymentDue.querySelector('.govuk-tag.govuk-tag--red')

    expect(paymentDueTag).not.toBeNull()
    expect(paymentDueTag.textContent).toEqual(
      expect.stringContaining(pageContent.cards.serviceCharge.paymentDueTag)
    )
  })

  test('session message should overide existing message', async () => {
    wreckGetMock.mockReturnValue({
      payload: {
        organisation: {
          organisationId: 'orgid',
          disableAfter: faker.date.past(),
          users: ['6310cc75-8c51-46cd-9fb2-93656667ca69'],
          paymentPeriods: [
            {
              from: '2026-10-01T00:00:00.000Z',
              to: '2027-10-01T00:00:00.000Z',
              priceInPence: 4000
            }
          ]
        }
      }
    })

    server.injectYarState({
      type: 'infoMessage',
      message: {
        title: 'Important',
        heading: 'Some Message Title',
        body: 'Some Body for the message'
      }
    })

    const { payload } = await server.inject({
      method: 'GET',
      url: paths.account,
      auth: {
        strategy: 'session',
        credentials
      }
    })

    const { document } = new JSDOM(payload, { url: 'http://localhost' }).window

    const infoBanner = document.querySelector(
      '[data-testid="app-important-banner"]'
    )
    expect(infoBanner).not.toBeNull()
    expect(
      infoBanner.querySelector('.govuk-notification-banner__heading')
        .textContent
    ).toBe('Some Message Title')

    expect(infoBanner.querySelector('.govuk-body').textContent).toEqual(
      expect.stringContaining('Some Body for the message')
    )
  })

  test('shows paid state when service charge paid', async () => {
    const expectedOrganisation = {
      disableAfter: '2026-10-01T00:00:00.000Z',
      paymentPeriods: []
    }

    wreckGetMock.mockReturnValue({
      payload: { organisation: expectedOrganisation }
    })

    const { payload } = await server.inject({
      method: 'GET',
      url: paths.account,
      auth: {
        strategy: 'session',
        credentials
      }
    })

    const { document } = new JSDOM(payload, { url: 'http://localhost' }).window

    const serviceChargeLink = document.querySelector(
      '[data-testid="service-charge-link"]'
    )

    const paymentDue = document.querySelector(
      '[data-testid="service-charge-next-payment-due"]'
    )

    const pageContent = account.account({}, organisationName)

    expect(serviceChargeLink).toBeNull()

    const paymentDueTag = paymentDue.querySelector(
      '.govuk-tag.govuk-tag--green'
    )

    expect(paymentDueTag).not.toBeNull()
    expect(paymentDueTag.textContent).toEqual(
      expect.stringContaining(pageContent.cards.serviceCharge.paidTag)
    )

    const nextPaymentDueContent =
      paymentDue.querySelector('.govuk-body').textContent

    expect(nextPaymentDueContent).toEqual(
      expect.stringContaining(
        `${pageContent.cards.serviceCharge.nextPaymentDue} October 2026.`
      )
    )
  })

  test('shows paid state when service charge paid and pay now link if you can pay for next period', async () => {
    const expectedOrganisation = {
      disableAfter: '2026-10-01T00:00:00.000Z',
      paymentPeriods: [
        {
          from: '2026-10-01T00:00:00.000Z',
          to: '2027-10-01T00:00:00.000Z',
          priceInPence: 4000
        }
      ]
    }

    wreckGetMock.mockReturnValue({
      payload: { organisation: expectedOrganisation }
    })

    const { payload } = await server.inject({
      method: 'GET',
      url: paths.account,
      auth: {
        strategy: 'session',
        credentials
      }
    })

    const { document } = new JSDOM(payload, { url: 'http://localhost' }).window

    const serviceChargeLink = document.querySelector(
      '[data-testid="service-charge-link"]'
    )

    const paymentDue = document.querySelector(
      '[data-testid="service-charge-next-payment-due"]'
    )

    const pageContent = account.account({}, organisationName)

    expect(serviceChargeLink).not.toBeNull()
    expect(serviceChargeLink.getAttribute('href')).toBe(paths.serviceCharge)
    expect(serviceChargeLink.textContent).toEqual(
      expect.stringContaining(pageContent.cards.serviceCharge.text)
    )

    const paymentDueTag = paymentDue.querySelector(
      '.govuk-tag.govuk-tag--green'
    )

    expect(paymentDueTag).not.toBeNull()
    expect(paymentDueTag.textContent).toEqual(
      expect.stringContaining(pageContent.cards.serviceCharge.paidTag)
    )

    const nextPaymentDueContent =
      paymentDue.querySelector('.govuk-body').textContent

    expect(nextPaymentDueContent).toEqual(
      expect.stringContaining(
        `${pageContent.cards.serviceCharge.nextPaymentDue} October 2026.`
      )
    )

    const payNowLink = paymentDue.querySelector(
      '[data-testid="service-charge-pay-now-link"]'
    )

    expect(payNowLink).not.toBeNull()
    expect(payNowLink.getAttribute('href')).toBe(paths.serviceCharge)
    expect(payNowLink.textContent).toEqual(
      expect.stringContaining(pageContent.cards.serviceCharge.payNow)
    )
  })

  test('returns unauthorized', async () => {
    const { statusCode } = await server.inject({
      method: 'GET',
      url: paths.account
    })

    expect(statusCode).toBe(statusCodes.unauthorized)
  })
})
