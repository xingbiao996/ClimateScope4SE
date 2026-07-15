import { useMemo } from 'react'
import {
  Card,
  Tabs,
  Button,
  InputNumber,
  Tag,
} from '@arco-design/web-react'
import { IconUpload, IconDelete } from '@arco-design/web-react/icon'
import type { Dataset } from '../types'
import { classifyClimate, computeStats } from '../utils/climate'
import { getDatasetColor } from '../types'

interface Props {
  datasets: Dataset[]
  activeDatasetId: string
  /** 切换当前编辑的数据集 */
  onChangeDataset: (id: string) => void
  /** 新增数据集 */
  onAddDataset: () => void
  /** 删除数据集 */
  onDeleteDataset: (id: string) => void
  /** 更新某月的数值 */
  onMonthChange: (datasetIdx: number, monthIdx: number, field: 'temp' | 'precip', value: number | null) => void
  /** 清空当前数据集数据 */
  onClearDataset: (datasetIdx: number) => void
  /** 点击导入按钮 */
  onImportClick: () => void
}

const MONTH_LABELS = [
  '1月', '2月', '3月', '4月', '5月', '6月',
  '7月', '8月', '9月', '10月', '11月', '12月',
]

export default function DataInputPanel({
  datasets,
  activeDatasetId,
  onChangeDataset,
  onAddDataset,
  onDeleteDataset,
  onMonthChange,
  onClearDataset,
  onImportClick,
}: Props) {
  const activeIndex = datasets.findIndex((d) => d.id === activeDatasetId)
  const activeDataset = datasets[activeIndex]

  // 推断当前数据集气候类型
  const climateResult = useMemo(() => {
    if (!activeDataset) return null
    return classifyClimate(activeDataset.months)
  }, [activeDataset?.months])

  // 统计当月完整度
  const { completeMonths } = useMemo(() => {
    if (!activeDataset) return { completeMonths: 0 }
    return computeStats(activeDataset.months)
  }, [activeDataset?.months])

  /** 处理输入变更 */
  const handleInputChange = (monthIdx: number, field: 'temp' | 'precip') => (val: unknown) => {
    const numVal = typeof val === 'number' ? val : null
    onMonthChange(activeIndex, monthIdx, field, numVal)
  }

  return (
    <Card
      title="气温和降水量逐月份数据集"
      bordered={false}
      hoverable={false}
      style={{ height: '100%', display: 'flex', flexDirection: 'column', borderRadius: 0 }}
      bodyStyle={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', padding: 0 }}
      headerStyle={{ padding: '12px 16px' }}
      extra={
        <Button
          icon={<IconUpload />}
          size="small"
          onClick={onImportClick}
        >
          导入文件
        </Button>
      }
      actions={[
        <Button
          key="clear"
          type="text"
          status="danger"
          icon={<IconDelete />}
          onClick={() => onClearDataset(activeIndex)}
          disabled={activeDataset?.months.every(m => m.temp === null && m.precip === null)}
        >
          清空数据
        </Button>,
      ]}
    >
      {/* 数据集 Tabs — card-gutter 可增删 */}
      <Tabs
        type="card-gutter"
        editable
        activeTab={activeDatasetId}
        onChange={onChangeDataset}
        onAddTab={onAddDataset}
        onDeleteTab={(key) => {
          if (datasets.length > 1) onDeleteDataset(key)
        }}
        overflow="scroll"
        style={{ flexShrink: 0 }}
        renderTabTitle={(title, info) => {
          const ds = datasets.find((d) => d.id === info.key)
          if (!ds) return title
          const color = getDatasetColor(datasets.indexOf(ds))
          const cr = classifyClimate(ds.months)
          return (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Tag
                color={cr ? (color.name === 'arcoblue' ? 'arcoblue' : color.name as any) : undefined}
                style={
                  cr
                    ? { background: color.bg, color: color.hex, borderColor: `${color.hex}40`, fontSize: 11 }
                    : { background: '#F2F3F5', color: '#86909C', border: '1px dashed #E5E6EB', fontSize: 11 }
                }
                size="small"
              >
                {cr ? cr.nameZh : '待判断'}
              </Tag>
              {title}
            </span>
          )
        }}
      >
        {datasets.map((ds) => (
          <Tabs.TabPane key={ds.id} title={ds.name} closable={datasets.length > 1}>
            {/* 输入网格：12 行 × 2 列 */}
            <div style={{ padding: '6px 16px 10px', overflow: 'auto', flex: 1 }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '40px 1fr 1fr',
                  gap: '4px 8px',
                  alignItems: 'center',
                }}
              >
                {/* 表头 */}
                <div />
                <div style={{ fontSize: 11, color: 'var(--color-text-3)', textAlign: 'center', fontWeight: 500 }}>
                  气温 °C
                </div>
                <div style={{ fontSize: 11, color: 'var(--color-text-3)', textAlign: 'center', fontWeight: 500 }}>
                  降水量 mm
                </div>

                {/* 12 行输入 */}
                {ds.months.map((m, i) => (
                  <>
                    <div
                      key={`label-${i}`}
                      style={{ textAlign: 'center', fontSize: 12, fontWeight: 600, color: 'var(--color-text-2)' }}
                    >
                      {MONTH_LABELS[i]}
                    </div>
                    <InputNumber
                      key={`temp-${i}`}
                      value={m.temp ?? undefined}
                      onChange={handleInputChange(i, 'temp')}
                      min={-90}
                      max={60}
                      step={0.1}
                      precision={1}
                      placeholder="气温"
                      size="small"
                      style={{ width: '100%' }}
                      suffix="°C"
                      hideControl
                    />
                    <InputNumber
                      key={`precip-${i}`}
                      value={m.precip ?? undefined}
                      onChange={handleInputChange(i, 'precip')}
                      min={0}
                      max={2000}
                      step={1}
                      precision={0}
                      placeholder="降水量"
                      size="small"
                      style={{ width: '100%' }}
                      suffix="mm"
                      hideControl
                    />
                  </>
                ))}
              </div>
            </div>
          </Tabs.TabPane>
        ))}
      </Tabs>

      {/* 底部状态提示 */}
      <div
        style={{
          padding: '6px 16px',
          borderTop: '1px solid var(--color-fill-3)',
          fontSize: 11,
          color: completeMonths >= 12 ? 'var(--color-success-6)' : 'var(--color-text-3)',
          flexShrink: 0,
        }}
      >
        {completeMonths >= 12
          ? climateResult
            ? `✅ 数据完整 — 推断气候类型：${climateResult.nameZh} (${climateResult.koppenCode})`
            : '✅ 数据完整 — 无法匹配气候类型'
          : `📝 已填写 ${completeMonths}/12 个月 — 需要完整数据才能判断气候类型`}
      </div>
    </Card>
  )
}
