/* Adds one calendar month, clamping to the end of the target month so that
31 January + 1 month is 28 February, not 3 March. */
const oneMonthAfter = (date) => {
  const d = new Date(date)
  const day = d.getUTCDate()
  d.setUTCDate(1)
  d.setUTCMonth(d.getUTCMonth() + 1)
  const daysInMonth = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)
  ).getUTCDate()
  d.setUTCDate(Math.min(day, daysInMonth))
  return d
}

const formatMonthYear = (date, locale) =>
  new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long' }).format(
    new Date(date)
  )

export const getPaymentStatus = (
  { disableAfter, paymentPeriods },
  now,
  tagContent,
  locale = 'en-GB'
) => {
  const paid = tagContent?.paidTag ?? 'zzzzz'
  const due = tagContent?.paymentDueTag ?? 'zzzzz'

  if (new Date(disableAfter) < now) {
    const [period] = paymentPeriods ?? []
    return {
      disabled: true,
      label: due,
      canPay: true,
      period: period && {
        start: formatMonthYear(period.from, locale),
        end: formatMonthYear(period.to, locale)
      }
    }
  }

  const status = {
    disabled: false,
    label: paid,
    nextDue: new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'long'
    }).format(new Date(disableAfter)),
    /* If less than a month to go til; payment, we flag it */
    dueSoon: new Date(disableAfter) < oneMonthAfter(now),
    canPay: true
  }

  if (paymentPeriods.length >= 1) {
    return { ...status, canPay: true }
  }

  return { ...status, canPay: false }
}
