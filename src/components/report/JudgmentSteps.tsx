/**
 * 判断依据模块 — 将 Koppen 分类逻辑链可视化为 Steps 组件
 * 每个判定步骤清晰展示条件、数值和判定结果
 */
import { Steps, Tag, Typography } from '@arco-design/web-react'
import type { ClimateResult } from '../../types'

const { Text } = Typography

interface Props {
  cr: ClimateResult
  color?: string
}

export default function JudgmentSteps({ cr, color }: Props) {
  const current = cr.criteria.length + 1

  return (
    <Steps size="small" direction="vertical" current={current}>
      {cr.criteria.map((c, idx) => {
        const parts = parseCriteriaLine(c)
        return (
          <Steps.Step
            key={idx}
            title={
              <Text>
                {parts.map((p, j) => {
                  if (p.type === 'number') {
                    return (
                      <Tag key={j} size="small" color={color as any || 'arcoblue'}>
                        {p.text}
                      </Tag>
                    )
                  }
                  return <span key={j}>{p.text}</span>
                })}
              </Text>
            }
          />
        )
      })}
      <Steps.Step
        title={
          <Text>
            分类结果：
            <Tag size="small" color={color as any || 'arcoblue'}>
              {cr.koppenCode}
            </Tag>
            {' '}{cr.nameZh}
          </Text>
        }
        status="finish"
      />
    </Steps>
  )
}

interface Part {
  text: string
  type: 'text' | 'number'
}

/** 将判定语句拆分为普通文本和数值片段 */
function parseCriteriaLine(text: string): Part[] {
  const parts: Part[] = []
  const regex = /(\d+\.?\d*\s*(?:°C|mm|%)?|[><≥≤]=?\s*\d+\.?\d*\s*(?:°C|mm|%)?)/g
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ text: text.slice(lastIndex, match.index), type: 'text' })
    }
    parts.push({ text: match[0], type: 'number' })
    lastIndex = match.index + match[0].length
  }

  if (lastIndex < text.length) {
    parts.push({ text: text.slice(lastIndex), type: 'text' })
  }

  return parts.length > 0 ? parts : [{ text, type: 'text' }]
}
