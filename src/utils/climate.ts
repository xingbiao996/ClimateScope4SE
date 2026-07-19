/**
 * 气候分类工具模块
 * 基于 Koppen-Geiger 气候分类法，适配中国中学地理 13 种气候类型
 */
import type { DatasetStats, ClimateResult, MonthlyData } from '../types'

/** 计算数据集统计指标 */
export function computeStats(months: MonthlyData[]): DatasetStats {
  const validMonths = months.filter(
    (m) => m.temp !== null && m.precip !== null && !isNaN(m.temp) && !isNaN(m.precip)
  )
  const completeMonths = validMonths.length

  if (completeMonths === 0) {
    return {
      annualMeanTemp: null,
      annualTotalPrecip: null,
      hottestMonth: null,
      coldestMonth: null,
      completeMonths: 0,
    }
  }

  // 年均温
  const sumTemp = validMonths.reduce((s, m) => s + m.temp!, 0)
  const annualMeanTemp = sumTemp / completeMonths

  // 年降水量（各月累加）
  const annualTotalPrecip = months.reduce(
    (s, m) => s + (m.precip ?? 0),
    0
  )

  // 最热月
  let hottestIdx = -1
  let hottestVal = -Infinity
  months.forEach((m, i) => {
    if (m.temp !== null && m.temp > hottestVal) {
      hottestVal = m.temp
      hottestIdx = i
    }
  })

  // 最冷月
  let coldestIdx = -1
  let coldestVal = Infinity
  months.forEach((m, i) => {
    if (m.temp !== null && m.temp < coldestVal) {
      coldestVal = m.temp
      coldestIdx = i
    }
  })

  return {
    annualMeanTemp: completeMonths >= 12 ? annualMeanTemp : null,
    annualTotalPrecip: completeMonths >= 12 ? annualTotalPrecip : null,
    hottestMonth:
      hottestIdx >= 0 ? { month: hottestIdx, temp: hottestVal } : null,
    coldestMonth:
      coldestIdx >= 0 ? { month: coldestIdx, temp: coldestVal } : null,
    completeMonths,
  }
}

/**
 * 基于 Koppen-Geiger 气候分类法推断气候类型
 * 需要完整 12 个月数据才能进行判断
 */
