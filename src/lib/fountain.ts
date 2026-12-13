export type FountainTokenType =
  | 'scene_heading'
  | 'action'
  | 'character'
  | 'parenthetical'
  | 'dialogue'
  | 'dual_dialogue_begin'
  | 'dual_dialogue_end'
  | 'dialogue_begin'
  | 'dialogue_end'
  | 'transition'
  | 'centered'
  | 'lyrics'
  | 'section'
  | 'synopsis'
  | 'note'
  | 'page_break';

export interface FountainToken {
  type: FountainTokenType;
  text: string;
  line: number;
  sceneNumber?: string;
  depth?: number;
  dual?: 'left' | 'right';
  isForced?: boolean;
}

export interface TitlePageEntry {
  key: string;
  value: string;
}

export interface SceneOutlineItem {
  id: string;
  type: 'scene' | 'section';
  text: string;
  sceneNumber?: string;
  line: number;
  depth?: number;
}

export interface ParsedScreenplay {
  titlePage: TitlePageEntry[];
  title: string;
  author: string;
  tokens: FountainToken[];
  outline: SceneOutlineItem[];
  characters: string[];
  stats: {
    scenes: number;
    words: number;
    estimatedPages: number;
    characters: number;
  };
}

// Turkish-aware uppercase helper
export function toUpperTR(input: string): string {
  return input.toLocaleUpperCase('tr-TR');
}

// Normalize Turkish/English title page key aliases
const TITLE_KEY_PATTERN =
  /^(Title|Credit|Author|Authors|Source|Draft date|Date|Contact|Notes|Copyright|Revision|Başlık|Yazar|Yazarlar|Tarih|Taslak tarihi|İletişim|Kaynak|Notlar|Telif)\s*:\s*(.*)$/i;

// Standard English + Turkish scene heading prefixes
const SCENE_HEADING_PREFIX =
  /^(?:INT\/EXT|I\/E|EXT\/INT|INT|EXT|EST|İÇ\/DIŞ|DIŞ\/İÇ|İÇ\.?\s*\/\s*DIŞ|DIŞ\.?\s*\/\s*İÇ|İÇ|DIŞ)(?:[.\s-]|$)/i;

// Scene number suffix like #1#, #12A#, #SC-4#
const SCENE_NUMBER_RE = /\s*#([^#]+)#\s*$/;

// Turkish uppercase letter class for detecting character names & transitions
const TR_UPPER_LETTERS = 'A-ZÇĞİÖŞÜ';
const TR_LOWER_LETTERS = 'a-zçğıöşü';

function isAllCapsTR(line: string): boolean {
  // Strip parenthetical extension like (D.S.), (V.O.), (O.S.), (DEVAM) and trailing ^
  const stripped = line
    .replace(/\^\s*$/, '')
    .replace(/\([^)]*\)/g, '')
    .trim();
  if (!stripped) return false;
  const hasLetter = new RegExp(`[${TR_UPPER_LETTERS}]`).test(stripped);
  if (!hasLetter) return false;
  const hasLower = new RegExp(`[${TR_LOWER_LETTERS}]`).test(stripped);
  return !hasLower;
}

function isTransitionLine(line: string): boolean {
  if (/^>\s*.+[^<]$/.test(line)) return true;
  if (/^>\s*[^<]+$/.test(line) && !line.endsWith('<')) return true;
  const trimmed = line.trim();
  if (!trimmed) return false;
  if (isAllCapsTR(trimmed)) {
    if (trimmed.endsWith(':')) return true;
    if (
      /^(FADE OUT\.?|FADE TO BLACK\.?|CUT TO BLACK\.?|THE END\.?|KARARIR\.?|SON\.?|AÇILIR\.?|FADE IN\.?)$/i.test(
        trimmed
      )
    ) {
      return true;
    }
  }
  return false;
}

function isCenteredLine(line: string): boolean {
  const trimmed = line.trim();
  return trimmed.startsWith('>') && trimmed.endsWith('<') && trimmed.length >= 2;
}

function isSceneHeading(raw: string, prevBlank: boolean): { match: boolean; forced: boolean } {
  const trimmed = raw.trim();
  if (!trimmed) return { match: false, forced: false };

  // Forced scene heading starting with a single dot (e.g. ".İÇ. - EV - SALON - GECE")
  if (trimmed.startsWith('.') && !trimmed.startsWith('..') && trimmed.length > 1) {
    return { match: true, forced: true };
  }

  // Standard scene heading (must follow blank line or be first line)
  if (prevBlank && SCENE_HEADING_PREFIX.test(trimmed)) {
    return { match: true, forced: false };
  }

  return { match: false, forced: false };
}

