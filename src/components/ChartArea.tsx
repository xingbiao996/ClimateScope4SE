import { useRef, useEffect, useMemo } from 'react'
import * as echarts from 'echarts'
import { Card, Tag, Skeleton, Button, Empty, Statistic, Grid, Space, Typography } from '@arco-design/web-react'
import { IconExpand } from '@arco-design/web-react/icon'
import type { Dataset, DatasetStats, ViewMode } from '../types'
import { getDatasetColor } from '../types'
import { classifyClimate, computeStats } from '../utils/climate'

interface Props {
  datasets: Dataset[]
  viewMode: ViewMode
  chartWidth: number
  onExpandChart: (datasetId: string) => void
}

const { Row, Col } = Grid
const { Text } = Typography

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
          crossStyle: { color: 'var(--color-text-3)' },
        },
        backgroundColor: 'var(--color-bg-2)',
        borderColor: 'var(--color-border-2)',
        textStyle: { color: 'var(--color-text-1)', fontSize: 12 },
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
      axisLabel: { fontSize: 10, color: 'var(--color-text-3)' },
      axisTick: { alignWithLabel: true },
    },
    yAxis: [
      {
        type: 'value',
        name: isOverlay ? '降水量 (mm)' : 'mm',
        nameTextStyle: { fontSize: 10, color: 'var(--color-text-3)' },
        axisLabel: { fontSize: 9, color: 'var(--color-text-4)' },
        splitLine: { lineStyle: { color: 'var(--color-fill-2)', type: 'dashed' } },
      },
      {
        type: 'value',
        name: isOverlay ? '气温 (°C)' : '°C',
        nameTextStyle: { fontSize: 10, color: 'var(--color-text-3)' },
        axisLabel: { fontSize: 9, color: 'var(--color-text-4)' },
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

  return <div ref={chartRef} className="echart-instance" />
}

/** 单数据集气候统计（Card.Meta 描述区使用） */
function DatasetStatsMeta({ stats }: { stats: DatasetStats }) {
  const tempRange =
    stats.hottestMonth && stats.coldestMonth
      ? stats.hottestMonth.temp - stats.coldestMonth.temp
      : null

  return (
    <Row gutter={[8, 8]}>
      <Col span={8}>
        <Statistic
          title="年均温"
          value={stats.annualMeanTemp!}
          precision={1}
          suffix="°C"
        />
      </Col>
      <Col span={8}>
        <Statistic
          title="年降水量"
          value={stats.annualTotalPrecip!}
          suffix="mm"
          groupSeparator
        />
      </Col>
      <Col span={8}>
        <Statistic
          title="气温年较差"
          value={tempRange!}
          precision={1}
          suffix="°C"
        />
      </Col>
    </Row>
  )
}

export default function ChartArea({
  datasets,
  viewMode,
  chartWidth,
  onExpandChart,
}: Props) {
  const isOverlay = viewMode === 'overlay'

  const overlayStats = useMemo(
    () =>
      datasets
        .map((ds, i) => ({ ds, i, stats: computeStats(ds.months) }))
        .filter(({ stats }) => stats.completeMonths >= 12),
    [datasets]
  )

  return (
    <>
      {isOverlay ? (
        /* ━━━ 叠加模式：单张全宽图表 ━━━ */
        <div className="chart-overlay">
          <Card
            bordered
            hoverable={false}
            className="chart-overlay-card"
            bodyStyle={{ flex: 1, padding: 8, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
            title={
              <Space size="mini">
                <strong>多数据集叠加对比</strong>
                {datasets.map((ds, i) => {
                  const cr = classifyClimate(ds.months)
                  const color = getDatasetColor(i)
                  return (
                    <Tag
                      key={ds.id}
                      size="small"
                      color={cr ? (color.name as any) : undefined}
                    >
                      {cr ? cr.nameZh : '待判断'}
                    </Tag>
                  )
                })}
              </Space>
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
            <div className="chart-card-body">
              {datasets.some((d) =>
                d.months.some((m) => m.temp !== null || m.precip !== null)
              ) ? (
                <EChartInstance datasets={datasets} isOverlay />
              ) : (
                <Empty
                  description="请先在左侧输入气温与降水量数据"
                  className="chart-empty"
                />
              )}
            </div>
            {overlayStats.length > 0 && (
              <Card.Meta
                description={
                  <div className="h-scroll overlay-stats-scroll">
                    {overlayStats.map(({ ds, i, stats }) => {
                      const color = getDatasetColor(i)
                      return (
                        <div key={ds.id} className="overlay-stats-item">
                          <div className="overlay-stats-name">
                            <Tag size="small" color={color.name as any}>
                              {ds.name}
                            </Tag>
                          </div>
                          <DatasetStatsMeta stats={stats} />
                        </div>
                      )
                    })}
                  </div>
                }
              />
            )}
          </Card>
        </div>
      ) : (
        /* ━━━ 对比模式：横向滚动多张卡片 ━━━ */
        <div className="chart-scroll">
          {datasets.map((ds, i) => {
            const cr = classifyClimate(ds.months)
            const color = getDatasetColor(i)
            const stats = computeStats(ds.months)
            const filledMonths = ds.months.filter(
              (m) => m.temp !== null || m.precip !== null
            ).length
            const isIncomplete = filledMonths < 12

            return (
              <Card
                key={ds.id}
                className="chart-card"
                bordered
                hoverable={false}
                style={{ width: chartWidth, minWidth: chartWidth }}
                bodyStyle={{ flex: 1, padding: 8, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
                title={
                  <Space size="mini">
                    <strong>{ds.name}</strong>
                    <Tag size="small" color={cr ? (color.name as any) : undefined}>
                      {cr ? cr.nameZh : '待判断'}
                    </Tag>
                    {isIncomplete && (
                      <Tag size="small" color="orange">
                        {filledMonths}/12
                      </Tag>
                    )}
                  </Space>
                }
                extra={
                  <Button
                    type="text"
                    icon={<IconExpand />}
                    size="mini"
                    onClick={() => onExpandChart(ds.id)}
                  />
                }
              >
                <div className="chart-card-body">
                  {isIncomplete && filledMonths === 0 ? (
                    <div className="chart-empty">
                      <Empty description="暂无数据 — 请在左侧输入" />
                    </div>
                  ) : isIncomplete ? (
                    <div className="chart-skeleton">
                      <Skeleton
                        text={{ rows: 1 }}
                        image={{
                          shape: 'square',
                          className: 'chart-skeleton-image',
                        }}
                        animation
                      />
                      <div className="chart-skeleton-tip">
                        数据不完整 — 已填 {filledMonths}/12 月
                      </div>
                    </div>
                  ) : (
                    <EChartInstance datasets={[ds]} isOverlay={false} />
                  )}
                </div>
                {!isIncomplete && <Card.Meta description={<DatasetStatsMeta stats={stats} />} />}
              </Card>
            )
          })}

                    {/* 添加数据集占位 */}
          <div className="chart-add-placeholder">
            <Text type="secondary">+ 添加</Text>
          </div>
        </div>
      )}
    </>
  )
}
