import { config } from '../../config/config.js'
import { getOrganisation, getServiceChargeNotice } from './notice.js'
import { serviceCharge } from './content.js'

const received = new Date('2026-12-20T10:00:00.000Z')

const requestFor = (organisation, locale = 'en') => ({
  info: { received: received.getTime() },
  locale,
  app: {},
  auth: {
    credentials: {
      id: 'user-1',
      currentOrganisationId: 'org-1',
      currentOrganisationName: 'Acme Waste Ltd'
    }
  },
  backendApi: { getOrganisation: vi.fn().mockResolvedValue(organisation) }
})

describe('getServiceChargeNotice', () => {
  let initialFlag

  beforeAll(() => {
    initialFlag = config.get('featureFlags.serviceCharge')
  })

  beforeEach(() => {
    config.set('featureFlags.serviceCharge', true)
  })

  afterAll(() => {
    config.set('featureFlags.serviceCharge', initialFlag)
  })

  test('shows nothing, and does not ask the backend, when the feature is off', async () => {
    config.set('featureFlags.serviceCharge', false)
    const request = requestFor({ disableAfter: '2026-12-01T00:00:00.000Z' })

    expect(await getServiceChargeNotice(request)).toBeUndefined()
    expect(request.backendApi.getOrganisation).not.toHaveBeenCalled()
  })

  test('shows nothing when the next payment is more than a month away', async () => {
    const request = requestFor({
      disableAfter: '2027-06-01T00:00:00.000Z',
      paymentPeriods: []
    })

    expect(await getServiceChargeNotice(request)).toBeUndefined()
  })

  test('shows the overdue notice once the due date has passed', async () => {
    const request = requestFor({
      disableAfter: '2026-12-01T00:00:00.000Z',
      paymentPeriods: []
    })

    expect(await getServiceChargeNotice(request)).toEqual(
      serviceCharge.notPaidNotice(request, 'Acme Waste Ltd')
    )
  })

  test('shows the reminder, with the operator and due date, in the month before', async () => {
    const request = requestFor({
      disableAfter: '2027-01-14T00:00:00.000Z',
      paymentPeriods: []
    })

    const notice = await getServiceChargeNotice(request)

    expect(notice.heading).toBe(
      'Pay your annual service charge for Acme Waste Ltd by 14 January 2027 so you can keep reporting waste movements.'
    )
    expect(notice.body).toBe(
      'If you need help or have a question about the service charge, call 03000 203 781.'
    )
  })

  test('shows the reminder in Welsh', async () => {
    const request = requestFor(
      { disableAfter: '2027-01-14T00:00:00.000Z', paymentPeriods: [] },
      'cy'
    )

    const notice = await getServiceChargeNotice(request)

    expect(notice.title).toBe('Pwysig')
    expect(notice.heading).toBe(
      'Talwch eich tâl gwasanaeth blynyddol ar gyfer Acme Waste Ltd erbyn 14 Ionawr 2027 er mwyn i chi allu parhau i roi gwybod am symudiadau gwastraff.'
    )
  })
})

describe('getOrganisation', () => {
  test('asks the backend once per request', async () => {
    const request = requestFor({ disableAfter: '2027-01-14T00:00:00.000Z' })

    await getOrganisation(request)
    await getOrganisation(request)

    expect(request.backendApi.getOrganisation).toHaveBeenCalledTimes(1)
    expect(request.backendApi.getOrganisation).toHaveBeenCalledWith(
      'user-1',
      'org-1'
    )
  })
})
