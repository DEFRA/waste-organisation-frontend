import { faker } from '@faker-js/faker'
import { getPaymentStatus } from './paymentStatus'

describe('getPaymentStatus', () => {
  const due = 'Payment due'
  const paid = 'Paid'
  const tagContent = { paidTag: paid, paymentDueTag: due }

  test('Payment Due if date passed disableAfter', () => {
    const mockOrganisation = {
      disableAfter: faker.date.past(),
      paymentPeriods: []
    }

    const actualStatus = getPaymentStatus(
      mockOrganisation,
      new Date(),
      tagContent
    )
    expect(actualStatus.label).toEqual(due)
    expect(actualStatus.disabled).toEqual(true)
    expect(actualStatus.canPay).toEqual(true)
  })

  test('Payment Due if disableAfter after current date and there are avalible paymentPeriods', () => {
    const mockOrganisation = {
      disableAfter: '2028-10-20T12:23:00.000Z',
      paymentPeriods: [
        {
          from: '2028-10-20T12:23:00.000Z',
          to: '2029-10-20T12:23:00.000Z',
          priceInPence: 2600
        }
      ]
    }

    const actualStatus = getPaymentStatus(
      mockOrganisation,
      new Date(),
      tagContent
    )
    expect(actualStatus.label).toEqual(paid)
    expect(actualStatus.disabled).toEqual(false)
    expect(actualStatus.nextDue).toEqual('October 2028')
    expect(actualStatus.canPay).toEqual(true)
  })

  test('Next due should format for different timezones', () => {
    const mockOrganisation = {
      disableAfter: '2028-10-20T12:23:00.000Z',
      paymentPeriods: [
        {
          from: '2028-10-20T12:23:00.000Z',
          to: '2029-10-20T12:23:00.000Z',
          priceInPence: 2600
        }
      ]
    }

    const actualStatus = getPaymentStatus(
      mockOrganisation,
      new Date(),
      tagContent,
      'cy-gb'
    )

    expect(actualStatus.nextDue).toEqual('Hydref 2028')
  })

  test('Paid if disableAfter after current date', () => {
    const mockOrganisation = {
      disableAfter: '2028-10-20T12:23:00.000Z',
      paymentPeriods: []
    }
    const actualStatus = getPaymentStatus(
      mockOrganisation,
      new Date(),
      tagContent
    )
    expect(actualStatus.label).toEqual(paid)
    expect(actualStatus.disabled).toEqual(false)
    expect(actualStatus.nextDue).toEqual('October 2028')
    expect(actualStatus.canPay).toEqual(false)
  })

  describe('dueSoon', () => {
    const now = new Date('2026-12-20T10:00:00.000Z')
    const statusFor = (disableAfter, at = now) =>
      getPaymentStatus({ disableAfter, paymentPeriods: [] }, at, tagContent)

    test('is true when the due date is less than a month away', () => {
      expect(statusFor('2027-01-19T00:00:00.000Z').dueSoon).toBe(true)
    })

    test('is false when the due date is a month or more away', () => {
      expect(statusFor('2027-01-20T10:00:00.000Z').dueSoon).toBe(false)
      expect(statusFor('2027-06-01T00:00:00.000Z').dueSoon).toBe(false)
    })

    test('does not run 31 January + 1 month over into March', () => {
      const lateJanuary = new Date('2027-01-31T10:00:00.000Z')
      expect(statusFor('2027-02-27T00:00:00.000Z', lateJanuary).dueSoon).toBe(
        true
      )
      expect(statusFor('2027-02-28T10:00:00.000Z', lateJanuary).dueSoon).toBe(
        false
      )
    })

    test('is not set once the due date has passed', () => {
      const status = statusFor('2026-12-01T00:00:00.000Z')
      expect(status.disabled).toBe(true)
      expect(status.dueSoon).toBeUndefined()
    })
  })

  describe('period (overdue)', () => {
    test('gives the month and year the next payment period covers', () => {
      const status = getPaymentStatus(
        {
          disableAfter: '2027-01-31T00:00:00.000Z',
          paymentPeriods: [
            {
              from: '2027-01-31T00:00:00.000Z',
              to: '2028-01-31T00:00:00.000Z',
              priceInPence: 4000
            }
          ]
        },
        new Date('2027-02-10T00:00:00.000Z'),
        tagContent,
        'en-GB'
      )
      expect(status.period).toEqual({
        start: 'January 2027',
        end: 'January 2028'
      })
    })

    test('has no period when nothing is open for payment', () => {
      const status = getPaymentStatus(
        { disableAfter: '2027-01-31T00:00:00.000Z', paymentPeriods: [] },
        new Date('2027-02-10T00:00:00.000Z'),
        tagContent
      )
      expect(status.period).toBeUndefined()
    })
  })
})
