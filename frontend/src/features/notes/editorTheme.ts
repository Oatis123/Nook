import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { EditorView } from '@codemirror/view'
import { tags } from '@lezer/highlight'

// Uses the app's v3 CSS variables directly so it tracks Carbon & Field without
// needing CodeMirror's own light/dark flag.
export const editorTheme = EditorView.theme({
  '&': {
    backgroundColor: 'var(--bg)',
    color: 'var(--text)',
    height: '100%',
    fontSize: '15px',
  },
  '.cm-content': {
    fontFamily: 'var(--font-code)',
    padding: '1rem 1.25rem',
    caretColor: 'var(--glacier)',
    maxWidth: '72ch',
    // Centered like the rendered note, so the text stays in place when switching modes.
    margin: '0 auto',
  },
  '.cm-scroller': {
    lineHeight: '1.7',
  },
  '&.cm-focused': {
    outline: 'none',
  },
  '.cm-gutters': {
    display: 'none',
  },
  '.cm-selectionBackground, &.cm-focused .cm-selectionBackground': {
    backgroundColor: 'var(--glacier-wash)',
  },
  '.cm-cursor': {
    borderLeftColor: 'var(--glacier)',
  },
  '.cm-placeholder': {
    color: 'var(--muted)',
  },
  // The [[link]] and #tag suggestions. Styled as a v3 hardware popover (.pop).
  '.cm-tooltip': {
    backgroundColor: 'var(--surface)',
    color: 'var(--text)',
    border: '1px solid var(--line-strong)',
    borderRadius: 'var(--r-md)',
    boxShadow: 'var(--shadow-pop)',
  },
  '.cm-tooltip.cm-tooltip-autocomplete > ul': {
    fontFamily: 'var(--font-ui)',
    fontSize: 'var(--text-sm)',
    maxHeight: '16rem',
    padding: '4px',
  },
  '.cm-tooltip.cm-tooltip-autocomplete > ul > li': {
    padding: '5px 10px',
    lineHeight: '1.5',
    borderRadius: 'var(--r-sm)',
  },
  // Suggestions share the glacier selection wash used in menus and the palette.
  '.cm-tooltip.cm-tooltip-autocomplete > ul > li[aria-selected]': {
    backgroundColor: 'var(--glacier-wash)',
    color: 'var(--glacier)',
  },
  '.cm-completionMatchedText': {
    textDecoration: 'none',
    fontWeight: '600',
  },
  '.cm-completionDetail': {
    color: 'var(--muted)',
    fontStyle: 'normal',
    marginLeft: '0.75em',
  },
  '.cm-completionIcon': {
    display: 'none',
  },
})

/** Markdown and fenced-code syntax colors mapped to oatis-style v3 code inks so they
 * follow Carbon & Field automatically. */
export const editorHighlighting = syntaxHighlighting(
  HighlightStyle.define([
    { tag: tags.heading, fontWeight: '700', color: 'var(--text)' },
    { tag: [tags.strong], fontWeight: '600' },
    { tag: [tags.emphasis], fontStyle: 'italic' },
    { tag: [tags.strikethrough], textDecoration: 'line-through' },
    { tag: [tags.link, tags.url], color: 'var(--glacier)' },
    { tag: [tags.monospace, tags.labelName], color: 'var(--code-bi)' },
    { tag: [tags.quote, tags.comment], color: 'var(--muted)', fontStyle: 'italic' },
    { tag: tags.keyword, color: 'var(--code-kw)' },
    { tag: tags.string, color: 'var(--code-str)' },
    { tag: [tags.number, tags.bool, tags.atom], color: 'var(--code-num)' },
    { tag: tags.function(tags.variableName), color: 'var(--code-fn)' },
    { tag: [tags.typeName, tags.className], color: 'var(--code-type)' },
    { tag: tags.propertyName, color: 'var(--code-prop)' },
    {
      tag: [tags.processingInstruction, tags.meta, tags.contentSeparator, tags.list],
      color: 'var(--muted)',
    },
  ]),
)