function stripBoneyard(source: string): string {
  // Preserve line counts when stripping /* ... */ boneyard blocks
  return source.replace(/\/\*[\s\S]*?\*\//g, (match) =>
    match.replace(/[^\n]/g, '')
  );
}

function extractTitlePage(lines: string[]): { entries: TitlePageEntry[]; startIndex: number } {
  const entries: TitlePageEntry[] = [];
  let i = 0;

  while (i < lines.length && lines[i].trim() === '') {
    i++;
  }

  if (i >= lines.length || !TITLE_KEY_PATTERN.test(lines[i])) {
    return { entries: [], startIndex: 0 };
  }

  let currentKey: string | null = null;
  let currentValues: string[] = [];

  const flush = () => {
    if (currentKey !== null) {
      entries.push({ key: currentKey, value: currentValues.join('\n').trim() });
      currentKey = null;
      currentValues = [];
    }
  };

  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === '') {
      flush();
      // Skip blank lines following title page
      while (i < lines.length && lines[i].trim() === '') {
        i++;
      }
      break;
    }

    const keyMatch = line.match(TITLE_KEY_PATTERN);
    if (keyMatch) {
      flush();
      currentKey = keyMatch[1].trim();
      if (keyMatch[2].trim()) {
        currentValues.push(keyMatch[2].trim());
      }
    } else if (/^\s+/.test(line) && currentKey !== null) {
      currentValues.push(line.trim());
    } else {
      // Not part of title page
      flush();
      break;
    }
    i++;
  }

  flush();
  return { entries, startIndex: i };
}

