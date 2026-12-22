import { config } from '../../../../config/config.js'
import { paths } from '../../../../config/paths.js'
import { getPaymentStatus } from '../govpay/paymentStatus.js'
import { getOrganisation } from '../../../serviceCharge/notice.js'

export async function paymentCheck(request, h) {
  const isServiceChargeEnabled = config.get('featureFlags.serviceCharge')

  if (!isServiceChargeEnabled) {
    return h.continue
  }

  const organisation = await getOrganisation(request)
  const now = new Date(request?.info?.received)
  const paymentStatus = getPaymentStatus(organisation, now)

  if (paymentStatus.disabled) {
    return h.redirect(paths.account).takeover()
  }

  return h.continue
}
