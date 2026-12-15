import {
  Bullets,
  type DocRow,
  type DocSection,
  DocTable,
  PageLink,
  Term
} from './DocsParts';

const STATUSES: readonly DocRow[] = [
  { id: 'fresh', cells: ['Fresh', 'Used in the last 7 days'] },
  { id: 'aging', cells: ['Aging', 'Last used 7 to under 30 days ago'] },
  { id: 'stale', cells: ['Stale', 'Not used for 30 days or more'] },
  {
    id: 'archived',
    cells: [
      'Archived',
      'Eligible positions unused for 90 days move to Archive automatically'
    ]
  }
];

export const historySection: DocSection = {
  intro: (
    <>
      ChessViewer remembers the positions you work with.{' '}
      <PageLink href="/fen-history">History</PageLink> lets you find, reload and
      organise them.
    </>
  ),
  topics: [
    {
      id: 'lists',
      title: 'Lists',
      body: (
        <>
          <Bullets>
            <li>
              <Term>Active</Term> holds your recent positions, newest first,
              with no fixed limit. They are stored in this browser's IndexedDB.
            </li>
            <li>
              <Term>Favorites</Term> holds positions you starred with Save or
              the star on a card. Favourites are never archived or trimmed.
            </li>
            <li>
              <Term>Archive</Term> keeps older positions out of the way.
              Reactivate one to bring it back to Active. Nothing is removed from
              it unless you delete it yourself.
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'status',
      title: 'Status',
      body: (
        <>
          <DocTable head={['Badge', 'Meaning']} rows={STATUSES} />
        </>
      )
    },
    {
      id: 'autosave-and-duplicates',
      title: 'Autosave and duplicates',
      body: (
        <>
          <Bullets>
            <li>
              While you edit, one <Term>Draft</Term> card per editing session is
              updated in place a few seconds after your last change. Thirty
              edits never create thirty cards.
            </li>
            <li>
              Saving a position that is already in History updates that card
              instead of adding a copy. Two positions count as the same when
              pieces, side to move, castling and en passant match; move counters
              are ignored. Popeye problems also compare stipulation, conditions
              and options.
            </li>
            <li>
              Pressing <Term>Save</Term>, starring a card or adding a title or
              note turns a draft into a permanent card that autosave never
              overwrites.
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'drafts-versus-move-tree',
      title: 'Drafts, permanent cards and the move tree',
      body: (
        <>
          <p>
            A working draft follows repeated edits in the same session. A
            deliberate save or an edited title, note or tag turns it into a
            reusable card. Later edits can create another draft without
            replacing that card. Reopening a card starts from its position,
            without reconstructing the original analysis tree.
          </p>
          <p>
            Keep both if you need both: save the position in History, and export
            the Stockfish analysis as PGN or the Popeye result as text from the
            analysis panel.
          </p>
        </>
      )
    },
    {
      id: 'find-a-position',
      title: 'Find a position',
      body: (
        <>
          <Bullets>
            <li>
              Filter by <Term>status</Term>, <Term>type</Term>, <Term>tag</Term>
              , by <Term>source</Term> (Manual Input, Export, Drag &amp; Drop)
              and by a <Term>From</Term> / <Term>To</Term> date range. Sort by
              recent activity, creation date or title.
            </li>
            <li>
              <Term>Search</Term> matches the FEN, your title, notes and tags,
              and the author, title, stipulation and conditions of Popeye
              problems.
            </li>
            <li>
              <Term>Load</Term> opens the position in the editor; standard
              positions open on Standard and fairy positions on Fairy chess.
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'card-actions',
      title: 'Load, copy, tag and select positions',
      body: (
        <>
          <Bullets>
            <li>
              <Term>Load</Term> opens an active card in the corresponding
              editor. Use the copy icon for its underlying FEN or Popeye
              notation. The pencil edits a card’s title, notes and tags; limits
              are 120 characters for a title, 4,000 for notes and 16 tags of up
              to 32 characters each.
            </li>
            <li>
              <Term>Archive</Term> hides a card from the active list. In
              Archive, use <Term>Reactivate</Term> to bring it back or{' '}
              <Term>Delete</Term> to remove it from normal use. Deleting is
              separate from un-starring a favorite.
            </li>
            <li>
              Use the card checkboxes to act on a group. Available commands
              depend on the current list. Export selected cards for a small
              transfer, or export the full history for a backup.
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'details-for-composers',
      title: 'Details for composers',
      body: (
        <>
          <Bullets>
            <li>
              Every card shows its type, piece count and, for Popeye problems,
              the author, title, stipulation and conditions.
            </li>
            <li>
              Use the pencil to add your own <Term>title</Term>,{' '}
              <Term>notes</Term> and <Term>tags</Term>, such as tourney names,
              ideas or version remarks.
            </li>
            <li>
              Select cards to favorite, archive, reactivate or export them in
              one step. <Term>Export</Term> saves a JSON file and{' '}
              <Term>Import</Term> merges it back without overwriting existing
              positions.
            </li>
          </Bullets>
        </>
      )
    },
    {
      id: 'sync-between-devices',
      title: 'Sync between devices',
      body: (
        <>
          <Bullets>
            <li>
              When you are signed in, every card syncs on its own. Changes to
              different fields on different devices, such as a title on one and
              tags on another, are combined.
            </li>
            <li>
              If the same field changes on two devices before they sync, every
              device settles on the same version and the other one is kept on
              the card. A <Term>Conflict</Term> badge lets you use it, keep a
              different position as its own card, or dismiss it.
            </li>
            <li>
              Archive and deletion state are tracked in sync so a stale offline
              copy does not simply resurrect a removed card. Use Archive when
              you want to be able to reactivate a position later.
            </li>
          </Bullets>
        </>
      )
    }
  ]
};
