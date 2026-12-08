import { getContentForLanguage } from '../../config/content.js'

/* v8 ignore next */
export const common = {
  layout: (request) =>
    getContentForLanguage(request, {
      en: {
        phaseBanner: {
          tag: 'Beta',
          beforeLink: 'This is a new service. Help us improve it and ',
          linkText: 'give your feedback (opens in new tab)',
          afterLink: '.'
        },
        back: 'Back',
        languageToggle: {
          ariaLabel: 'Change language',
          english: 'English',
          welsh: 'Cymraeg',
          changeToEnglish: 'Change to English',
          changeToWelsh: 'Newid i Gymraeg'
        },
        footer: {
          privacy: 'Privacy',
          cookies: 'Cookies',
          accessibility: 'Accessibility statement',
          terms: 'Terms'
        },
        licence: {
          beforeLink: 'All content is available under the ',
          linkText: 'Open Government Licence v3.0',
          afterLink: ', except where otherwise stated'
        },
        copyright: '© Crown copyright',
        /*
         * Cookie consent banner copy (partials/cookie-banner.njk). "heading" is
         * followed by the service name in the template. The accepted/rejected
         * confirmation is "accepted" or "rejected" followed by "changeSettings", which
         * wraps a link to the cookies page, hence its beforeLink/linkText/afterLink split.
         */
        cookieBanner: {
          heading: 'Cookies on',
          essential: 'We use some essential cookies to make this service work.',
          analytics:
            'We’d also like to use analytics cookies so we can understand how you use the service and make improvements.',
          accept: 'Accept analytics cookies',
          reject: 'Reject analytics cookies',
          viewCookies: 'View cookies',
          accepted: 'You’ve accepted analytics cookies.',
          rejected: 'You’ve rejected analytics cookies.',
          changeSettings: {
            beforeLink: 'You can ',
            linkText: 'change your cookie settings',
            afterLink: ' at any time.'
          },
          hide: 'Hide cookie message'
        },
        /*
         * Accept/reject analytics form on the cookies pages
         * (partials/cookie-settings-form.njk) and its confirmation
         * (partials/cookie-settings-confirmation.njk).
         */
        cookieSettings: {
          legend: 'Do you want to accept analytics cookies?',
          accept: 'Use cookies that measure my website use',
          reject: 'Do not use cookies that measure my website use',
          save: 'Save cookie settings',
          confirmation: {
            title: 'Success',
            heading: 'Your cookie settings were saved',
            body: 'Other government services may set additional cookies and, if so, will have their own cookie policy and banner.',
            back: 'Go back to the page you were looking at'
          }
        }
      },
      cy: {
        phaseBanner: {
          tag: 'Beta',
          beforeLink: 'Mae hwn yn wasanaeth newydd. Helpwch ni i’w wella drwy ',
          linkText: 'roi’ch adborth (yn agor mewn tab newydd)',
          afterLink: '.'
        },
        back: 'Yn ôl',
        languageToggle: {
          ariaLabel: 'Newid iaith',
          english: 'English',
          welsh: 'Cymraeg',
          changeToEnglish: 'Change to English',
          changeToWelsh: 'Newid i Gymraeg'
        },
        footer: {
          privacy: 'Preifatrwydd',
          cookies: 'Cwcis',
          accessibility: 'Datganiad hygyrchedd',
          terms: 'Telerau'
        },
        licence: {
          beforeLink: 'Mae’r holl gynnwys ar gael dan y ',
          linkText: 'Drwydded Llywodraeth Agored 3.0',
          afterLink: ' ac eithrio pan nodir fel arall'
        },
        copyright: '© Hawlfraint y Goron',
        cookieBanner: {
          heading: 'Cwcis ar',
          essential:
            'Rydyn ni’n defnyddio rhai cwcis hanfodol i wneud i’r gwasanaeth yma weithio.',
          analytics:
            'Fe hoffen ni ddefnyddio cwcis dadansoddeg hefyd er mwyn deall sut rydych chi’n defnyddio’r gwasanaeth a gwneud gwelliannau.',
          accept: 'Derbyn cwcis dadansoddeg',
          reject: 'Gwrthod cwcis dadansoddeg',
          viewCookies: 'Gweld y cwcis',
          accepted: 'Rydych chi wedi derbyn cwcis dadansoddeg.',
          rejected: 'Rydych chi wedi gwrthod cwcis dadansoddeg.',
          changeSettings: {
            beforeLink: 'Cewch ',
            linkText: 'newid eich gosodiadau cwcis',
            afterLink: ' unrhyw bryd.'
          },
          hide: 'Cuddio’r neges ynghylch cwcis'
        },
        cookieSettings: {
          legend: 'Hoffech chi dderbyn cwcis dadansoddeg?',
          accept: 'Defnyddiwch gwcis sy’n mesur fy nefnydd i o’r wefan',
          reject:
            'Peidiwch â defnyddio cwcis sy’n mesur fy nefnydd i o’r wefan',
          save: 'Cadw gosodiadau cwcis',
          confirmation: {
            title: 'Llwyddiant',
            heading: 'Arbedwyd eich gosodiadau cwcis.',
            body: 'Gall gwasanaethau eraill y llywodraeth osod cwcis ychwanegol ac, os felly, bydd ganddynt eu polisi a’u baner cwcis eu hunain.',
            back: 'Ewch yn ôl i’r dudalen roeddech yn edrych arni'
          }
        }
      }
    })
}
