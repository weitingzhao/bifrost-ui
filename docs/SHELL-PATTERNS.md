# Shell patterns

Colour, shape, controls and motion are in [VISUAL-LANGUAGE.md](VISUAL-LANGUAGE.md).

How an app frame built from the `data-frame` parts is measured and behaves. Source: Console shell spec of
2026-12-03, sections 2, 3, 5 and 8 (letter m_01M8ZQPQ90SJ9XYZ9D6M7TT4W2).

## Tokens

Defined on every `data-frame` part by `@bifrost/ui/styles/frame`, and inherited by what is inside it. An app sizes
what it puts in a frame with these names.

| Token | Value | What it measures |
|---|---|---|
| `--frame-head` | `46px` | The head row of the sidebar, the main part and a part beside it |
| `--frame-inset` | `16px` | Content's distance from a part's side edge |
| `--frame-row` | `36px` | A one-line sidebar row |
| `--frame-row-two` | `44px` | A two-line sidebar row |
| `--frame-row-gap` | `2px` | Between rows |
| `--frame-title-size` | `15px` | A head's title |
| `--frame-title-weight` | `650` | A head's title |
| `--frame-sub-size` | `12.5px` | A page's subtitle, muted |

The library's own sidebar head uses `--frame-head`. Its row heights are not yet these (desktop 28 one line, 36 two
lines; the Console sets 36 and 44 on its Crew rows): an app that wants the row measures sets them from the tokens.

## One head for every part (wide)

- Sidebar head, main part head and beside part head are one row: `--frame-head` high, title at
  `--frame-title-size` / `--frame-title-weight`.
- Content is inset `--frame-inset` from the part's edge, in pages shown beside as well.
- In main and beside parts content starts 54px below the pane's top.
- The main part's head is a fixed bar like a beside part's: the body scrolls below it, never under it, and no
  gradient or blur veils the scroll edge.
- The page's large h1 is visually hidden and kept for readers; its subtitle opens the page at `--frame-sub-size`,
  muted.

## Sidebar

- Stays put while the list scrolls: the head (scope title, search, fold), the search field, the view switch.
- Scrolls with the list: the list's actions, its legend, and the list, in its own scroller.
- The foot (account, environment status, inbox) stays put.
- Rows: `--frame-row` or `--frame-row-two`, `--frame-row-gap` apart. The row's more button has about 44px kept for it
  at the end and shows on hover; under a finger it is always there. A gauge in the row's `meter` slot gives way to it
  inside `data-frame="row-box"`.

## Undo, not confirm

- An action that can be put back asks nothing first. It acts and shows `UndoToast`: 5 seconds, Undo or ⌘Z, and Undo
  restores everything the action changed (resetting a layout restores tabs, splits and the sidebar).
- An action that cannot be put back is not covered by this pattern; it confirms with `ConfirmDialog`.
