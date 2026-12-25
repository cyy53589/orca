import { describe, expect, it } from 'vitest'
import { replaceReturnedDraftText } from '../../../../../../shared/native-chat/input/drafts/returned-draft-text'

describe('replaceReturnedDraftText', () => {
  it('replaces the rewound message and keeps a draft that was already typed', () => {
    expect(
      replaceReturnedDraftText('', 'Ship the parser.', 'Ship the parser.', 'Ship the lexer.')
    ).toBe('Ship the lexer.')
    expect(
      replaceReturnedDraftText(
        'Later note',
        'Later note\n\nShip the parser.',
        'Ship the parser.',
        'Ship the lexer.'
      )
    ).toBe('Later note\n\nShip the lexer.')
    expect(
      replaceReturnedDraftText(
        'Ship the parser.',
        'Ship the parser.',
        'Ship the parser.',
        'Ship the lexer.'
      )
    ).toBe('Ship the lexer.')
  })
})
