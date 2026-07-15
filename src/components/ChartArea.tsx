import { useRef, useEffect } from 'react'
import * as echarts from 'echarts'
import { Card, Tag, Skeleton, Button } from '@arco-design/web-react'
import { IconExpand } from '@arco-design/web-react/icon'
import type { Dataset, ViewMode } from '../types'
import { getDatasetColor } from '../types'
import { classifyClimate } from '../utils/climate'

interface Props {
  datasets: Dataset[]
  viewMode: ViewMode
  chartWidth: number
  onExpandChart: (datasetId: string) => void
}

const MONTH_LABELS = [
  '1月', '2月', '3月', '4月', '5月', '6月',
  '7月', '8月', '9月', '10月', '11月', '12月',
]

/** 单个图表的 ECharts 配置 */
function buildChartOption(
  datasets: Dataset[],
  isOverlay: boolean,
): echarts.EChartsOption {
  const colors = datasets.map((_, i) => getDatasetColor(i).hex)

  const series: echarts.SeriesOption[] = []

  datasets.forEach((ds, dsIdx) => {
    const temps = ds.months.map((m) => m.temp)
    const precip = ds.months.map((m) => m.precip)
    const color = colors[dsIdx]

    // 降水量柱状图（左轴）
    series.push({
      name: `${ds.name}·降水量`,
      type: 'bar',
      data: precip,
      yAxisIndex: 0,
      color,
      barGap: isOverlay ? '30%' : '10%',
      itemStyle: { opacity: 0.6 },
      tooltip: {
        valueFormatter: (value) =>
          value != null ? `${value} mm` : '—',
      },
    })

    // 气温折线图（右轴）
    series.push({
      name: `${ds.name}·气温`,
      type: 'line',
      data: temps,
      yAxisIndex: 1,
      color,
      symbol: 'circle',
      symbolSize: 5,
      lineStyle: { width: 2 },
      tooltip: {
        valueFormatter: (value) =>
          value != null ? `${value} °C` : '—',
      },
    })
  })

  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'cross',
        crossStyle: { color: '#999' },
      },
      backgroundColor: 'rgba(255,255,255,0.95)',
      borderColor: '#E5E6EB',
      textStyle: { color: '#1D2129', fontSize: 12 },
    },
    legend: isOverlay
      ? {
          data: datasets.flatMap((ds) => [
            `${ds.name}·降水量`,
            `${ds.name}·气温`,
          ]),
          top: 0,
          textStyle: { fontSize: 11 },
        }
      : undefined,
    grid: {
      left: isOverlay ? '8%' : '12%',
      right: isOverlay ? '8%' : '12%',
      top: isOverlay ? 40 : 12,
      bottom: 28,
    },
    xAxis: {
      type: 'category',
      data: MONTH_LABELS,
      axisLabel: { fontSize: 10, color: '#86909C' },
      axisTick: { alignWithLabel: true },
    },
    yAxis: [
      {
        type: 'value',
        name: isOverlay ? '降水量 (mm)' : 'mm',
        nameTextStyle: { fontSize: 10, color: '#86909C' },
        axisLabel: { fontSize: 9, color: '#C9CDD4' },
        splitLine: { lineStyle: { color: '#F2F3F5', type: 'dashed' } },
      },
      {
        type: 'value',
        name: isOverlay ? '气温 (°C)' : '°C',
        nameTextStyle: { fontSize: 10, color: '#86909C' },
        axisLabel: { fontSize: 9, color: '#C9CDD4' },
        splitLine: { show: false },
      },
    ],
    series,
  }
}

/** 单个图表组件 — 可独立用于全屏展示 */
export function EChartInstance({
  datasets,
  isOverlay,
}: {
  datasets: Dataset[]
  isOverlay: boolean
}) {
  const chartRef = useRef<HTMLDivElement>(null)
  const instanceRef = useRef<echarts.ECharts | null>(null)

  useEffect(() => {
    if (!chartRef.current) return

    if (!instanceRef.current) {
      instanceRef.current = echarts.init(chartRef.current)
    }

    const option = buildChartOption(datasets, isOverlay)
    instanceRef.current.setOption(option, true)

    const handleResize = () => instanceRef.current?.resize()
    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
    }
  }, [datasets, isOverlay])

  // 尺寸变化时 resize
  useEffect(() => {
    instanceRef.current?.resize()
  })

  // 清理
  useEffect(() => {
    return () => {
      instanceRef.current?.dispose()
      instanceRef.current = null
    }
  }, [])

  return (
    <div
      ref={chartRef}
      style={{ width: '100%', height: '100%', minHeight: 150 }}
    />
  )
}

