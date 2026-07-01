import React from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * A lightweight, pure React Markdown parser and renderer.
 * Formats:
 * - Headings (### Title)
 * - Tables (| Header 1 | Header 2 |)
 * - Unordered lists (- Item)
 * - Ordered lists (1. Item)
 * - Paragraphs
 * - Inline styles: Bold (**text**), Italic (*text*), Code (`code`), Links ([text](url))
 */
export default function MarkdownRenderer({ text }) {
  if (!text) return null;
  const navigate = useNavigate();

  // Split text into lines
  const lines = text.split('\n');
  const elements = [];

  let currentTable = null;
  let currentList = null; // { type: 'ul' | 'ol', items: [] }
  let currentParagraph = [];

  const isSeparatorLine = (str) => {
    if (!str) return false;
    const trimmed = str.trim();
    return trimmed.includes('|') && /^\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)*\|?$/.test(trimmed);
  };

  const flushParagraph = () => {
    if (currentParagraph.length > 0) {
      const paraText = currentParagraph.join(' ');
      elements.push(
        <p key={`p-${elements.length}`} className="mb-3 text-gray-800 leading-relaxed text-[15px]">
          {renderInline(paraText)}
        </p>
      );
      currentParagraph = [];
    }
  };

  const flushTable = () => {
    if (currentTable) {
      elements.push(
        <div key={`table-wrapper-${elements.length}`} className="overflow-x-auto my-4 rounded-xl border border-gray-200 shadow-sm max-w-full">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                {currentTable.headers.map((h, i) => (
                  <th key={i} className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    {renderInline(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {currentTable.rows.map((row, ri) => (
                <tr key={ri} className="hover:bg-gray-50 transition-colors">
                  {row.map((cell, ci) => (
                    <td key={ci} className="px-4 py-2.5 text-gray-700 font-medium">
                      {renderInline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      currentTable = null;
    }
  };

  const flushList = () => {
    if (currentList) {
      const ListTag = currentList.type;
      const listClass = currentList.type === 'ol' 
        ? 'list-decimal pl-6 mb-3 space-y-1 text-gray-800 text-[15px]' 
        : 'list-disc pl-6 mb-3 space-y-1 text-gray-800 text-[15px]';
      elements.push(
        <ListTag key={`list-${elements.length}`} className={listClass}>
          {currentList.items.map((item, i) => (
            <li key={i}>{renderInline(item)}</li>
          ))}
        </ListTag>
      );
      currentList = null;
    }
  };

  const flushAll = () => {
    flushParagraph();
    flushTable();
    flushList();
  };

  // Inline formatting parser
  const renderInline = (inlineText) => {
    if (!inlineText) return null;

    // Split by inline code: `code`
    const codeParts = inlineText.split(/`([^`]+)`/g);
    return codeParts.map((part, index) => {
      // Odd indexes are inside backticks
      if (index % 2 === 1) {
        return (
          <code key={index} className="px-1.5 py-0.5 rounded bg-amber-50 font-mono text-[13px] text-amber-700 font-semibold border border-amber-200">
            {part}
          </code>
        );
      }

      // Even indexes are normal text, split by bold: **bold**
      const boldParts = part.split(/\*\*([^*]+)\*\*/g);
      return boldParts.map((bPart, bIndex) => {
        if (bIndex % 2 === 1) {
          return <strong key={`b-${bIndex}`} className="font-bold text-gray-900">{bPart}</strong>;
        }

        // Split by italic: *italic*
        const italicParts = bPart.split(/\*([^*]+)\*/g);
        return italicParts.map((iPart, iIndex) => {
          if (iIndex % 2 === 1) {
            return <em key={`i-${iIndex}`} className="italic text-gray-800">{iPart}</em>;
          }

          // Split by links: [anchor](url)
          const linkParts = iPart.split(/\[([^\]]+)\]\(([^)]+)\)/g);
          if (linkParts.length > 1) {
            const content = [];
            for (let l = 0; l < linkParts.length; l += 3) {
              content.push(linkParts[l]);
              if (l + 1 < linkParts.length) {
                const url = linkParts[l + 2];
                const anchorText = linkParts[l + 1];
                if (url.startsWith('/')) {
                  content.push(
                    <button
                      key={`link-${l}`}
                      onClick={() => navigate(url)}
                      className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-sm transition-all duration-150 text-xs inline-flex items-center gap-1 mx-1.5 my-1"
                    >
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 5l7 7-7 7M5 5l7 7-7 7" />
                      </svg>
                      {anchorText}
                    </button>
                  );
                } else {
                  content.push(
                    <a
                      key={`link-${l}`}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg shadow-sm transition-all duration-150 text-xs inline-flex items-center gap-1 mx-1.5 my-1 no-underline inline-flex hover:no-underline"
                    >
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                      </svg>
                      {anchorText}
                    </a>
                  );
                }
              }
            }
            return content;
          }

          return iPart;
        });
      });
    });
  };

  // Process line by line
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // 1. Table handling
    if (currentTable) {
      if (line.includes('|')) {
        // If it's a separator line, skip it
        if (/^\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)*\|?$/.test(line.trim())) {
          continue;
        }
        // Extract row cells
        let rowCells = line.split('|').map(s => s.trim());
        if (line.trim().startsWith('|')) rowCells.shift();
        if (line.trim().endsWith('|')) rowCells.pop();
        currentTable.rows.push(rowCells);
        continue;
      } else {
        flushTable();
      }
    }

    const nextLine = lines[i + 1];
    if (line.includes('|') && isSeparatorLine(nextLine)) {
      flushParagraph();
      flushList();
      let rowCells = line.split('|').map(s => s.trim());
      if (line.trim().startsWith('|')) rowCells.shift();
      if (line.trim().endsWith('|')) rowCells.pop();
      currentTable = { headers: rowCells, rows: [] };
      continue;
    }

    // 2. Heading handling
    const headingMatch = line.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      flushAll();
      const level = headingMatch[1].length;
      const content = headingMatch[2];
      const headingClasses = {
        1: 'text-2xl font-bold text-gray-900 mt-5 mb-3 border-b pb-2',
        2: 'text-xl font-bold text-gray-800 mt-4 mb-2 border-b pb-1',
        3: 'text-lg font-bold text-blue-700 mt-4 mb-2',
        4: 'text-base font-semibold text-gray-700 mt-3 mb-1.5',
        5: 'text-sm font-semibold text-gray-600 mt-2 mb-1',
        6: 'text-xs font-semibold text-gray-500 mt-2 mb-1'
      };
      const HeadingTag = `h${level}`;
      elements.push(
        <HeadingTag key={`h-${elements.length}`} className={headingClasses[level] || headingClasses[3]}>
          {renderInline(content)}
        </HeadingTag>
      );
      continue;
    }

    // 3. List handling (unordered)
    const bulletMatch = line.match(/^(\s*)[-\*\+]\s+(.*)$/);
    if (bulletMatch) {
      flushParagraph();
      flushTable();
      const content = bulletMatch[2];
      if (!currentList || currentList.type !== 'ul') {
        flushList();
        currentList = { type: 'ul', items: [content] };
      } else {
        currentList.items.push(content);
      }
      continue;
    }

    // 4. List handling (ordered)
    const numberMatch = line.match(/^(\s*)\d+\.\s+(.*)$/);
    if (numberMatch) {
      flushParagraph();
      flushTable();
      const content = numberMatch[2];
      if (!currentList || currentList.type !== 'ol') {
        flushList();
        currentList = { type: 'ol', items: [content] };
      } else {
        currentList.items.push(content);
      }
      continue;
    }

    // 5. Blank line handles paragraph breaks
    if (line.trim() === '') {
      flushAll();
      continue;
    }

    // 6. Regular paragraph lines
    flushTable();
    flushList();
    currentParagraph.push(line);
  }

  // Final flush of any active blocks
  flushAll();

  return <div className="space-y-2">{elements}</div>;
}
