import React from 'react';
import {
  FountainToken,
  ParsedScreenplay,
  parseInline,
} from '../lib/fountain';

interface ScreenplayPreviewProps {
  parsed: ParsedScreenplay;
  alignment: 'centered' | 'classic';
  showSceneNumbers: boolean;
  showNotes: boolean;
  showTitlePage: boolean;
  paperSize: 'a4' | 'letter';
  isPrintOnly?: boolean;
  isModalPreview?: boolean;
  printRootId?: string;
  onSceneClick?: (line: number) => void;
}

function renderInlineText(text: string, showNotes: boolean, isPrint: boolean): React.ReactNode {
  const spans = parseInline(text);
  return spans.map((span, idx) => {
    switch (span.kind) {
      case 'bold':
        return (
          <strong key={idx} className="font-bold">
            {span.text}
          </strong>
        );
      case 'italic':
        return (
          <em key={idx} className="italic">
            {span.text}
          </em>
        );
      case 'bold_italic':
        return (
          <strong key={idx} className="font-bold italic">
            {span.text}
          </strong>
        );
      case 'underline':
        return (
          <span key={idx} className="underline underline-offset-2">
            {span.text}
          </span>
        );
      case 'note':
        if (!showNotes || isPrint) return null;
        return (
          <span
            key={idx}
            className="mx-1 rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-sans text-amber-900 dark:bg-amber-900/40 dark:text-amber-200"
          >
            {span.text}
          </span>
        );
      default:
        return <React.Fragment key={idx}>{span.text}</React.Fragment>;
    }
  });
}

interface DialogueGroup {
  kind: 'single' | 'dual';
  left: FountainToken[];
  right?: FountainToken[];
  key: string;
}

type RenderNode =
  | { kind: 'token'; token: FountainToken; key: string }
  | DialogueGroup;

function groupTokens(tokens: FountainToken[]): RenderNode[] {
  const nodes: RenderNode[] = [];
  let i = 0;

  while (i < tokens.length) {
    const tok = tokens[i];

    if (tok.type === 'dual_dialogue_begin') {
      const left: FountainToken[] = [];
      const right: FountainToken[] = [];
      let side: 'left' | 'right' | null = null;
      i++;
      while (i < tokens.length && tokens[i].type !== 'dual_dialogue_end') {
        const inner = tokens[i];
        if (inner.type === 'dialogue_begin') {
          side = inner.dual || (left.length === 0 ? 'left' : 'right');
        } else if (inner.type === 'dialogue_end') {
          side = null;
        } else if (side === 'left') {
          left.push(inner);
        } else if (side === 'right') {
          right.push(inner);
        }
        i++;
      }
      nodes.push({
        kind: 'dual',
        left,
        right,
        key: `dual-${tok.line}-${i}`,
      });
      i++;
      continue;
    }

    if (tok.type === 'dialogue_begin') {
      const innerTokens: FountainToken[] = [];
      i++;
      while (i < tokens.length && tokens[i].type !== 'dialogue_end') {
        innerTokens.push(tokens[i]);
        i++;
      }
      nodes.push({
        kind: 'single',
        left: innerTokens,
        key: `dlg-${tok.line}-${i}`,
      });
      i++;
      continue;
    }

    nodes.push({ kind: 'token', token: tok, key: `tok-${tok.type}-${tok.line}-${i}` });
    i++;
  }

  return nodes;
}

