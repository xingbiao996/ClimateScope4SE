/**
 * LLM 适配器层
 * 统一 LLM 调用接口，支持多 Provider 切换、超时重试、错误降级
 *
 * 当前使用 DeepSeek API（OpenAI 兼容接口）
 * 替换 Provider 只需修改 getLLMConfig()
 */

import type { LLMSettings } from '../types'
import { SYSTEM_PROMPT, buildUserPrompt } from './prompts'
import { generateFallbackReport } from './fallbackGenerator'
import { validateReportOutput } from './reportSchema'
import type { LLMReportOutput } from './reportSchema'
import type { Dataset } from '../types'
import { computeStats, classifyClimate } from '../utils/climate'

/** DeepSeek 配置 */
const DEEPSEEK_CONFIG = {
  apiUrl: 'https://api.deepseek.com/v1/chat/completions',
  apiKey: 'sk-686951b963e54848993f7660cbdb7312',
  model: 'deepseek-chat',
}

const TIMEOUT_MS = 30000
const MAX_RETRIES = 1

interface LLMConfig {
  apiUrl: string
  apiKey: string
  model: string
}

/** 获取 LLM 配置：优先使用用户设置，否则使用内置 DeepSeek */
function getLLMConfig(settings: LLMSettings): LLMConfig {
  if (settings.apiKey && settings.apiUrl) {
    return {
      apiUrl: settings.apiUrl,
      apiKey: settings.apiKey,
      model: settings.model || 'deepseek-chat',
    }
  }
  return DEEPSEEK_CONFIG
}

/** 生成单数据集报告（LLM + 降级） */
export async function generateDatasetReport(
  ds: Dataset,
  settings: LLMSettings,
): Promise<{ data: LLMReportOutput; source: 'llm' | 'fallback' }> {
  const months = ds.months.map((m) => ({
    temp: m.temp ?? 0,
    precip: m.precip ?? 0,
  }))

  const stats = computeStats(ds.months)
  const cr = classifyClimate(ds.months)

  // 数据不足 → 直接降级
  if (!cr || stats.completeMonths < 12) {
    return {
      data: generateFallbackReport(ds.name, ds.months, stats, cr || {
        type: 'temperate-continental',
        nameZh: '数据不足',
        koppenCode: '—',
        criteria: ['数据不完整，无法准确分类'],
      }),
      source: 'fallback',
    }
  }

  try {
    const config = getLLMConfig(settings)
    const userPrompt = buildUserPrompt(ds.name, months, stats, cr)

    const llmData = await callLLM(config, userPrompt, MAX_RETRIES)
    if (llmData) {
      return { data: llmData, source: 'llm' }
    }
  } catch {
    // 静默降级
  }

  return {
    data: generateFallbackReport(ds.name, ds.months, stats, cr),
    source: 'fallback',
  }
}

/** 调用 LLM API，返回解析后的报告数据 */
async function callLLM(
  config: LLMConfig,
  userPrompt: string,
  retries: number,
): Promise<LLMReportOutput | null> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS)

    try {
      const resp = await fetch(config.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify({
          model: config.model,
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.3,
          max_tokens: 2048,
        }),
        signal: controller.signal,
      })

      if (!resp.ok) {
        const text = await resp.text().catch(() => '')
        console.warn(`[LLM] HTTP ${resp.status}: ${text.slice(0, 200)}`)
        if (resp.status === 429 || resp.status >= 500) {
          continue // retry on rate limit or server error
        }
        return null
      }

      const json = await resp.json()
      const content = json.choices?.[0]?.message?.content
      if (!content) {
        console.warn('[LLM] Empty response content')
        return null
      }

      // 解析 JSON（支持 markdown code block 包裹）
      const parsed = extractJSON(content)
      if (!parsed) {
        console.warn('[LLM] Failed to parse JSON from response')
        continue // retry with different temperature
      }

      if (!validateReportOutput(parsed)) {
        console.warn('[LLM] Response failed schema validation')
        continue
      }

      return parsed
    } catch (err: unknown) {
      const error = err as Error & { name?: string }
      if (error.name === 'AbortError') {
        console.warn('[LLM] Request timeout')
        continue
      }
      console.warn(`[LLM] Network error: ${error.message}`)
      if (attempt < retries) continue
      return null
    } finally {
      clearTimeout(timeoutId)
    }
  }

  return null
}

/** 从 LLM 响应中提取 JSON 对象 */
function extractJSON(text: string): unknown | null {
  // 尝试直接解析
  try {
    return JSON.parse(text)
  } catch { /* fall through */ }

  // 尝试提取 markdown code block 内容
  const codeBlockMatch = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/)
  if (codeBlockMatch) {
    try {
      return JSON.parse(codeBlockMatch[1])
    } catch { /* fall through */ }
  }

  // 尝试找到第一个 { 和最后一个 }
  const firstBrace = text.indexOf('{')
  const lastBrace = text.lastIndexOf('}')
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    try {
      return JSON.parse(text.slice(firstBrace, lastBrace + 1))
    } catch { /* fall through */ }
  }

  return null
}

/**
 * 批量生成所有数据集的报告
 * 支持并发控制，避免同时发出过多请求
 */
export async function generateAllReports(
  datasets: Dataset[],
  settings: LLMSettings,
): Promise<Map<string, { data: LLMReportOutput; source: 'llm' | 'fallback' }>> {
  const results = new Map<string, { data: LLMReportOutput; source: 'llm' | 'fallback' }>()

  // 逐个串行调用，控制 API 频率
  for (const ds of datasets) {
    const result = await generateDatasetReport(ds, settings)
    results.set(ds.id, result)
  }

  return results
}