export function classifyClimate(months: MonthlyData[]): ClimateResult | null {
  const stats = computeStats(months)
  if (stats.completeMonths < 12) return null

  const precip = months.map((m) => m.precip!)

  const mat = stats.annualMeanTemp!
  const totP = stats.annualTotalPrecip!
  const hotTemp = stats.hottestMonth!.temp
  const coldTemp = stats.coldestMonth!.temp

  // 辅助：南北半球判断 —— 基于最热月出现时间
  const hottestMonthIdx = stats.hottestMonth!.month
  const isNorthern = hottestMonthIdx >= 4 && hottestMonthIdx <= 8 // 6-9月为北半球夏季

  // 夏季/冬季半年降水量
  let summerP = 0,
    winterP = 0
  if (isNorthern) {
    // 北半球：夏半年 4-9月，冬半年 10-3月
    for (let i = 0; i < 12; i++) {
      if (i >= 3 && i <= 8) summerP += precip[i]
      else winterP += precip[i]
    }
  } else {
    // 南半球：夏半年 10-3月，冬半年 4-9月
    for (let i = 0; i < 12; i++) {
      if (i >= 9 || i <= 2) summerP += precip[i]
      else winterP += precip[i]
    }
  }

  const criteria: string[] = []

  // ━━━ 干旱气候 B ━━━
  // 计算干旱阈值：年降水量 < 干燥阈值
  // 简化：70% 降水在冬季 → 干燥阈值 = 年平均温 × 20
  //       均匀降水 → 干燥阈值 = 年平均温 × 20 + 140
  //       70% 降水在夏季 → 干燥阈值 = 年平均温 × 20 + 280
  let dryThreshold: number
  if (summerP >= 0.7 * totP) {
    dryThreshold = mat * 20 + 280
  } else if (winterP >= 0.7 * totP) {
    dryThreshold = mat * 20
  } else {
    dryThreshold = mat * 20 + 140
  }

  if (totP < dryThreshold) {
    // 沙漠气候 vs 草原气候
    if (totP < dryThreshold / 2) {
      if (mat >= 18) {
        criteria.push(`年降水量 ${totP.toFixed(0)}mm < 干燥阈值一半，年均温≥18°C`)
        return {
          type: 'tropical-desert',
          nameZh: '热带沙漠气候',
          koppenCode: 'BWh',
          criteria,
        }
      }
      criteria.push(`年降水量 ${totP.toFixed(0)}mm < 干燥阈值一半，年均温<18°C`)
      return {
        type: 'temperate-desert',
        nameZh: '温带沙漠气候',
        koppenCode: 'BWk',
        criteria,
      }
    }
    // 草原气候
    criteria.push(`年降水量 ${totP.toFixed(0)}mm < 干燥阈值但 > 其一半`)
    return {
      type: 'steppe',
      nameZh: '温带草原气候',
      koppenCode: 'BSk',
      criteria,
    }
  }

  // ━━━ 热带气候 A（最冷月 ≥ 18°C）━━━
  if (coldTemp >= 18) {
    const driestMonthP = Math.min(...precip)

    // 热带雨林 Af：最干月降水 ≥ 60mm
    if (driestMonthP >= 60) {
      criteria.push(`最冷月均温 ${coldTemp.toFixed(1)}°C ≥ 18°C`)
      criteria.push(`最干月降水量 ${driestMonthP.toFixed(0)}mm ≥ 60mm`)
      criteria.push('全年高温多雨，无明显旱季')
      return {
        type: 'tropical-rainforest',
        nameZh: '热带雨林气候',
        koppenCode: 'Af',
        criteria,
      }
    }

    // 热带季风 Am：最干月降水 < 60mm 但 ≥ (100 - 年降水/25)
    const monsoonThreshold = 100 - totP / 25
    if (driestMonthP >= monsoonThreshold) {
      criteria.push(`最冷月均温 ${coldTemp.toFixed(1)}°C ≥ 18°C`)
      criteria.push(
        `最干月降水量 ${driestMonthP.toFixed(0)}mm ≥ ${monsoonThreshold.toFixed(0)}mm（季风阈值）`
      )
      criteria.push('有明显旱雨季之分')
      return {
        type: 'tropical-monsoon',
        nameZh: '热带季风气候',
        koppenCode: 'Am',
        criteria,
      }
    }

    // 热带草原 Aw
    criteria.push(`最冷月均温 ${coldTemp.toFixed(1)}°C ≥ 18°C`)
    criteria.push(
      `最干月降水量 ${driestMonthP.toFixed(0)}mm < ${monsoonThreshold.toFixed(0)}mm`
    )
    criteria.push('有明显干湿季之分')
    return {
      type: 'tropical-savanna',
      nameZh: '热带草原气候',
      koppenCode: 'Aw',
      criteria,
    }
  }

  // ━━━ 寒带气候 E（最热月 < 10°C）━━━
  if (hotTemp < 10) {
    if (hotTemp < 0) {
      criteria.push(`最热月均温 ${hotTemp.toFixed(1)}°C < 0°C`)
      return {
        type: 'ice-cap',
        nameZh: '冰原气候',
        koppenCode: 'EF',
        criteria,
      }
    }
    criteria.push(`最热月均温 ${hotTemp.toFixed(1)}°C < 10°C 且 > 0°C`)
    return {
      type: 'tundra',
      nameZh: '苔原气候',
      koppenCode: 'ET',
      criteria,
    }
  }

  // ━━━ 温暖带气候 C（最冷月在 0-18°C，最热月 > 10°C）━━━
  if (coldTemp > 0 && coldTemp < 18) {
    const driestSummerP = Math.min(
      ...precip.slice(3, 9) // 4-9月
    )
    const driestWinterP = Math.min(
      ...precip.slice(0, 3).concat(precip.slice(9, 12)) // 10-3月
    )

    // 地中海气候 Cs：夏季最干月降水 < 40mm，且 < 冬季最湿月的 1/3
    if (driestSummerP < 40 && driestSummerP < driestWinterP / 3) {
      if (hotTemp >= 22) {
        criteria.push(`最冷月均温 ${coldTemp.toFixed(1)}°C，夏季干燥，冬季多雨`)
        criteria.push(`夏季最干月降水 ${driestSummerP.toFixed(0)}mm < 40mm`)
        criteria.push(`最热月均温 ${hotTemp.toFixed(1)}°C ≥ 22°C（热夏型）`)
        return {
          type: 'mediterranean-csa',
          nameZh: '地中海气候（热夏型）',
          koppenCode: 'Csa',
          criteria,
        }
      }
      criteria.push(`最冷月均温 ${coldTemp.toFixed(1)}°C，夏季干燥，冬季多雨`)
      criteria.push(`夏季最干月降水 ${driestSummerP.toFixed(0)}mm < 40mm`)
      criteria.push(`最热月均温 ${hotTemp.toFixed(1)}°C < 22°C（暖夏型）`)
      return {
        type: 'mediterranean-csb',
        nameZh: '地中海气候（暖夏型）',
        koppenCode: 'Csb',
        criteria,
      }
    }

    // 判断降水均匀度
    const precipRatio = driestSummerP / (driestWinterP || 1)
    const minMonthlyPrecip = Math.min(...precip)

    // 亚热带湿润 Cf / 海洋性 Cf
    if (coldTemp >= 0 && precipRatio > 0.3 && minMonthlyPrecip >= 0) {
      if (hotTemp >= 22) {
        criteria.push(`最冷月均温 ${coldTemp.toFixed(1)}°C ∈ (0, 18)`)
        criteria.push(`最热月均温 ${hotTemp.toFixed(1)}°C ≥ 22°C，降水较均匀`)
        criteria.push('夏季高温多雨，冬季温和少雨')
        return {
          type: 'subtropical-monsoon',
          nameZh: '亚热带季风气候',
          koppenCode: 'Cfa',
          criteria,
        }
      }
      criteria.push(`最冷月均温 ${coldTemp.toFixed(1)}°C ∈ (0, 18)`)
      criteria.push(`最热月均温 ${hotTemp.toFixed(1)}°C < 22°C，全年降水均匀`)
      criteria.push('全年温和多雨')
      return {
        type: 'temperate-marine',
        nameZh: '温带海洋性气候',
        koppenCode: 'Cfb',
        criteria,
      }
    }

    // 其他亚热带/温带气候
    criteria.push(`最冷月均温 ${coldTemp.toFixed(1)}°C ∈ (0, 18)`)
    criteria.push(`最热月均温 ${hotTemp.toFixed(1)}°C ≥ 10°C`)
    return {
      type: 'subtropical-monsoon',
      nameZh: '亚热带季风气候',
      koppenCode: 'Cfa',
      criteria,
    }
  }

  // ━━━ 冷温带气候 D（最冷月 ≤ 0°C，最热月 > 10°C）━━━
  if (coldTemp <= 0 && hotTemp >= 10) {
    if (coldTemp <= -38) {
      criteria.push(`最冷月均温 ${coldTemp.toFixed(1)}°C ≤ -38°C`)
      criteria.push('冬季极寒，夏季短暂凉爽')
      return {
        type: 'subarctic',
        nameZh: '亚寒带针叶林气候',
        koppenCode: 'Dfd',
        criteria,
      }
    }

    if (hotTemp >= 22) {
      criteria.push(`最冷月均温 ${coldTemp.toFixed(1)}°C ≤ 0°C`)
      criteria.push(`最热月均温 ${hotTemp.toFixed(1)}°C ≥ 22°C`)
      criteria.push('夏季高温多雨，冬季寒冷干燥')
      return {
        type: 'temperate-continental-monsoon',
        nameZh: '温带季风气候',
        koppenCode: 'Dwa',
        criteria,
      }
    }

    criteria.push(`最冷月均温 ${coldTemp.toFixed(1)}°C ≤ 0°C`)
    criteria.push(`最热月均温 ${hotTemp.toFixed(1)}°C < 22°C`)
    criteria.push('冬冷夏热，降水较少')
    return {
      type: 'temperate-continental',
      nameZh: '温带大陆性气候',
      koppenCode: 'Dfb',
      criteria,
    }
  }

  // 高原山地气候 —— 通过极端温差或全年低温+地势推断
  // 实际应用中，高原山地气候高度依赖海拔数据
  // 这里使用日较差代理：若年较差大且降水分布不典型则标记为高原山地
  const annualRange = hotTemp - coldTemp
  if (annualRange > 15 && totP < 600 && mat < 10) {
    criteria.push(`气温年较差 ${annualRange.toFixed(1)}°C 大，年均温低，降水少`)
    criteria.push('符合高原山地气候特征')
    return {
      type: 'highland',
      nameZh: '高原山地气候',
      koppenCode: 'H',
      criteria,
    }
  }

  // 兜底：返回温带大陆性气候
  criteria.push(`最冷月均温 ${coldTemp.toFixed(1)}°C，最热月均温 ${hotTemp.toFixed(1)}°C`)
  return {
    type: 'temperate-continental',
    nameZh: '温带大陆性气候',
    koppenCode: 'Dfb',
    criteria,
  }
}

/** 13 种中学地理气候类型列表 */
export const CLIMATE_TYPES_ZH = [
  '热带雨林气候',
  '热带季风气候',
  '热带草原气候',
  '热带沙漠气候',
  '亚热带季风气候',
  '地中海气候',
  '温带海洋性气候',
  '温带季风气候',
  '温带大陆性气候',
  '温带草原气候',
  '温带沙漠气候',
  '亚寒带针叶林气候',
  '苔原气候',
  '冰原气候',
  '高原山地气候',
] as const
