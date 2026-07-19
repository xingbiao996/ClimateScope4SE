/** 单月气温与降水量数据 */
export interface MonthlyData {
  temp: number | null
  precip: number | null
}

/** 数据集 */
export interface Dataset {
  id: string
  name: string
  /** 推断出的气候类型，null 表示数据不足无法判断 */
  climateType: string | null
  /** 12 个月数据（索引 0 = 一月） */
  months: MonthlyData[]
}

/** 图表查看模式 */
export type ViewMode = 'compare' | 'overlay'

/** 数据集统计指标 */
export interface DatasetStats {
  annualMeanTemp: number | null
  annualTotalPrecip: number | null
  hottestMonth: { month: number; temp: number } | null
  coldestMonth: { month: number; temp: number } | null
  /** 完整填写的月份数 */
  completeMonths: number
}

/** 气候分类结果 */
export interface ClimateResult {
  type: string
  /** 中文名称 */
  nameZh: string
  /** 判断依据列表 */
  criteria: string[]
  /** Koppen 分类代码 */
  koppenCode: string
}

/** LLM 设置 */
export interface LLMSettings {
  apiUrl: string
  apiKey: string
  model: string
}

/** 数据集专用色板 */
export const DATASET_COLORS = [
  { hex: '#165DFF', bg: '#E8F3FF', name: 'arcoblue' },
  { hex: '#00B42A', bg: '#E8FFE8', name: 'green' },
  { hex: '#FF7D00', bg: '#FFF7E8', name: 'orange' },
  { hex: '#722ED1', bg: '#F5E8FF', name: 'purple' },
  { hex: '#0FC6C2', bg: '#E8FFFE', name: 'cyan' },
  { hex: '#F53F3F', bg: '#FFECE8', name: 'red' },
  { hex: '#7B61FF', bg: '#F0EDFF', name: 'violet' },
  { hex: '#14C9C9', bg: '#E8FFFF', name: 'teal' },
] as const

/** 获取数据集对应颜色 */
export function getDatasetColor(index: number): typeof DATASET_COLORS[number] {
  const safeIndex = ((index % DATASET_COLORS.length) + DATASET_COLORS.length) % DATASET_COLORS.length
  return DATASET_COLORS[safeIndex]
}