export const ScreenplayPreview: React.FC<ScreenplayPreviewProps> = ({
  parsed,
  alignment,
  showSceneNumbers,
  showNotes,
  showTitlePage,
  paperSize,
  isPrintOnly = false,
  isModalPreview = false,
  printRootId,
  onSceneClick,
}) => {
  const nodes = groupTokens(parsed.tokens);
  const isCentered = alignment === 'centered';

  // Extract structured title page fields
  const titleVal = parsed.titlePage.find((e) => /^(title|başlık)$/i.test(e.key))?.value;
  const creditVal = parsed.titlePage.find((e) => /^credit$/i.test(e.key))?.value;
  const authorVal = parsed.titlePage.find((e) => /^(author|authors|yazar|yazarlar)$/i.test(e.key))?.value;
  const sourceVal = parsed.titlePage.find((e) => /^(source|kaynak)$/i.test(e.key))?.value;
  const draftVal = parsed.titlePage.find((e) => /^(draft date|date|tarih|taslak tarihi)$/i.test(e.key))?.value;
  const contactVal = parsed.titlePage.find((e) => /^(contact|iletişim)$/i.test(e.key))?.value;
  const copyrightVal = parsed.titlePage.find((e) => /^(copyright|telif)$/i.test(e.key))?.value;

  const hasTitlePage = showTitlePage && parsed.titlePage.length > 0;

  const renderDialogueBlock = (items: FountainToken[], isDualSide = false) => {
    return (
      <div
        className={
          isDualSide
            ? 'min-w-0 flex-1 print-avoid-break'
            : isCentered
              ? 'mx-auto my-4 w-full max-w-[44ch] text-center print-avoid-break'
              : 'my-4 w-full pl-[10%] pr-[10%] sm:pl-[20%] sm:pr-[16%] text-left print-avoid-break'
        }
      >
        {items.map((item, idx) => {
          if (item.type === 'character') {
            return (
              <div
                key={`c-${item.line}-${idx}`}
                className={
                  isDualSide
                    ? 'mb-0.5 text-center font-normal tracking-[0.02em]'
                    : isCentered
                      ? 'mb-0.5 text-center font-normal tracking-[0.02em]'
                      : 'mb-0.5 pl-[18%] font-normal tracking-[0.02em]'
                }
              >
                {item.text}
              </div>
            );
          }

          if (item.type === 'parenthetical') {
            return (
              <div
                key={`p-${item.line}-${idx}`}
                className={
                  isDualSide
                    ? 'my-0.5 text-center text-[0.94em] opacity-90'
                    : isCentered
                      ? 'my-0.5 text-center text-[0.94em] opacity-90'
                      : 'my-0.5 pl-[10%] text-[0.94em] opacity-90'
                }
              >
                {renderInlineText(item.text, showNotes, isPrintOnly)}
              </div>
            );
          }

          return (
            <div
              key={`d-${item.line}-${idx}`}
              className={
                isDualSide
                  ? 'whitespace-pre-wrap text-center leading-[1.35]'
                  : isCentered
                    ? 'whitespace-pre-wrap text-center leading-[1.35]'
                    : 'whitespace-pre-wrap text-left leading-[1.35]'
              }
            >
              {renderInlineText(item.text, showNotes, isPrintOnly)}
            </div>
          );
        })}
      </div>
    );
  };

  const isA4 = paperSize === 'a4';

  const screenSheetBase = isModalPreview
    ? `font-script relative mx-auto w-full bg-white text-black rounded-sm shadow-[0_2px_10px_rgba(0,0,0,0.08)] px-8 py-9 text-[11px] leading-[1.35]`
    : `font-script relative mx-auto w-full ${
        isA4
          ? 'max-w-[794px] sm:min-h-[1123px]'
          : 'max-w-[816px] sm:min-h-[1056px]'
      } bg-white dark:bg-[#282B31] text-[#141413] dark:text-[#ECEEF2] rounded-sm shadow-[0_1px_3px_rgba(0,0,0,0.06),0_12px_32px_rgba(0,0,0,0.05)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.25),0_10px_28px_rgba(0,0,0,0.2)] dark:border dark:border-[#363A42] px-6 py-10 sm:px-14 sm:py-14 md:pl-[1.35in] md:pr-[1in] md:py-[0.95in] text-[13.5px] sm:text-[15px] leading-[1.35] transition-colors`;

  const titlePageInner = (
    <>
      <div className="h-4" />

      <div className="my-auto text-center">
        {titleVal && (
          <h1 className="whitespace-pre-wrap text-[1.45em] font-bold uppercase tracking-[0.04em] underline underline-offset-4">
            {renderInlineText(titleVal, false, true)}
          </h1>
        )}
        {(creditVal || authorVal) && (
          <div className="mt-8 space-y-2 text-[1em]">
            {creditVal && <div>{creditVal}</div>}
            {authorVal && <div className="whitespace-pre-wrap font-normal">{authorVal}</div>}
          </div>
        )}
        {sourceVal && (
          <div className="mt-6 whitespace-pre-wrap text-[0.92em] opacity-85">
            {sourceVal}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-end justify-between gap-4 pt-12 text-[0.88em]">
        <div className="whitespace-pre-wrap text-left opacity-85">
          {contactVal || copyrightVal || ''}
        </div>
        <div className="whitespace-pre-wrap text-right opacity-85">
          {draftVal || ''}
        </div>
      </div>
    </>
  );

  const renderNode = (node: RenderNode) => {
    if (node.kind === 'dual') {
      return (
        <div
          key={node.key}
          className="my-5 grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-8 print-avoid-break"
        >
          {renderDialogueBlock(node.left, true)}
          {node.right && renderDialogueBlock(node.right, true)}
        </div>
      );
    }

    if (node.kind === 'single') {
      return (
        <React.Fragment key={node.key}>
          {renderDialogueBlock(node.left, false)}
        </React.Fragment>
      );
    }

    if (node.kind !== 'token') {
      return null;
    }

    const tok = node.token;

    switch (tok.type) {
      case 'scene_heading':
        return (
          <div
            key={node.key}
            id={!isPrintOnly && !isModalPreview ? `preview-line-${tok.line}` : undefined}
            onClick={
              !isPrintOnly && !isModalPreview && onSceneClick
                ? () => onSceneClick(tok.line)
                : undefined
            }
            className={`mt-7 first:mt-0 mb-3 flex items-baseline justify-between gap-4 font-bold uppercase tracking-[0.02em] print-heading-keep ${
              !isPrintOnly && !isModalPreview && onSceneClick
                ? 'cursor-pointer rounded-sm transition-colors hover:text-[#C83E2B]'
                : ''
            }`}
          >
            <span className="flex-1">{tok.text}</span>
            {showSceneNumbers && tok.sceneNumber && (
              <span
                className={
                  isPrintOnly || isModalPreview
                    ? 'shrink-0 text-[0.9em] font-bold tabular-nums'
                    : 'shrink-0 text-[0.82em] font-bold tabular-nums text-[#767670] dark:text-[#989EA8]'
                }
              >
                {tok.sceneNumber}
              </span>
            )}
          </div>
        );

      case 'action':
        return (
          <p
            key={node.key}
            className="my-3.5 whitespace-pre-wrap leading-[1.4] text-left"
          >
            {renderInlineText(tok.text, showNotes, isPrintOnly || isModalPreview)}
          </p>
        );

      case 'transition':
        return (
          <div
            key={node.key}
            className="my-5 text-right font-bold uppercase tracking-[0.02em] print-avoid-break"
          >
            {tok.text}
          </div>
        );

      case 'centered':
        return (
          <div
            key={node.key}
            className="my-5 whitespace-pre-wrap text-center font-normal"
          >
            {renderInlineText(tok.text, showNotes, isPrintOnly || isModalPreview)}
          </div>
        );

      case 'lyrics':
        return (
          <div
            key={node.key}
            className="my-4 whitespace-pre-wrap text-center italic leading-[1.45]"
          >
            {renderInlineText(tok.text, showNotes, isPrintOnly || isModalPreview)}
          </div>
        );

      case 'section':
        if (isPrintOnly || isModalPreview) return null;
        return (
          <div
            key={node.key}
            id={`preview-line-${tok.line}`}
            className="mt-8 first:mt-0 mb-2 border-b border-[#E4E4DF] dark:border-[#3A3E47] pb-1 font-sans text-xs font-semibold tracking-wide text-[#767670] dark:text-[#A2A7B0]"
          >
            {tok.text}
          </div>
        );

      case 'synopsis':
        if (isPrintOnly || isModalPreview || !showNotes) return null;
        return (
          <div
            key={node.key}
            className="my-2 font-sans text-xs italic text-[#767670] dark:text-[#A2A7B0]"
          >
            {tok.text}
          </div>
        );

      case 'note':
        if (isPrintOnly || isModalPreview || !showNotes) return null;
        return (
          <div
            key={node.key}
            className="my-3 rounded border border-amber-200 bg-amber-50 px-3 py-2 font-sans text-xs text-amber-900 dark:border-amber-700/40 dark:bg-amber-950/30 dark:text-amber-200"
          >
            {tok.text}
          </div>
        );

      case 'page_break':
        return isPrintOnly ? <div key={node.key} className="print-page-break" /> : null;

      default:
        return null;
    }
  };

  // Print-only layout (dedicated title page without page number, script pages numbered 1., 2., ...)
  if (isPrintOnly) {
    return (
      <div
        id={printRootId}
        className="font-script text-[12pt] leading-[1.25] text-black bg-white w-full"
      >
        {hasTitlePage && (
          <section
            className={`print-title-page flex ${
              isA4 ? 'min-h-[245mm]' : 'min-h-[228mm]'
            } flex-col justify-between py-[18mm] print-page-break`}
          >
            {titlePageInner}
          </section>
        )}
        <section>
          {nodes.length === 0 ? null : <div className="space-y-0">{nodes.map(renderNode)}</div>}
        </section>
      </div>
    );
  }

  // Split script nodes into pages on explicit Fountain page breaks (===)
  const scriptPages: RenderNode[][] = [[]];
  for (const node of nodes) {
    if (node.kind === 'token' && node.token.type === 'page_break') {
      scriptPages.push([]);
    } else {
      scriptPages[scriptPages.length - 1].push(node);
    }
  }

  // Screen & Modal Preview: Separate A4 sheet for Title Page + numbered A4 sheets for Script Body
  return (
    <div className={isModalPreview ? 'space-y-5' : 'space-y-8'}>
      {hasTitlePage && (
        <section
          className={`${screenSheetBase} flex flex-col justify-between ${
            isModalPreview
              ? isA4
                ? 'aspect-[210/297]'
                : 'aspect-[216/279]'
              : 'min-h-[540px] sm:min-h-[1123px]'
          }`}
        >
          <div className="flex flex-1 flex-col justify-between">{titlePageInner}</div>
        </section>
      )}

      {scriptPages.map((pageNodes, pageIdx) => {
        const pageNum = pageIdx + 1;
        return (
          <section
            key={`script-page-${pageNum}`}
            className={`${screenSheetBase} ${
              isModalPreview ? (isA4 ? 'min-h-[680px]' : 'min-h-[640px]') : ''
            }`}
          >
            {/* Top-right screenplay page number ("1.", "2.", ...) */}
            <div
              className={
                isModalPreview
                  ? 'mb-4 text-right text-[10.5px] tabular-nums text-black/80 select-none'
                  : 'mb-5 text-right text-[0.92em] tabular-nums text-[#4E4E4A] dark:text-[#B4B9C2] select-none'
              }
            >
              {pageNum}.
            </div>

            {pageNodes.length === 0 && scriptPages.length === 1 ? (
              <div className="py-24 text-center font-sans text-sm text-[#767670] dark:text-[#A2A7B0]">
                Yazmaya başladığınızda senaryo formatınız burada anında görünür.
              </div>
            ) : (
              <div className="space-y-0">{pageNodes.map(renderNode)}</div>
            )}
          </section>
        );
      })}
    </div>
  );
};
