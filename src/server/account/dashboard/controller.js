import { config } from '../../../config/config.js'
import { paths } from '../../../config/paths.js'
import { getPaymentStatus } from '../../common/helpers/govpay/paymentStatus.js'
import { account } from '../content.js'
import {
  getOrganisation,
  getServiceChargeNotice
} from '../../serviceCharge/notice.js'

export const accountController = {
  async handler(request, h) {
    const isServiceChargeEnabled = config.get('featureFlags.serviceCharge')

    const { currentOrganisationName } = request.auth.credentials

    const organisation = await getOrganisation(request)

    const pageContent = account.account(request, currentOrganisationName)

    const paymentStatus = getPaymentStatus(
      organisation,
      new Date(request?.info?.received),
      pageContent.cards.serviceCharge,
      request.locale
    )
    let importantNotice = await getServiceChargeNotice(request)

    const [flashMessage] = request.yar.flash('infoMessage')

    if (flashMessage) {
      importantNotice = flashMessage
    }

    return h.view('account/dashboard/view', {
      pageTitle: pageContent.title,
      heading: pageContent.heading,
      switchOrganisation: pageContent.switchOrganisation,
      importantNotice,
      cards: pageContent.cards,
      isServiceChargeEnabled,
      paymentStatus: {
        ...paymentStatus,
        tagClass: paymentStatus.disabled ? 'govuk-tag--red' : 'govuk-tag--green'
      },
      switchOrganisationHref: paths.signinDefraIdCallback,
      reportWasteHref: paths.nextAction,
      serviceChargeHref: paths.serviceCharge,
      apiListHref: paths.apiList,
      manageAccountHref: config.get('auth.defraId.accountManagementUrl')
    })
  }
}
