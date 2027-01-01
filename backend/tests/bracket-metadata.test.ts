import assert from 'node:assert/strict'
import test from 'node:test'
import { normalizeBracketMetadata } from '../src/services/bracket-metadata.ts'

test('normalizes MCP round labels and match codes into display order', () => {
  assert.deepEqual(
    normalizeBracketMetadata({
      title: 'Quarterfinals #1',
      round: 'Playoffs',
      bracketSide: 'single_elim',
    }),
    {
      round: 'Quarterfinals',
      roundOrder: 2,
      bracketSide: 'single_elim',
      slotOrder: 0,
    }
  )

  assert.equal(
    normalizeBracketMetadata({
      title: 'Match 1',
      round: 'Playoffs',
      bracketRound: 'Semifinals',
    }).round,
    'Semifinals'
  )

  assert.deepEqual(
    normalizeBracketMetadata({
      title: 'QF2',
      bracketSide: 'upper',
      matchCode: 'UB-QF2',
    }),
    {
      round: 'Quarterfinals',
      roundOrder: 2,
      bracketSide: 'upper',
      slotOrder: 1,
    }
  )

  assert.deepEqual(
    normalizeBracketMetadata({
      title: 'Semifinals #5',
      stageName: 'Playoffs',
    }),
    {
      round: 'Semifinals',
      roundOrder: 3,
      bracketSide: 'single_elim',
      slotOrder: 4,
    }
  )
})

test('recognizes finals and lower-bracket rounds when metadata is inferred', () => {
  assert.deepEqual(
    normalizeBracketMetadata({ title: 'Grand Final #7' }),
    {
      round: 'Grand Final',
      roundOrder: 10,
      bracketSide: 'grand_final',
      slotOrder: 6,
    }
  )

  assert.deepEqual(
    normalizeBracketMetadata({ title: 'Match', matchCode: 'LB-R1-2' }),
    {
      round: 'Lower Round 1',
      roundOrder: 0,
      bracketSide: 'lower',
      slotOrder: 1,
    }
  )
})

test('honors explicit round and slot ordering', () => {
  assert.deepEqual(
    normalizeBracketMetadata({
      title: 'Upper Final',
      round: 'Championship',
      bracketSide: 'upper',
      roundOrder: 6,
      slotOrder: 0,
    }),
    {
      round: 'Championship',
      roundOrder: 6,
      bracketSide: 'upper',
      slotOrder: 0,
    }
  )
})

test('stage type takes precedence over conflicting bracket-side metadata', () => {
  assert.equal(
    normalizeBracketMetadata({
      stageType: 'group_stage',
      round: 'Upper Bracket Quarterfinals',
      bracketSide: 'upper',
    }).bracketSide,
    'group'
  )

  assert.equal(
    normalizeBracketMetadata({
      stageType: 'swiss',
      round: 'Upper Bracket Quarterfinals',
      bracketSide: 'upper',
    }).bracketSide,
    'swiss'
  )
})
