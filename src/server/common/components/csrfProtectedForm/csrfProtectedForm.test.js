import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import nunjucks from 'nunjucks'
import { JSDOM } from 'jsdom'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const componentsDir = path.resolve(dirname, '..')
const srcDir = path.resolve(dirname, '../../../..')

const env = new nunjucks.Environment(
  new nunjucks.FileSystemLoader(componentsDir),
  { trimBlocks: true, lstripBlocks: true }
)

// Imported "with context", as layouts/page.njk does, so the macro sees crumb and csrfKey.
const render = (params, context = {}) =>
  new JSDOM(
    env.renderString(
      `{%- from "csrfProtectedForm/macro.njk" import csrfProtectedForm with context -%}
       {%- call csrfProtectedForm(params) -%}<button>Save</button>{%- endcall -%}`,
      { params, crumb: 'the-crumb', csrfKey: 'security-crumb', ...context }
    )
  ).window.document.querySelector('form')

describe('csrfProtectedForm', () => {
  test('renders a POST form to the action, with the crumb and the form content', () => {
    const form = render({ action: '/next-action' })

    expect(form.getAttribute('method')).toBe('POST')
    expect(form.getAttribute('action')).toBe('/next-action')
    expect(
      form.querySelector('input[type="hidden"][name="security-crumb"]').value
    ).toBe('the-crumb')
    expect(form.querySelector('button').textContent).toBe('Save')
  })

  test('adds any extra attributes to the form tag', () => {
    const form = render({
      action: '/x',
      attributes: { novalidate: true, 'data-testid': 'my-form' }
    })

    expect(form.hasAttribute('novalidate')).toBe(true)
    expect(form.getAttribute('data-testid')).toBe('my-form')
  })

  /*
   * Guard against a form posting to this service without the crumb, which
   * would 403 on every submit: POST forms must use csrfProtectedForm. The only
   * exceptions are listed, with why.
   */
  test('no template writes its own POST form', () => {
    const allowed = new Map([
      // The macro's own form.
      ['server/common/components/csrfProtectedForm/template.njk', 'the macro'],
      // These post straight to cdp-uploader, not to this service.
      ['server/spreadsheet/create/begin-upload.njk', 'posts to cdp-uploader'],
      ['server/spreadsheet/update/begin-upload.njk', 'posts to cdp-uploader'],
      // Shown and handled by the basic-auth plugin before any route runs.
      ['server/common/plugins/auth/login-view.njk', 'handled before routing']
    ])

    const offenders = readdirSync(srcDir, { recursive: true })
      .filter((file) => file.endsWith('.njk'))
      .filter((file) => !allowed.has(file.split(path.sep).join('/')))
      .filter((file) =>
        /<form\b[^>]*method=["']?post/i.test(
          readFileSync(path.join(srcDir, file), 'utf8')
        )
      )

    expect(
      offenders,
      'Use csrfProtectedForm for forms posting to this service'
    ).toEqual([])
  })
})
