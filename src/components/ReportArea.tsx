import { useMemo } from 'react'
import {
  Card,
  Statistic,
  Tag,
  Divider,
  Alert,
  Descriptions,
  Button,
} from '@arco-design/web-react'
import { IconExpand } from '@arco-design/web-react/icon'
import type { Dataset, DatasetStats } from '../types'
import { getDatasetColor } from '../types'
import { classifyClimate, computeStats } from '../utils/climate'

interface Props {
  datasets: Dataset[]
  onExpandReport: () => void
}

const MONTH_NAMES = [
  '1月', '2月', '3月', '4月', '5月', '6月',
  '7月', '8月', '9月', '10月', '11月', '12月',
]

/** 单个数据集的统计卡片行 */
function StatsRow({ ds, index }: { ds: Dataset; index: number }) {
  const stats = useMemo(() => computeStats(ds.months), [ds.months])
  const cr = useMemo(() => classifyClimate(ds.months), [ds.months])
  const color = getDatasetColor(index)

  if (stats.completeMonths < 12) return null

  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <span style={{ fontWeight: 600, fontSize: 14 }}>{ds.name}</span>
        {cr && (
          <Tag
            size="small"
            style={{
              background: color.bg,
              color: color.hex,
              borderColor: `${color.hex}40`,
              fontWeight: 500,
            }}
          >
            {cr.nameZh}
          </Tag>
        )}
      </div>

      {/* 四格统计数值 */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
          gap: 8,
          marginBottom: 12,
        }}
      >
        <Card bordered style={{ textAlign: 'center' }}>
          <Statistic
            value={stats.annualMeanTemp?.toFixed(1)}
            suffix="°C"
            extra="年均温"
            styleValue={{ color: color.hex, fontSize: 22, fontWeight: 700 }}
          />
        </Card>
        <Card bordered style={{ textAlign: 'center' }}>
          <Statistic
            value={stats.annualTotalPrecip?.toLocaleString()}
            suffix="mm"
            extra="年降水量"
            styleValue={{ fontSize: 22, fontWeight: 700 }}
          />
        </Card>
        <Card bordered style={{ textAlign: 'center' }}>
          <Statistic
            value={stats.hottestMonth?.temp.toFixed(1)}
            suffix="°C"
            extra={stats.hottestMonth ? `最热月 (${MONTH_NAMES[stats.hottestMonth.month]})` : '—'}
            styleValue={{ color: '#F53F3F', fontSize: 22, fontWeight: 700 }}
          />
        </Card>
        <Card bordered style={{ textAlign: 'center' }}>
          <Statistic
            value={stats.coldestMonth?.temp.toFixed(1)}
            suffix="°C"
            extra={stats.coldestMonth ? `最冷月 (${MONTH_NAMES[stats.coldestMonth.month]})` : '—'}
            styleValue={{ color: '#165DFF', fontSize: 22, fontWeight: 700 }}
          />
        </Card>
      </div>

      {/* 判断依据 */}
      {cr && (
        <Card
          bordered
          size="small"
          title="判断依据"
          style={{ marginBottom: 12 }}
          bodyStyle={{ padding: '10px 14px' }}
        >
          <div style={{ fontSize: 12, lineHeight: 1.9, color: 'var(--color-text-2)' }}>
            {cr.criteria.map((c, i) => (
              <div key={i}>• {c}</div>
            ))}
            <div style={{ marginTop: 4 }}>
              • Köppen 分类代码：<Tag size="small">{cr.koppenCode}</Tag>
            </div>
          </div>
        </Card>
      )}

      {/* 气候描述 + 植被 —— 横滚区域 */}
      <div style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-text-2)', marginBottom: 8 }}>
          气候描述与植被实景
        </div>
        <div className="h-scroll">
          <div className="h-scroll-card">
            <div style={{ fontSize: 11, fontWeight: 600, marginBottom: 8 }}>
              气候特征
            </div>
            <div style={{ fontSize: 12, lineHeight: 1.8, color: 'var(--color-text-2)' }}>
              {generateClimateDescription(cr, stats)}
            </div>
          </div>
          <div className="h-scroll-card">
            <div style={{ fontSize: 11, fontWeight: 600, marginBottom: 8 }}>
              植被与自然带
            </div>
            <div style={{ fontSize: 12, lineHeight: 1.8, color: 'var(--color-text-2)' }}>
              {generateVegetationDescription(cr)}
            </div>
          </div>
          {[1, 2].map((n) => (
            <div key={n} className="h-scroll-card">
              <div style={{ fontSize: 11, fontWeight: 600, marginBottom: 8 }}>
                实景参考 {n}
              </div>
              <div
                style={{
                  height: 160,
                  background: 'var(--color-fill-2)',
                  border: '1px dashed var(--color-fill-3)',
                  borderRadius: 4,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--color-text-4)',
                  fontSize: 12,
                }}
              >
                🖼 植被实景图片
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/** 生成气候特征描述 */
function generateClimateDescription(
  cr: ReturnType<typeof classifyClimate>,
  stats: DatasetStats,
): string {
  if (!cr || !stats.annualMeanTemp || !stats.annualTotalPrecip) return '数据不足'

  const parts = [
    `该地区属于${cr.nameZh}（${cr.koppenCode}），`,
    `年均温约 ${stats.annualMeanTemp.toFixed(1)}°C，`,
    `年降水量约 ${stats.annualTotalPrecip.toFixed(0)}mm。`,
  ]

  if (stats.hottestMonth && stats.coldestMonth) {
    const range = stats.hottestMonth.temp - stats.coldestMonth.temp
    parts.push(
      `气温年较差约 ${range.toFixed(1)}°C，` +
      `最热月${MONTH_NAMES[stats.hottestMonth.month]}均温 ${stats.hottestMonth.temp.toFixed(1)}°C，` +
      `最冷月${MONTH_NAMES[stats.coldestMonth.month]}均温 ${stats.coldestMonth.temp.toFixed(1)}°C。`
    )
  }

  return parts.join('')
}

/** 生成植被描述 */
function generateVegetationDescription(
  cr: ReturnType<typeof classifyClimate>,
): string {
  if (!cr) return '数据不足，无法推断。'

  const vegetationMap: Record<string, string> = {
    'tropical-rainforest': '热带雨林植被，群落结构复杂，分层明显（乔木层-灌木层-草本层），常见板根、茎花现象，物种多样性极高。自然带：热带雨林带。',
    'tropical-monsoon': '热带季雨林，干季部分落叶，群落结构较雨林简单。常见柚木、紫檀等珍贵树种。自然带：热带季雨林带。',
    'tropical-savanna': '热带稀树草原（萨瓦纳），以禾本科草本为主，散生乔木（猴面包树、金合欢等）。自然带：热带草原带。',
    'tropical-desert': '热带荒漠植被稀疏，以旱生灌木、仙人掌类植物为主，植物根系发达、叶片退化。自然带：热带荒漠带。',
    'subtropical-monsoon': '亚热带常绿阔叶林，以壳斗科、樟科为主，四季常绿，群落结构较热带雨林简单。自然带：亚热带常绿阔叶林带。',
    'mediterranean-csa': '亚热带常绿硬叶林，叶片革质、具蜡质层，适应夏季干热。常见油橄榄、栓皮栎等。自然带：亚热带常绿硬叶林带。',
    'mediterranean-csb': '亚热带常绿硬叶林（暖夏型），植被特征与热夏型相近，但群落更茂密。自然带：亚热带常绿硬叶林带。',
    'temperate-marine': '温带落叶阔叶林，全年温和湿润，以山毛榉、栎树为主，季相变化明显。自然带：温带落叶阔叶林带。',
    'temperate-continental-monsoon': '温带落叶阔叶林与针阔混交林，季相分明，以栎、桦、杨为主。自然带：温带落叶阔叶林带。',
    'temperate-continental': '温带草原与落叶阔叶林过渡带，降水较少处为温带草原。自然带：温带草原带/温带落叶阔叶林带。',
    'steppe': '温带草原，以针茅、羊草等禾本科植物为主，无乔木分布。自然带：温带草原带。',
    'temperate-desert': '温带荒漠，植被极稀疏，以耐旱灌木、半灌木为主（梭梭、沙拐枣等）。自然带：温带荒漠带。',
    'subarctic': '亚寒带针叶林（泰加林），以云杉、冷杉、落叶松为主，群落结构单一。自然带：亚寒带针叶林带。',
    'tundra': '苔原植被，以苔藓、地衣为主，偶见矮小灌木，无乔木生长。自然带：寒带苔原带。',
    'ice-cap': '冰原无植被覆盖，仅少数区域有藻类和地衣。自然带：寒带冰原带。',
    'highland': '高原山地植被呈垂直地带性分布，从山麓到山顶依次更替。基带取决于所在纬度与海拔。自然带：高山垂直带谱。',
  }

  return vegetationMap[cr.type] || `该气候类型的植被分布暂无详细资料。`
}

export default function ReportArea({ datasets, onExpandReport }: Props) {
  const completeDatasets = useMemo(
    () =>
      datasets.filter(
        (ds) => ds.months.filter((m) => m.temp !== null && m.precip !== null).length >= 12
      ),
    [datasets]
  )

  const hasData = completeDatasets.length > 0

  return (
    <div className="report-area">
      {/* 工具栏 */}
      <div className="report-toolbar">
        <span className="report-title">气候分析报告</span>
        <Button
          type="text"
          icon={<IconExpand />}
          size="small"
          onClick={onExpandReport}
          disabled={!hasData}
        >
          全屏展开
        </Button>
      </div>

      {/* 文档内容 */}
      <div className="report-doc">
        {!hasData ? (
          <div
            style={{
              textAlign: 'center',
              padding: 48,
              color: 'var(--color-text-4)',
            }}
          >
            <div style={{ fontSize: 32, marginBottom: 12 }}>📊</div>
            <div style={{ fontSize: 14, marginBottom: 6 }}>
              暂无分析报告
            </div>
            <div style={{ fontSize: 12 }}>
              请在左侧输入完整的气温与降水量数据（12 个月），
              <br />
              然后点击「生成分析报告」
            </div>
          </div>
        ) : (
          <>
            {/* 每个数据集的统计与判断 */}
            {completeDatasets.map((ds, i) => (
              <div key={ds.id} className="doc-section">
                <StatsRow ds={ds} index={datasets.indexOf(ds)} />
                {i < completeDatasets.length - 1 && <Divider />}
              </div>
            ))}

            {/* 多数据集对比表格 */}
            {completeDatasets.length > 1 && (
              <div className="doc-section">
                <Card
                  bordered
                  size="small"
                  title="多数据集对比"
                >
                  <div style={{ overflow: 'auto' }}>
                    <table
                      style={{
                        width: '100%',
                        borderCollapse: 'collapse',
                        fontSize: 12,
                      }}
                    >
                      <thead>
                        <tr style={{ background: 'var(--color-fill-2)' }}>
                          <th style={{ padding: '8px 12px', textAlign: 'left', borderBottom: '1px solid var(--color-fill-3)' }}>
                            指标
                          </th>
                          {completeDatasets.map((ds) => (
                            <th
                              key={ds.id}
                              style={{ padding: '8px 12px', textAlign: 'center', borderBottom: '1px solid var(--color-fill-3)' }}
                            >
                              {ds.name}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {(['年均温', '年降水量', '最热月', '最冷月', '气候类型'] as const).map((metric) => (
                          <tr key={metric}>
                            <td style={{ padding: '8px 12px', borderBottom: '1px solid var(--color-fill-3)', fontWeight: 500 }}>
                              {metric}
                            </td>
                            {completeDatasets.map((ds) => {
                              const stats = computeStats(ds.months)
                              const cr = classifyClimate(ds.months)
                              const color = getDatasetColor(datasets.indexOf(ds))

                              let value: string
                              switch (metric) {
                                case '年均温':
                                  value = stats.annualMeanTemp != null ? `${stats.annualMeanTemp.toFixed(1)}°C` : '—'
                                  break
                                case '年降水量':
                                  value = stats.annualTotalPrecip != null ? `${stats.annualTotalPrecip.toLocaleString()}mm` : '—'
                                  break
                                case '最热月':
                                  value = stats.hottestMonth
                                    ? `${MONTH_NAMES[stats.hottestMonth.month]} ${stats.hottestMonth.temp.toFixed(1)}°C`
                                    : '—'
                                  break
                                case '最冷月':
                                  value = stats.coldestMonth
                                    ? `${MONTH_NAMES[stats.coldestMonth.month]} ${stats.coldestMonth.temp.toFixed(1)}°C`
                                    : '—'
                                  break
                                case '气候类型':
                                  value = cr ? cr.nameZh : '待判断'
                                  break
                                default:
                                  value = '—'
                              }

                              return (
                                <td
                                  key={ds.id}
                                  style={{
                                    padding: '8px 12px',
                                    textAlign: 'center',
                                    borderBottom: '1px solid var(--color-fill-3)',
                                  }}
                                >
                                  {metric === '气候类型' && cr ? (
                                    <Tag
                                      size="small"
                                      style={{
                                        background: color.bg,
                                        color: color.hex,
                                        borderColor: `${color.hex}40`,
                                      }}
                                    >
                                      {value}
                                    </Tag>
                                  ) : (
                                    value
                                  )}
                                </td>
                              )
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </div>
            )}

            {/* 离线提示 */}
            <div className="doc-section">
              <Alert
                type="info"
                content="离线模式 — 报告基于本地气候分类算法生成。连接 LLM 可获取更详细的分析报告。"
                style={{ marginBottom: 12 }}
              />
              <Descriptions
                border
                size="small"
                column={2}
                data={[
                  { label: '分类标准', value: 'Köppen-Geiger 气候分类法' },
                  { label: '支持类型', value: '15 种主要气候类型' },
                  { label: '数据精度', value: '气温 0.1°C / 降水 1mm' },
                  { label: '生成方式', value: '本地模板推理' },
                ]}
              />
            </div>
          </>
        )}
      </div>
    </div>
  )
}
