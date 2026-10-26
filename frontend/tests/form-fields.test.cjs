const assert = require('node:assert/strict')
const fs = require('node:fs')
const test = require('node:test')
const ts = require('typescript')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

// Load the existing TSX components without adding a test framework dependency.
for (const extension of ['.ts', '.tsx']) {
  require.extensions[extension] = (module, filename) => {
    const { outputText } = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
      fileName: filename,
    })
    module._compile(outputText, filename)
  }
}

const SelectField = require('../src/components/form/SelectField.tsx').default
const FloatingSelectField = require('../src/components/form/FloatingSelectField.tsx').default
const TextField = require('../src/components/form/TextField.tsx').default
const render = (Component, props) => renderToStaticMarkup(React.createElement(Component, props))

test('named edit-form dropdowns preserve defaults and native required validation', () => {
  const html = render(SelectField, {
    label: 'Role', name: 'role', options: ['editor', 'admin'], defaultValue: 'editor', required: true,
  })
  assert.match(html, /<select[^>]*name="role"[^>]*required=""/)
  assert.match(html, /<option value="editor" selected="">editor<\/option>/)
  assert.match(html, /role="combobox"[^>]*aria-required="true"/)
})

test('profile dropdowns render the controlled value instead of the default', () => {
  const html = render(SelectField, {
    label: 'Year', options: ['2026', '2027'], defaultValue: '2026', value: '2027', onChange() {},
  })
  assert.match(html, /<option value="2027" selected="">2027<\/option>/)
  assert.doesNotMatch(html, /<option value="2026" selected/)
})

test('existing saved values survive when they are missing from current options', () => {
  const html = render(SelectField, { label: 'Course', options: ['Engineering'], defaultValue: 'Arts' })
  assert.match(html, /<option value="Arts" selected="">Arts<\/option>/)
})

test('blank required fields remain blank instead of choosing the first option', () => {
  const html = render(SelectField, { label: 'Stage', options: ['School', 'University'], required: true })
  assert.match(html, /<option value="" disabled="" hidden="" selected="">/)
  assert.doesNotMatch(html, /<option value="School" selected/)
})

test('disabled dropdowns disable the displayed control and submitted field', () => {
  const html = render(SelectField, { label: 'Country', name: 'country', options: ['UAE'], disabled: true })
  assert.match(html, /<select[^>]*disabled=""/)
  assert.match(html, /<button[^>]*disabled=""/)
})

test('contributor dropdown retains its form field name', () => {
  const html = render(FloatingSelectField, { label: 'Year of Study', name: 'yearOfStudy', options: ['Year 1'] })
  assert.match(html, /<select[^>]*name="yearOfStudy"/)
})

test('date labels stay above native date text while regular text labels float', () => {
  const dateHtml = render(TextField, { label: 'Birthdate', type: 'date' })
  const textHtml = render(TextField, { label: 'Full Name' })
  assert.doesNotMatch(dateHtml, /peer-placeholder-shown:top-2.5/)
  assert.match(textHtml, /peer-placeholder-shown:top-2.5/)
})
