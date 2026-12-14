import { describe, it } from 'node:test'
import { strict as assert } from 'node:assert'
import { requiresAuthChallenge } from './auth-challenge'

describe('login challenge policy', () => {
  it('does not challenge password login', () => {
    assert.equal(requiresAuthChallenge('password-login'), false)
  })
  it('does not challenge one-time-code login', () => {
    assert.equal(requiresAuthChallenge('code-login'), false)
  })
  it('preserves the signup challenge', () => {
    assert.equal(requiresAuthChallenge('signup'), true)
  })
})