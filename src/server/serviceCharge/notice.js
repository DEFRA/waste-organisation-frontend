import { config } from '../../config/config.js'
import { getPaymentStatus } from '../common/helpers/govpay/paymentStatus.js'
import { serviceCharge } from './content.js'

/* The organisation is needed by the payment check and then again by the page
itself, so we keep it on the request rather than asking the backend twice. */
export const getOrganisation = async (request) => {
  if (!request.app.organisation) {
    const { id, currentOrganisationId } = request.auth.credentials
    request.app.organisation = await request.backendApi.getOrganisation(
      id,
      currentOrganisationId
    )
  }
  return request.app.organisation
}

/* 'en' formats as the US order MM/DD/YY, so we want en-GB. */
const formatDueDate = (date, locale) =>
  new Intl.DateTimeFormat(locale === 'cy' ? 'cy' : 'en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/London'
  }).format(new Date(date))

/* Which banner, if any, to show at the top of a page: the overdue one if
disableAfter has passed, or the reminder in the month leading up to it. */
export const getServiceChargeNotice = async (request) => {
  if (!config.get('featureFlags.serviceCharge')) {
    return undefined
  }

  const organisation = await getOrganisation(request)
  const { currentOrganisationName: organisationName } = request.auth.credentials

  const status = getPaymentStatus(
    organisation,
    new Date(request?.info?.received)
  )

  if (status.disabled) {
    return serviceCharge.notPaidNotice(request, organisationName)
  }

  if (status.dueSoon) {
    return serviceCharge.dueSoonNotice(
      request,
      organisationName,
      formatDueDate(organisation.disableAfter, request.locale)
    )
  }

  return undefined
}
