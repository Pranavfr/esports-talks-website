import assert from 'node:assert/strict'
import test from 'node:test'
import { AI_MCP_TOOLS } from '../src/services/ai-bridge.ts'

type JsonSchema = {
  enum?: string[]
  maxItems?: number
  properties?: Record<string, JsonSchema>
  items?: JsonSchema
  type?: string
}

function getToolProperties(name: string): Record<string, JsonSchema> {
  const tool = AI_MCP_TOOLS.find((candidate) => candidate.name === name)
  assert.ok(tool, `Expected MCP tool ${name}`)
  const schema = JSON.parse(JSON.stringify(tool.inputSchema)) as JsonSchema
  assert.ok(schema.properties, `Expected properties for MCP tool ${name}`)
  return schema.properties
}

test('organization MCP inputs expose backend fields and structured gallery items', () => {
  const properties = getToolProperties('upsert_org')

  for (const field of ['country', 'disbandedYear', 'websiteUrl', 'bio', 'aliases', 'gameIds']) {
    assert.ok(properties[field], `Expected upsert_org to expose ${field}`)
  }
  assert.equal(properties.galleryUrls?.items?.properties?.url?.type, 'string')
})

test('player MCP inputs align with backend birth-date and status fields', () => {
  const properties = getToolProperties('upsert_player')

  assert.ok(properties.dateOfBirth)
  assert.ok(properties.birthDate)
  assert.deepEqual(properties.status?.enum, ['active', 'benched', 'loaned', 'free_agent', 'retired'])
  assert.equal(properties.galleryUrls?.items?.properties?.url?.type, 'string')
  assert.equal(properties.bannerUrl, undefined)
})

test('creator and team gallery/source inputs match what the backend can store', () => {
  const creatorProperties = getToolProperties('upsert_creator')
  const teamProperties = getToolProperties('upsert_team')

  assert.equal(creatorProperties.galleryUrls?.items?.properties?.url?.type, 'string')
  assert.equal(creatorProperties.sourceUrls?.maxItems, 1)
  for (const field of ['galleryUrls', 'powerRating', 'totalEarningsInr', 'bio']) {
    assert.ok(teamProperties[field], `Expected upsert_team to expose ${field}`)
  }
})

test('single and bulk series MCP tools expose the same bracket-order fields', () => {
  const single = getToolProperties('record_series_match')
  const bulk = getToolProperties('bulk_record_series_matches')
  const bulkMatchProperties = bulk.matches?.items?.properties

  for (const field of ['round', 'roundOrder', 'slotOrder', 'bracketRound', 'matchCode']) {
    assert.ok(single[field], `Expected record_series_match to expose ${field}`)
    assert.ok(bulkMatchProperties?.[field], `Expected bulk_record_series_matches to expose ${field}`)
  }
  assert.deepEqual(single.bracketSide?.enum, [
    'upper',
    'lower',
    'grand_final',
    'group',
    'swiss',
    'play_in',
    'single_elim',
    'third_place',
  ])
})
