import assert from 'node:assert/strict'
import test from 'node:test'
import {
  getSharedSocialIdentities,
  getSocialIdentities,
} from '../src/services/social-identity.ts'

test('normalizes Twitter aliases and insignificant URL differences', () => {
  const identities = getSocialIdentities({
    x: 'https://www.Twitter.com/ExampleUser/?utm_source=profile',
  })

  assert.deepEqual(identities.map(({ normalizedAccount }) => normalizedAccount), [
    'x.com/exampleuser',
  ])
})

test('does not treat a YouTube video URL as a channel identity', () => {
  assert.deepEqual(
    getSocialIdentities({ youtube: 'https://youtube.com/watch?v=video123' }),
    []
  )
})

test('finds only exact platform/account overlaps', () => {
  const shared = getSharedSocialIdentities(
    { instagram: 'https://instagram.com/creator/' },
    { instagram: 'https://www.instagram.com/creator?utm_source=profile' }
  )

  assert.equal(shared.length, 1)
  assert.equal(shared[0].normalizedAccount, 'instagram.com/creator')
  assert.deepEqual(
    getSharedSocialIdentities(
      { instagram: 'https://instagram.com/creator' },
      { x: 'https://x.com/creator' }
    ),
    []
  )
})
