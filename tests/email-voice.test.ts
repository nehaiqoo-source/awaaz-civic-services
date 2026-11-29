// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { normalizeEmail } from '@/lib/fill/normalize'
import { questionFor } from '../overlay/i18n'
import { scanForm } from '../overlay/scan'

describe('spoken email addresses', () => {
  it.each([
    ['neha at gmail dot com', 'neha@gmail.com'],
    ['Neha@gmail.com.', 'neha@gmail.com'],
    ['my email is neha dot sharma at the rate gmail dot com', 'neha.sharma@gmail.com'],
    ['mera email hai neha at the rate gmail dot com', 'neha@gmail.com'],
    ['मेरा ईमेल है neha एट द रेट जीमेल डॉट कॉम', 'neha@gmail.com'],
    ['neha one two three at gmail dot com', 'neha123@gmail.com'],
    ['neha 123 attherate gmail.com', 'neha123@gmail.com'],
    ['neha at ji mail dot com', 'neha@gmail.com'],
    ['ankit underscore k at yahoo dot co dot in', 'ankit_k@yahoo.co.in'],
    ['N E H A at gmail dot com', 'neha@gmail.com'],
  ])('%s → %s', (spoken, expected) => {
    expect(normalizeEmail(spoken)).toBe(expected)
  })

  it.each(['neha', 'neha at gmail', 'at gmail dot com', 'hello there'])('rejects %s', (spoken) => {
    expect(normalizeEmail(spoken)).toBeNull()
  })
})

describe('email fields', () => {
  it('treats a plain text box labelled Email as an email field', () => {
    document.body.innerHTML = `
      <label for="a">Email ID</label><input id="a" type="text">
      <input name="user_email" type="text" placeholder="you@example.com">
      <label for="c">ईमेल</label><input id="c">
      <label for="d">Full name</label><input id="d">`
    expect(scanForm(document).fields.map((f) => f.type)).toEqual(['email', 'email', 'email', 'text'])
  })

  it('gives a spoken example of how to say an email', () => {
    const field = { id: 'f1', type: 'email' as const, label: 'Email' }
    expect(questionFor(field, 'hi-IN')).toContain('at the rate gmail dot com')
    expect(questionFor(field, 'en-IN')).toContain('neha at gmail dot com')
  })
})