export function parseFountain(rawSource: string): ParsedScreenplay {
  const normalized = rawSource.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const cleanSource = stripBoneyard(normalized);
  const lines = cleanSource.split('\n');

  const { entries: titlePage, startIndex } = extractTitlePage(lines);

  const rawBlocks: FountainToken[] = [];
  const outline: SceneOutlineItem[] = [];
  const characterSet = new Set<string>();

  let i = startIndex;
  let sceneAutoCounter = 0;
  let wordCount = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();
    const prevBlank = i === startIndex || lines[i - 1].trim() === '';
    const lineNo = i + 1;

    // Empty line
    if (trimmed === '') {
      i++;
      continue;
    }

    // Page break: === (3 or more =)
    if (/^={3,}$/.test(trimmed)) {
      rawBlocks.push({ type: 'page_break', text: '', line: lineNo });
      i++;
      continue;
    }

    // Section: # Heading
    const sectionMatch = trimmed.match(/^(#{1,6})\s*(.+)$/);
    if (sectionMatch) {
      const depth = sectionMatch[1].length;
      const text = sectionMatch[2].trim();
      rawBlocks.push({ type: 'section', text, depth, line: lineNo });
      outline.push({
        id: `sec-${lineNo}`,
        type: 'section',
        text,
        depth,
        line: lineNo,
      });
      i++;
      continue;
    }

    // Synopsis: = Text
    if (trimmed.startsWith('=') && !trimmed.startsWith('==')) {
      rawBlocks.push({
        type: 'synopsis',
        text: trimmed.slice(1).trim(),
        line: lineNo,
      });
      i++;
      continue;
    }

    // Standalone Note: [[note]]
    if (/^\[\[([\s\S]*)\]\]$/.test(trimmed)) {
      rawBlocks.push({
        type: 'note',
        text: trimmed.slice(2, -2).trim(),
        line: lineNo,
      });
      i++;
      continue;
    }

    // Centered text: >text<
    if (isCenteredLine(trimmed)) {
      const text = trimmed.slice(1, -1).trim();
      rawBlocks.push({ type: 'centered', text, line: lineNo });
      wordCount += countWords(text);
      i++;
      continue;
    }

    // Forced Action: !text
    if (trimmed.startsWith('!')) {
      const actionLines: string[] = [trimmed.slice(1)];
      i++;
      while (i < lines.length && lines[i].trim() !== '') {
        actionLines.push(lines[i]);
        i++;
      }
      const text = actionLines.join('\n').trim();
      rawBlocks.push({ type: 'action', text, line: lineNo, isForced: true });
      wordCount += countWords(text);
      continue;
    }

    // Forced Transition: >TRANSITION (not ending with <)
    if (trimmed.startsWith('>') && !trimmed.endsWith('<')) {
      const text = trimmed.slice(1).trim();
      rawBlocks.push({ type: 'transition', text, line: lineNo, isForced: true });
      i++;
      continue;
    }

    // Scene Heading (forced `.İÇ. ...` or standard `İÇ. ...` / `INT. ...`)
    const headingCheck = isSceneHeading(trimmed, prevBlank);
    if (headingCheck.match) {
      let headingText = headingCheck.forced ? trimmed.slice(1).trim() : trimmed;
      let sceneNumber: string | undefined;

      const snMatch = headingText.match(SCENE_NUMBER_RE);
      if (snMatch) {
        sceneNumber = snMatch[1].trim();
        headingText = headingText.replace(SCENE_NUMBER_RE, '').trim();
      } else {
        sceneAutoCounter++;
        sceneNumber = String(sceneAutoCounter);
      }

      const upperHeading = toUpperTR(headingText);
      rawBlocks.push({
        type: 'scene_heading',
        text: upperHeading,
        sceneNumber,
        line: lineNo,
        isForced: headingCheck.forced,
      });
      outline.push({
        id: `sc-${lineNo}`,
        type: 'scene',
        text: upperHeading,
        sceneNumber,
        line: lineNo,
      });
      wordCount += countWords(upperHeading);
      i++;
      continue;
    }

    // Standard Transition (all caps ending with : or known transitions, preceded by blank line)
    const nextBlank = i + 1 >= lines.length || lines[i + 1].trim() === '';
    if (prevBlank && nextBlank && isTransitionLine(trimmed)) {
      rawBlocks.push({ type: 'transition', text: toUpperTR(trimmed), line: lineNo });
      i++;
      continue;
    }

    // Lyrics: ~line
    if (trimmed.startsWith('~')) {
      const lyricLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('~')) {
        lyricLines.push(lines[i].trim().slice(1).trim());
        i++;
      }
      const text = lyricLines.join('\n');
      rawBlocks.push({ type: 'lyrics', text, line: lineNo });
      wordCount += countWords(text);
      continue;
    }

    // Character + Dialogue block (forced `@KARAKTER` OR all-caps line followed by non-blank line)
    const isForcedCharacter = trimmed.startsWith('@');
    const hasNextLine = i + 1 < lines.length && lines[i + 1].trim() !== '';
    if (prevBlank && hasNextLine && (isForcedCharacter || isAllCapsTR(trimmed))) {
      let rawChar = isForcedCharacter ? trimmed.slice(1).trim() : trimmed;
      let isDual = false;
      if (/\^\s*$/.test(rawChar)) {
        isDual = true;
        rawChar = rawChar.replace(/\^\s*$/, '').trim();
      }
      const cleanCharName = toUpperTR(rawChar);
      const baseCharName = cleanCharName.replace(/\s*\([^)]*\)\s*/g, '').trim();
      if (baseCharName) {
        characterSet.add(baseCharName);
      }

      rawBlocks.push({
        type: 'dialogue_begin',
        text: '',
        line: lineNo,
        dual: isDual ? 'right' : undefined,
      });
      rawBlocks.push({
        type: 'character',
        text: cleanCharName,
        line: lineNo,
        isForced: isForcedCharacter,
      });
      wordCount += countWords(cleanCharName);
      i++;

      while (i < lines.length && lines[i].trim() !== '') {
        const dLine = lines[i];
        const dTrim = dLine.trim();
        const dLineNo = i + 1;

        if (dTrim.startsWith('(') && dTrim.endsWith(')')) {
          rawBlocks.push({
            type: 'parenthetical',
            text: dTrim,
            line: dLineNo,
          });
          wordCount += countWords(dTrim);
          i++;
        } else {
          // Accumulate consecutive dialogue lines
          const dlgLines: string[] = [];
          while (
            i < lines.length &&
            lines[i].trim() !== '' &&
            !(lines[i].trim().startsWith('(') && lines[i].trim().endsWith(')'))
          ) {
            dlgLines.push(lines[i].trim());
            i++;
          }
          const dlgText = dlgLines.join('\n');
          rawBlocks.push({
            type: 'dialogue',
            text: dlgText,
            line: dLineNo,
          });
          wordCount += countWords(dlgText);
        }
      }

      rawBlocks.push({ type: 'dialogue_end', text: '', line: i });
      continue;
    }

    // Default: Action paragraph (collect until blank line)
    const actionLines: string[] = [];
    while (i < lines.length && lines[i].trim() !== '') {
      actionLines.push(lines[i]);
      i++;
    }
    const actionText = actionLines.join('\n').trim();
    rawBlocks.push({
      type: 'action',
      text: actionText,
      line: lineNo,
    });
    wordCount += countWords(actionText);
  }

  // Post-process dual dialogue pairs (character with trailing ^ pairs with the immediately preceding dialogue block)
  const tokens: FountainToken[] = [];
  for (let t = 0; t < rawBlocks.length; t++) {
    const tok = rawBlocks[t];
    if (tok.type === 'dialogue_begin' && tok.dual === 'right') {
      // Find previous dialogue_end / dialogue_begin pair
      let prevBeginIdx = -1;
      for (let k = tokens.length - 1; k >= 0; k--) {
        if (tokens[k].type === 'dialogue_begin') {
          prevBeginIdx = k;
          break;
        }
        if (tokens[k].type !== 'dialogue_end' && tokens[k].type !== 'character' && tokens[k].type !== 'parenthetical' && tokens[k].type !== 'dialogue') {
          break;
        }
      }

      if (prevBeginIdx !== -1) {
        tokens[prevBeginIdx] = { ...tokens[prevBeginIdx], dual: 'left' };
        tokens.splice(prevBeginIdx, 0, {
          type: 'dual_dialogue_begin',
          text: '',
          line: tokens[prevBeginIdx].line,
        });
        // Push right dialogue block
        while (t < rawBlocks.length) {
          tokens.push(rawBlocks[t]);
          if (rawBlocks[t].type === 'dialogue_end') break;
          t++;
        }
        tokens.push({
          type: 'dual_dialogue_end',
          text: '',
          line: tok.line,
        });
        continue;
      }
    }
    tokens.push(tok);
  }

  // Extract display title and author
  const titleEntry = titlePage.find((e) => /^(title|başlık)$/i.test(e.key));
  const authorEntry = titlePage.find((e) => /^(author|authors|yazar|yazarlar)$/i.test(e.key));

  // Screenplay rule of thumb: ~180 words per page, plus minimum 1 page if non-empty
  const sceneCount = outline.filter((o) => o.type === 'scene').length;
  const pageBreakCount = tokens.filter((t) => t.type === 'page_break').length;
  const estimatedPages =
    wordCount === 0
      ? 0
      : Math.max(1, Math.ceil(wordCount / 180) + pageBreakCount);

  return {
    titlePage,
    title: titleEntry?.value.replace(/\*/g, '').replace(/\n/g, ' ').trim() || '',
    author: authorEntry?.value.replace(/\n/g, ', ').trim() || '',
    tokens,
    outline,
    characters: Array.from(characterSet).sort((a, b) => a.localeCompare(b, 'tr-TR')),
    stats: {
      scenes: sceneCount,
      words: wordCount,
      estimatedPages,
      characters: characterSet.size,
    },
  };
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

