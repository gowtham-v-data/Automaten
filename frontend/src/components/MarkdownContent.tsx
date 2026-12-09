import React from 'react'

interface MarkdownContentProps {
  content: string
}

/**
 * Lightweight, safe Markdown renderer for AI chat and companion responses.
 * Supports headings, bold, italic, inline code, code blocks, lists, and tables.
 */
export default function MarkdownContent({ content }: MarkdownContentProps) {
  const normalized = content.replace(/<br\s*\/?>/gi, '\n')
  const blocks = parseBlocks(normalized)

  return (
    <div className="space-y-2 text-xs leading-relaxed text-chrome-text break-words">
      {blocks.map((block, idx) => {
        if (block.type === 'code') {
          return (
            <pre
              key={idx}
              className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 overflow-x-auto text-[11px] font-mono text-slate-100"
            >
              <code>{block.content}</code>
            </pre>
          )
        }

        if (block.type === 'heading') {
          const Tag = block.level === 1 ? 'h3' : block.level === 2 ? 'h4' : 'h5'
          return (
            <Tag key={idx} className="font-semibold text-emerald-700 pt-1">
              {renderInline(block.text)}
            </Tag>
          )
        }

        if (block.type === 'table') {
          return (
            <div key={idx} className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead className="bg-slate-50">
                  <tr>
                    {block.headers.map((h, hIdx) => (
                      <th
                        key={hIdx}
                        className="px-2.5 py-1.5 font-semibold text-emerald-800 border-b border-slate-200 whitespace-nowrap"
                      >
                        {renderInline(h)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="border-b border-slate-100 last:border-0">
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="px-2.5 py-1.5 align-top text-slate-800 min-w-[90px]">
                          {renderInline(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        }

        if (block.type === 'list') {
          const ListTag = block.ordered ? 'ol' : 'ul'
          return (
            <ListTag
              key={idx}
              className={
                block.ordered
                  ? 'list-decimal pl-4 space-y-1'
                  : 'list-disc pl-4 space-y-1'
              }
            >
              {block.items.map((item, iIdx) => (
                <li key={iIdx}>{renderInline(item)}</li>
              ))}
            </ListTag>
          )
        }

        return (
          <p key={idx} className="whitespace-pre-wrap">
            {renderInline(block.text)}
          </p>
        )
      })}
    </div>
  )
}

type Block =
  | { type: 'code'; content: string }
  | { type: 'heading'; level: number; text: string }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'paragraph'; text: string }

function parseBlocks(text: string): Block[] {
  const lines = text.split('\n')
  const blocks: Block[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]
    const trimmed = line.trim()

    if (!trimmed) {
      i++
      continue
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const codeLines: string[] = []
      i++
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i])
        i++
      }
      i++
      blocks.push({ type: 'code', content: codeLines.join('\n') })
      continue
    }

    // Heading
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/)
    if (headingMatch) {
      blocks.push({
        type: 'heading',
        level: headingMatch[1].length,
        text: headingMatch[2]
      })
      i++
      continue
    }

    // Markdown table
    if (
      trimmed.startsWith('|') &&
      i + 1 < lines.length &&
      /^\|?[\s:-]+\|/.test(lines[i + 1].trim())
    ) {
      const splitRow = (r: string) =>
        r
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim())

      const headers = splitRow(trimmed)
      i += 2
      const rows: string[][] = []
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(splitRow(lines[i]))
        i++
      }
      blocks.push({ type: 'table', headers, rows })
      continue
    }

    // Unordered or ordered list
    if (/^([-*•]|\d+\.)\s+/.test(trimmed)) {
      const ordered = /^\d+\.\s+/.test(trimmed)
      const items: string[] = []
      while (i < lines.length) {
        const cur = lines[i].trim()
        const m = cur.match(/^(?:[-*•]|\d+\.)\s+(.+)$/)
        if (!m) break
        items.push(m[1])
        i++
      }
      blocks.push({ type: 'list', ordered, items })
      continue
    }

    // Paragraph
    const paraLines: string[] = [line]
    i++
    while (i < lines.length) {
      const next = lines[i].trim()
      if (
        !next ||
        next.startsWith('```') ||
        /^#{1,4}\s+/.test(next) ||
        /^([-*•]|\d+\.)\s+/.test(next) ||
        (next.startsWith('|') && i + 1 < lines.length && /^\|?[\s:-]+\|/.test(lines[i + 1].trim()))
      ) {
        break
      }
      paraLines.push(lines[i])
      i++
    }
    blocks.push({ type: 'paragraph', text: paraLines.join('\n') })
  }

  return blocks
}

function renderInline(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = []
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*|\[([^\]]+)\]\((https?:\/\/[^)]+)\)|(https?:\/\/[^\s)]+))/g
  let lastIndex = 0
  let match: RegExpExecArray | null

  const openUrl = (url: string) => {
    if (typeof window !== 'undefined' && window.orbit?.tabs) {
      window.orbit.tabs.create(url).catch(console.error)
    }
  }

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index))
    }
    const token = match[0]
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={match.index} className="font-semibold text-slate-900">
          {token.slice(2, -2)}
        </strong>
      )
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={match.index}
          className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-mono text-[11px]"
        >
          {token.slice(1, -1)}
        </code>
      )
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(<em key={match.index}>{token.slice(1, -1)}</em>)
    } else if (match[2] && match[3]) {
      const targetUrl = match[3]
      parts.push(
        <button
          key={match.index}
          type="button"
          onClick={() => openUrl(targetUrl)}
          className="text-emerald-600 hover:text-emerald-700 underline text-left"
          title={targetUrl}
        >
          {match[2]}
        </button>
      )
    } else if (match[4]) {
      const targetUrl = match[4]
      parts.push(
        <button
          key={match.index}
          type="button"
          onClick={() => openUrl(targetUrl)}
          className="text-emerald-600 hover:text-emerald-700 underline text-left break-all"
          title={targetUrl}
        >
          {targetUrl}
        </button>
      )
    }
    lastIndex = regex.lastIndex
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex))
  }

  return parts
}
