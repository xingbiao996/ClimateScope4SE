/**
 * LLM 报告输出 Schema
 * 定义结构化 JSON 输出格式，前端按字段映射 Arco 组件
 */

export interface LLMReportOutput {
  climateInterpretation: ClimateInterpretation
  vegetation: VegetationInfo
  similarRegions: SimilarRegion[]
}

export interface ClimateInterpretation {
  /** 一句话气候特征总结，≤30字 */
  summary: string
  causes: {
    /** 大气环流成因，≤80字 */
    circulation: string
    /** 海陆位置影响，≤60字 */
    location: string
    /** 地形因素，≤60字 */
    topography: string
  }
  seasonalFeatures: SeasonalFeature[]
  climateImpact: ClimateImpactItem[]
  /** 关键词 */
  keyTerms: string[]
}

export interface SeasonalFeature {
  season: string
  temp: string
  precip: string
}

export interface ClimateImpactItem {
  /** 领域：农业/建筑/生活 */
  domain: string
  /** 影响描述，≤50字 */
  impact: string
  /** 语义图标名 */
  icon: string
}

export interface VegetationInfo {
  /** 自然带名称 */
  naturalZone: string
  /** 典型植被类型 */
  vegetationType: string
  /** 代表物种 */
  typicalSpecies: string[]
  /** 典型土壤类型 */
  soilType: string
  /** 生态系统特征，≤80字 */
  ecosystemNote: string
}

export interface SimilarRegion {
  city: string
  country: string
  annualMeanTemp: number
  annualPrecip: number
  /** 相似原因，≤40字 */
  similarityReason: string
  /** 差异说明，≤40字 */
  differenceNote: string
}

/** 校验 LLM 返回的 JSON 是否为有效 ReportOutput */
export function validateReportOutput(data: unknown): data is LLMReportOutput {
  if (!data || typeof data !== 'object') return false
  const d = data as Record<string, unknown>

  // climateInterpretation
  const ci = d.climateInterpretation as Record<string, unknown> | undefined
  if (!ci || typeof ci.summary !== 'string' || !Array.isArray(ci.keyTerms)) return false
  if (!ci.causes || typeof (ci.causes as Record<string, unknown>).circulation !== 'string') return false
  if (!Array.isArray(ci.seasonalFeatures)) return false
  if (!Array.isArray(ci.climateImpact)) return false

  // vegetation
  const veg = d.vegetation as Record<string, unknown> | undefined
  if (!veg || typeof veg.naturalZone !== 'string' || typeof veg.vegetationType !== 'string') return false
  if (!Array.isArray(veg.typicalSpecies)) return false

  // similarRegions
  if (!Array.isArray(d.similarRegions) || d.similarRegions.length === 0) return false
  const sr0 = d.similarRegions[0] as Record<string, unknown> | undefined
  if (!sr0 || typeof sr0.city !== 'string' || typeof sr0.country !== 'string') return false

  return true
}
