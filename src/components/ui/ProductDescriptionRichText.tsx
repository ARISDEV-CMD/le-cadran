import { Fragment, type ReactNode } from 'react'

import type { ProductDescriptionBlock, ProductDescriptionInlineNode } from '@/lib/product-format'
import { cn } from '@/lib/utils'

type ProductDescriptionRichTextProps = {
  blocks: ProductDescriptionBlock[]
  variant?: 'product' | 'admin'
  className?: string
  emptyState?: ReactNode
}

function renderInlineNodes(
  nodes: ProductDescriptionInlineNode[],
  variant: 'product' | 'admin',
  keyPrefix: string
): ReactNode {
  return nodes.map((node, index) => {
    const key = `${keyPrefix}-${index}`

    if (node.type === 'text') {
      return <Fragment key={key}>{node.text}</Fragment>
    }

    if (node.type === 'strong') {
      return (
        <strong
          key={key}
          className={cn(
            'font-semibold',
            variant === 'product' ? 'text-[#162241]' : 'text-white'
          )}
        >
          {renderInlineNodes(node.children, variant, `${key}-strong`)}
        </strong>
      )
    }

    if (node.type === 'em') {
      return (
        <em
          key={key}
          className={cn(
            'italic',
            variant === 'product' ? 'text-[#41506d]' : 'text-silver-100'
          )}
        >
          {renderInlineNodes(node.children, variant, `${key}-em`)}
        </em>
      )
    }

    if (node.type === 'del') {
      return (
        <del
          key={key}
          className={cn(
            'decoration-1',
            variant === 'product' ? 'text-[#8c98ae]' : 'text-silver-500'
          )}
        >
          {renderInlineNodes(node.children, variant, `${key}-del`)}
        </del>
      )
    }

    if (node.type === 'code') {
      return (
        <code
          key={key}
          className={cn(
            'rounded-md px-1.5 py-0.5 font-mono text-[0.92em]',
            variant === 'product'
              ? 'bg-[#eef3f8] text-[#0d1b3e]'
              : 'bg-dark-500 text-gold-300'
          )}
        >
          {node.text}
        </code>
      )
    }

    const opensNewTab = /^https?:\/\//i.test(node.href)

    return (
      <a
        key={key}
        href={node.href}
        target={opensNewTab ? '_blank' : undefined}
        rel={opensNewTab ? 'noreferrer' : undefined}
        className={cn(
          'font-medium underline underline-offset-4 transition-colors',
          variant === 'product'
            ? 'text-[#0f8f85] decoration-[#0f8f85]/35 hover:text-[#0d1b3e]'
            : 'text-gold-300 decoration-gold-500/45 hover:text-gold-200'
        )}
      >
        {renderInlineNodes(node.children, variant, `${key}-link`)}
      </a>
    )
  })
}

export default function ProductDescriptionRichText({
  blocks,
  variant = 'product',
  className,
  emptyState = null,
}: ProductDescriptionRichTextProps) {
  if (blocks.length === 0) {
    return <>{emptyState}</>
  }

  return (
    <div className={cn('space-y-3', className)}>
      {blocks.map((block, blockIndex) => {
        if (block.type === 'heading') {
          const headingClassName =
            block.level === 1
              ? 'text-lg font-semibold tracking-tight'
              : block.level === 2
                ? 'text-base font-semibold'
                : 'text-sm font-semibold uppercase tracking-[0.16em]'

          return (
            <p
              key={`description-heading-${blockIndex}`}
              className={cn(
                headingClassName,
                variant === 'product' ? 'text-[#0d1b3e]' : 'text-white'
              )}
            >
              {renderInlineNodes(block.children, variant, `heading-${blockIndex}`)}
            </p>
          )
        }

        if (block.type === 'quote') {
          return (
            <blockquote
              key={`description-quote-${blockIndex}`}
              className={cn(
                'rounded-2xl border-l-4 px-4 py-3 text-[13px] leading-7',
                variant === 'product'
                  ? 'border-[#24d5d1] bg-white/75 text-[#40516b]'
                  : 'border-gold-500/60 bg-dark-500/60 text-silver-200'
              )}
            >
              {renderInlineNodes(block.children, variant, `quote-${blockIndex}`)}
            </blockquote>
          )
        }

        if (block.type === 'list') {
          const listItems = block.richItems.map((item, itemIndex) => (
            <li
              key={`description-list-item-${blockIndex}-${itemIndex}`}
              className={cn(
                variant === 'product'
                  ? 'flex items-start gap-3 rounded-xl bg-white/70 px-3 py-2'
                  : 'pl-1 text-silver-200'
              )}
            >
              {variant === 'product' ? (
                block.ordered ? (
                  <span
                    aria-hidden="true"
                    className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#d9e2ef] bg-[#f7fafc] text-[10px] font-semibold text-[#0d1b3e]"
                  >
                    {(block.start ?? 1) + itemIndex}
                  </span>
                ) : (
                  <span
                    aria-hidden="true"
                    className="mt-1.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#d9e2ef] bg-[#f7fafc]"
                  >
                    <span className="h-2.5 w-2.5 rounded-full bg-gradient-to-br from-[#24d5d1] via-[#0f8f85] to-[#c9a84c]" />
                  </span>
                )
              ) : null}
              <span
                className={cn(
                  'flex-1 leading-7',
                  variant === 'product' ? 'text-[#526179]' : 'text-silver-200'
                )}
              >
                {renderInlineNodes(item, variant, `list-item-${blockIndex}-${itemIndex}`)}
              </span>
            </li>
          ))

          if (block.ordered) {
            return (
              <ol
                key={`description-list-${blockIndex}`}
                start={block.start ?? 1}
                className={cn(
                  'space-y-2.5',
                  variant === 'product' ? '' : 'list-decimal pl-5 marker:text-gold-500'
                )}
              >
                {listItems}
              </ol>
            )
          }

          return (
            <ul
              key={`description-list-${blockIndex}`}
              className={cn(
                'space-y-2.5',
                variant === 'product' ? '' : 'list-disc pl-5 marker:text-gold-500'
              )}
            >
              {listItems}
            </ul>
          )
        }

        return (
          <p
            key={`description-paragraph-${blockIndex}`}
            className={cn(
              'text-[14px] leading-7',
              variant === 'product' ? 'text-[#5f6d88]' : 'text-silver-200'
            )}
          >
            {renderInlineNodes(block.children, variant, `paragraph-${blockIndex}`)}
          </p>
        )
      })}
    </div>
  )
}