export default function ChartArea({
  datasets,
  viewMode,
  chartWidth,
  onExpandChart,
}: Props) {
  const isOverlay = viewMode === 'overlay'

  return (
    <>
      {isOverlay ? (
        /* ━━━ 叠加模式：单张全宽图表 ━━━ */
        <div className="chart-overlay">
          <Card
            bordered
            hoverable={false}
            style={{ height: '100%' }}
            bodyStyle={{ height: '100%', padding: 8 }}
            title={
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontWeight: 600, fontSize: 13 }}>
                  多数据集叠加对比
                </span>
                {datasets.map((ds, i) => {
                  const cr = classifyClimate(ds.months)
                  const color = getDatasetColor(i)
                  return (
                    <Tag
                      key={ds.id}
                      size="small"
                      style={
                        cr
                          ? { background: color.bg, color: color.hex, borderColor: `${color.hex}40` }
                          : { background: '#F2F3F5', color: '#86909C', border: '1px dashed #E5E6EB' }
                      }
                    >
                      {cr ? cr.nameZh : '待判断'}
                    </Tag>
                  )
                })}
              </div>
            }
            extra={
              <Button
                type="text"
                icon={<IconExpand />}
                size="small"
                onClick={() => datasets[0] && onExpandChart(datasets[0].id)}
              />
            }
          >
            {datasets.some((d) =>
              d.months.some((m) => m.temp !== null || m.precip !== null)
            ) ? (
              <EChartInstance datasets={datasets} isOverlay />
            ) : (
              <div
                style={{
                  height: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--color-text-4)',
                  fontSize: 13,
                }}
              >
                请先在左侧输入气温与降水量数据
              </div>
            )}
          </Card>
        </div>
      ) : (
        /* ━━━ 对比模式：横向滚动多张卡片 ━━━ */
        <div className="chart-scroll">
          {datasets.map((ds, i) => {
            const cr = classifyClimate(ds.months)
            const color = getDatasetColor(i)
            const filledMonths = ds.months.filter(
              (m) => m.temp !== null || m.precip !== null
            ).length
            const isIncomplete = filledMonths < 12

            return (
              <div
                key={ds.id}
                className="chart-card"
                style={{ width: chartWidth, minWidth: chartWidth }}
              >
                {/* 卡片头部：数据集名 + 气候 Tag */}
                <div className="chart-card-header">
                  <div className="header-left">
                    <span>{ds.name}</span>
                    <Tag
                      size="small"
                      style={
                        cr
                          ? {
                              background: color.bg,
                              color: color.hex,
                              borderColor: `${color.hex}40`,
                              fontWeight: 500,
                            }
                          : {
                              background: '#F2F3F5',
                              color: '#86909C',
                              border: '1px dashed #E5E6EB',
                            }
                      }
                    >
                      {cr ? cr.nameZh : '待判断'}
                    </Tag>
                    {isIncomplete && (
                      <Tag size="small" style={{ background: '#FFF7E8', color: '#FF7D00' }}>
                        {filledMonths}/12
                      </Tag>
                    )}
                  </div>
                  <Button
                    type="text"
                    icon={<IconExpand />}
                    size="mini"
                    onClick={() => onExpandChart(ds.id)}
                  />
                </div>

                {/* 卡片内容：图表或骨架屏 */}
                <div className="chart-card-body">
                  {isIncomplete && filledMonths === 0 ? (
                    <div style={{ padding: 16 }}>
                      <Skeleton
                        text={{ rows: 2 }}
                        image={{
                          shape: 'square',
                          style: { width: '100%', height: 100 },
                        }}
                        animation
                      />
                      <div
                        style={{
                          textAlign: 'center',
                          fontSize: 11,
                          color: 'var(--color-text-3)',
                          marginTop: 8,
                        }}
                      >
                        暂无数据 — 请在左侧输入
                      </div>
                    </div>
                  ) : isIncomplete ? (
                    <div style={{ padding: 16 }}>
                      <Skeleton
                        text={{ rows: 1 }}
                        image={{
                          shape: 'square',
                          style: { width: '100%', height: '70%' },
                        }}
                        animation
                      />
                      <div
                        style={{
                          textAlign: 'center',
                          fontSize: 11,
                          color: 'var(--color-warning-6)',
                          marginTop: 8,
                        }}
                      >
                        数据不完整 — 已填 {filledMonths}/12 月
                      </div>
                    </div>
                  ) : (
                    <EChartInstance datasets={[ds]} isOverlay={false} />
                  )}
                </div>
              </div>
            )
          })}

          {/* 添加数据集占位 */}
          <div
            style={{
              minWidth: 110,
              width: 110,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1.5px dashed var(--color-fill-3)',
              borderRadius: 6,
              fontSize: 12,
              color: 'var(--color-text-4)',
              flexShrink: 0,
              cursor: 'pointer',
            }}
          >
            + 添加
          </div>
        </div>
      )}
    </>
  )
}
