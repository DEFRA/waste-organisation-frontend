import { vi } from 'vitest'
import { config } from '../../config.js'
import { common } from '../../../server/common/content.js'
import { googleTagManagerId } from '../../../server/common/helpers/google-tag-manager.js'

const mockReadFileSync = vi.fn()
const mockLoggerError = vi.fn()

vi.mock('node:fs', async () => {
  const nodeFs = await import('node:fs')

  return {
    ...nodeFs,
    readFileSync: () => mockReadFileSync()
  }
})
vi.mock('../../../server/common/helpers/logging/logger.js', () => ({
  createLogger: () => ({ error: (...args) => mockLoggerError(...args) })
}))

describe('context and cache', () => {
  beforeEach(() => {
    mockReadFileSync.mockReset()
    mockLoggerError.mockReset()
    vi.resetModules()
  })

  describe('#context', () => {
    const mockRequest = { path: '/' }

    describe('When webpack manifest file read succeeds', () => {
      let contextImport
      let contextResult

      beforeAll(async () => {
        contextImport = await import('./context.js')
      })

      beforeEach(() => {
        // Return JSON string
        mockReadFileSync.mockReturnValue(`{
        "application.js": "javascripts/application.js",
        "stylesheets/application.scss": "stylesheets/application.css"
      }`)

        contextResult = contextImport.context(mockRequest)
      })

      test('Should provide expected context', () => {
        expect(contextResult).toEqual({
          assetPath: '/public/assets',
          csrfKey: 'authenticity_token',
          breadcrumbs: [],
          layout: common.layout(mockRequest),
          welshLanguage: false,
          googleAnalytics: false,
          googleTagManagerId,
          cookiesPath: '/cookies',
          htmlLang: 'en',
          languageToggle: {
            locale: 'en',
            englishHref: '/?lang=en',
            welshHref: '/?lang=cy'
          },
          getAssetPath: expect.any(Function),
          navigation: [],
          serviceName: 'Report receipt of waste',
          serviceUrl: config.get('links.account'),
          feedbackUrl: config.get('links.feedback')
        })
      })

      describe('With valid asset path', () => {
        test('Should provide expected asset path', () => {
          expect(contextResult.getAssetPath('application.js')).toBe(
            '/public/javascripts/application.js'
          )
        })
      })

      describe('With invalid asset path', () => {
        test('Should provide expected asset', () => {
          expect(contextResult.getAssetPath('an-image.png')).toBe(
            '/public/an-image.png'
          )
        })
      })
    })

    describe('When webpack manifest file read fails', () => {
      let contextImport

      beforeAll(async () => {
        contextImport = await import('./context.js')
      })

      beforeEach(() => {
        mockReadFileSync.mockReturnValue(new Error('File not found'))

        contextImport.context(mockRequest)
      })

      test('Should log that the Webpack Manifest file is not available', () => {
        expect(mockLoggerError).toHaveBeenCalledWith(
          'Webpack assets-manifest.json not found'
        )
      })
    })
  })

  describe('#context cache', () => {
    const mockRequest = { path: '/' }
    let contextResult

    describe('Webpack manifest file cache', () => {
      let contextImport

      beforeAll(async () => {
        contextImport = await import('./context.js')
      })

      beforeEach(() => {
        // Return JSON string
        mockReadFileSync.mockReturnValue(`{
        "application.js": "javascripts/application.js",
        "stylesheets/application.scss": "stylesheets/application.css"
      }`)

        contextResult = contextImport.context(mockRequest)
      })

      test('Should read file', () => {
        expect(mockReadFileSync).toHaveBeenCalled()
      })

      test('Should use cache', () => {
        expect(mockReadFileSync).not.toHaveBeenCalled()
      })

      test('Should provide expected context', () => {
        expect(contextResult).toEqual({
          assetPath: '/public/assets',
          csrfKey: 'authenticity_token',
          breadcrumbs: [],
          layout: common.layout(mockRequest),
          welshLanguage: false,
          googleAnalytics: false,
          googleTagManagerId,
          cookiesPath: '/cookies',
          htmlLang: 'en',
          languageToggle: {
            locale: 'en',
            englishHref: '/?lang=en',
            welshHref: '/?lang=cy'
          },
          getAssetPath: expect.any(Function),
          navigation: [],
          serviceName: 'Report receipt of waste',
          serviceUrl: config.get('links.account'),
          feedbackUrl: config.get('links.feedback')
        })
      })
    })
  })
})
