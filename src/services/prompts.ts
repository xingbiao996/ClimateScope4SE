/**
 * LLM Prompt 模板
 * 独立文件，方便持续迭代优化 Prompt 质量
 */
import type { ClimateResult, DatasetStats } from '../types'

export const SYSTEM_PROMPT = `你是气候地理学教学专家，擅长将气候数据转化为结构化、可视化教学内容。
目标受众：中学地理师生。

## 输出规范
你必须输出严格的 JSON，Schema 如下：

{
  "climateInterpretation": {
    "summary": "一句话气候特征总结，≤30字",
    "causes": {
      "circulation": "大气环流成因，≤80字",
      "location": "海陆位置影响，≤60字",
      "topography": "地形因素，≤60字"
    },
    "seasonalFeatures": [
      {"season": "春", "temp": "温度特征", "precip": "降水特征"},
      {"season": "夏", "temp": "温度特征", "precip": "降水特征"},
      {"season": "秋", "temp": "温度特征", "precip": "降水特征"},
      {"season": "冬", "temp": "温度特征", "precip": "降水特征"}
    ],
    "climateImpact": [
      {"domain": "农业", "impact": "影响描述，≤50字", "icon": "agriculture"},
      {"domain": "建筑", "impact": "影响描述，≤50字", "icon": "building"},
      {"domain": "生活", "impact": "影响描述，≤50字", "icon": "daily-life"}
    ],
    "keyTerms": ["关键词1", "关键词2", "关键词3"]
  },
  "vegetation": {
    "naturalZone": "自然带名称",
    "vegetationType": "典型植被类型",
    "typicalSpecies": ["代表物种1", "代表物种2"],
    "soilType": "典型土壤类型",
    "ecosystemNote": "生态系统特征，≤80字"
  },
  "similarRegions": [
    {
      "city": "城市名",
      "country": "国家",
      "annualMeanTemp": 26.5,
      "annualPrecip": 2400,
      "similarityReason": "相似原因，≤40字",
      "differenceNote": "差异说明，≤40字"
    }
  ]
}

## 分析维度（参考 deep-research 方法论）
1. 先验知识：基于 Köppen 分类类型，检索该气候的标准特征
2. 数据交叉验证：将输入数据与标准特征对比，标注偏差
3. 成因推演：从全球大气环流格局出发，推导该站点的气候逻辑
4. 对比延伸：检索全球同气候类型代表站点，建立空间参照
5. 教育价值：将分析转化为教学要点和生活启示

## 约束
- 严格按 JSON Schema 输出，不要添加任何额外文本
- 所有数值引用必须基于输入数据
- similarRegions 输出 3 个代表城市，需注明相似点与差异点
- 使用中文，简洁专业`

const MONTH_NAMES = [
  '1月', '2月', '3月', '4月', '5月', '6月',
  '7月', '8月', '9月', '10月', '11月', '12月',
]

/** 构建 USER PROMPT */
export function buildUserPrompt(
  datasetName: string,
  months: { temp: number; precip: number }[],
  stats: DatasetStats,
  cr: ClimateResult,
): string {
  const tempRange = (stats.hottestMonth && stats.coldestMonth)
    ? (stats.hottestMonth.temp - stats.coldestMonth.temp).toFixed(1)
    : '—'

  const monthlyTable = months
    .map((m, i) => `| ${MONTH_NAMES[i]} | ${m.temp.toFixed(1)} | ${m.precip.toFixed(0)} |`)
    .join('\n')

  const criteriaText = cr.criteria.map((c) => `- ${c}`).join('\n')

  return `## 站点数据
- 站点名称：${datasetName}
- 气候分类：${cr.nameZh}（${cr.koppenCode}）
- 判断依据：
${criteriaText}

## 月度数据
| 月份 | 气温(°C) | 降水(mm) |
|------|----------|----------|
${monthlyTable}

## 统计指标
- 年均温：${stats.annualMeanTemp!.toFixed(1)}°C
- 年降水量：${stats.annualTotalPrecip!.toFixed(0)}mm
- 气温年较差：${tempRange}°C
- 最热月：${stats.hottestMonth ? `${MONTH_NAMES[stats.hottestMonth.month]}（${stats.hottestMonth.temp.toFixed(1)}°C）` : '—'}
- 最冷月：${stats.coldestMonth ? `${MONTH_NAMES[stats.coldestMonth.month]}（${stats.coldestMonth.temp.toFixed(1)}°C）` : '—'}

## 任务
请按 SYSTEM 中定义的 JSON Schema 输出结构化分析报告。
要求：
- summary 须体现该站点气候的最显著特征
- causes 三个维度均须展开，不可省略
- seasonalFeatures 基于实际月度数据描述，不可泛泛而谈
- similarRegions 输出 3 个全球同类型代表城市，需注明相似点与差异点
- 所有数值引用必须基于上述数据`
}
