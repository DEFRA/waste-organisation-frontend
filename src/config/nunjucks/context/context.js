import path from 'node:path'
import { readFileSync } from 'node:fs'

import { config } from '../../config.js'
import { paths } from '../../paths.js'
import { common } from '../../../server/common/content.js'
import { languageToggleHref } from '../../../server/common/plugins/translations/language-toggle-href.js'
import { buildNavigation } from './build-navigation.js'
import { createLogger } from '../../../server/common/helpers/logging/logger.js'
import { googleTagManagerId } from '../../../server/common/helpers/google-tag-manager.js'
import { csrfKey } from '../../../server/common/helpers/csrf.js'

const logger = createLogger()
const assetPath = config.get('assetPath')
const manifestPath = path.join(
  config.get('root'),
  '.public/assets-manifest.json'
)

let webpackManifest

export function context(request) {
  if (!webpackManifest) {
    try {
      webpackManifest = JSON.parse(readFileSync(manifestPath, 'utf-8'))
    } catch (error) {
      logger.error(`Webpack ${path.basename(manifestPath)} not found`)
    }
  }

  return {
    assetPath: `${assetPath}/assets`,
    serviceName:
      request.locale === 'cy'
        ? config.get('serviceNameCY')
        : config.get('serviceName'),
    serviceUrl: config.get('links.account'),
    feedbackUrl: config.get('links.feedback'),
    layout: common.layout(request),
    welshLanguage: config.get('featureFlags.welshLanguage'),
    googleAnalytics: config.get('featureFlags.googleAnalytics'),
    googleTagManagerId,
    cookiesPath: paths.cookies,
    htmlLang: request.locale === 'cy' ? 'cy' : 'en',
    languageToggle: {
      locale: request.locale === 'cy' ? 'cy' : 'en',
      englishHref: languageToggleHref(request, 'en'),
      welshHref: languageToggleHref(request, 'cy')
    },
    // CSRF token and its form field name, for csrfProtectedForm (see src/server/common/helpers/csrf.js).
    crumb: request.plugins?.crumb,
    csrfKey,
    breadcrumbs: [],
    navigation: buildNavigation(request),
    getAssetPath(asset) {
      const webpackAssetPath = webpackManifest?.[asset]
      return `${assetPath}/${webpackAssetPath ?? asset}`
    }
  }
}
