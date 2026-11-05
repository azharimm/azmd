import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import { Awareness } from 'y-protocols/awareness';
import * as syncProtocol from 'y-protocols/sync';
import * as awarenessProtocol from 'y-protocols/awareness';
import * as encoding from 'lib0/encoding';
import * as decoding from 'lib0/decoding';

import { Compartment, EditorState, StateField, StateEffect, RangeSet } from '@codemirror/state';
import { EditorView, keymap, lineNumbers, highlightActiveLine, Decoration, gutter, GutterMarker } from '@codemirror/view';
import { defaultKeymap, historyKeymap, indentWithTab } from '@codemirror/commands';
import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
import { syntaxHighlighting, HighlightStyle } from '@codemirror/language';
import { tags as t } from '@lezer/highlight';
import { yCollab, yUndoManagerKeymap } from 'y-codemirror.next';

export {
  Y,
  WebsocketProvider,
  Awareness,
  syncProtocol,
  awarenessProtocol,
  encoding,
  decoding,
  Compartment,
  EditorState,
  StateField,
  StateEffect,
  RangeSet,
  EditorView,
  Decoration,
  gutter,
  GutterMarker,
  keymap,
  lineNumbers,
  highlightActiveLine,
  defaultKeymap,
  historyKeymap,
  indentWithTab,
  markdown,
  markdownLanguage,
  syntaxHighlighting,
  HighlightStyle,
  t,
  yCollab,
  yUndoManagerKeymap,
};
