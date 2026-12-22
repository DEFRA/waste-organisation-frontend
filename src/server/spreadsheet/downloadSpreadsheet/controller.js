import { config } from '../../../config/config.js'
import { paths } from '../../../config/paths.js'
import { spreadsheet } from '../content.js'
import { getServiceChargeNotice } from '../../serviceCharge/notice.js'

const templateFileUrl = `${config.get('assetPath')}/receipt-of-waste-template-v1.1.xlsx`

export const downloadSpreadsheetController = {
  async handler(request, h) {
    const { currentOrganisationName } = request.auth.credentials

    const pageContent = spreadsheet.downloadSpreadsheet(
      request,
      currentOrganisationName
    )

    const serviceChargeNotice = await getServiceChargeNotice(request)

    return h.view('spreadsheet/downloadSpreadsheet/view', {
      pageTitle: pageContent.title,
      heading: pageContent.heading,
      body: pageContent.body,
      serviceChargeNotice,
      downloadButton: {
        text: pageContent.downloadButton,
        href: templateFileUrl,
        fileMetadata: pageContent.fileMetadata
      },
      returnLink: {
        text: pageContent.returnLink,
        href: paths.nextAction
      },
      backLink: paths.nextAction
    })
  }
}
