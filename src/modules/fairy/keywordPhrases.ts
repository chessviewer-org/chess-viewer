export const KEYWORD_PHRASES = {
  condition: {
    add: 'Add a condition',
    search: 'Search conditions…',
    added: 'Added conditions',
    edit: 'Edit conditions as Popeye text',
    list: 'Popeye conditions',
    none: 'No condition matches “{query}”.',
    lines: 'One condition per line with its parameters',
    done: 'Done editing conditions as text'
  },
  option: {
    add: 'Add an option',
    search: 'Search options…',
    added: 'Added options',
    edit: 'Edit options as Popeye text',
    list: 'Popeye options',
    none: 'No option matches “{query}”.',
    lines: 'One option per line with its parameters',
    done: 'Done editing options as text'
  }
} as const;

export type KeywordNoun = keyof typeof KEYWORD_PHRASES;