// Parse inline Fountain emphasis & inline notes into structured spans
export type InlineSpan =
  | { kind: 'text'; text: string }
  | { kind: 'bold'; text: string }
  | { kind: 'italic'; text: string }
  | { kind: 'bold_italic'; text: string }
  | { kind: 'underline'; text: string }
  | { kind: 'note'; text: string };

export function parseInline(text: string): InlineSpan[] {
  const spans: InlineSpan[] = [];
  const pattern =
    /(\[\[[\s\S]*?\]\]|\*\*\*[\s\S]+?\*\*\*|\*\*[\s\S]+?\*\*|\*[^*\n]+?\*|_[^_\n]+?_)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      spans.push({ kind: 'text', text: text.slice(lastIndex, match.index) });
    }
    const token = match[0];
    if (token.startsWith('[[')) {
      spans.push({ kind: 'note', text: token.slice(2, -2).trim() });
    } else if (token.startsWith('***')) {
      spans.push({ kind: 'bold_italic', text: token.slice(3, -3) });
    } else if (token.startsWith('**')) {
      spans.push({ kind: 'bold', text: token.slice(2, -2) });
    } else if (token.startsWith('*')) {
      spans.push({ kind: 'italic', text: token.slice(1, -1) });
    } else if (token.startsWith('_')) {
      spans.push({ kind: 'underline', text: token.slice(1, -1) });
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    spans.push({ kind: 'text', text: text.slice(lastIndex) });
  }

  return spans;
}
