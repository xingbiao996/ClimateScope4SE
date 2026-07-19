import { useMemo } from 'react'
import {
  Card,
  Tabs,
  Button,
  InputNumber,
  Tag,
  Grid,
  Space,
  Typography,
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

const { Row, Col } = Grid
const { Text } = Typography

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
    const numVal = (typeof val === 'number' && !isNaN(val)) ? val : null
    onMonthChange(activeIndex, monthIdx, field, numVal)
  }

  return (
    <Card
      title="气温和降水量逐月份数据集"
      bordered={false}
      hoverable={false}
      className="input-panel-card"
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
        <Text
          key="status"
          type={completeMonths >= 12 ? 'success' : 'secondary'}
        >
          {completeMonths >= 12
            ? climateResult
              ? `已识别：${climateResult.nameZh} (${climateResult.koppenCode})`
              : '数据完整 — 无法匹配气候类型'
            : `已填 ${completeMonths}/12 月`}
        </Text>,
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
        className="input-panel-tabs"
      >
        {datasets.map((ds) => {
          const color = getDatasetColor(datasets.indexOf(ds))
          const cr = classifyClimate(ds.months)
          return (
            <Tabs.TabPane
              key={ds.id}
              title={
                <Space size="mini">
                  <Tag
                    color={cr ? (color.name as any) : undefined}
                    size="small"
                  >
                    {cr ? cr.nameZh : '待判断'}
                  </Tag>
                  <Text>{ds.name}</Text>
                </Space>
              }
              closable={datasets.length > 1}
            >
            {/* 输入网格：12 行 × 2 列 */}
            <div className="input-panel-grid">
              {/* 表头 */}
              <Row gutter={[8, 4]} align="center">
                <Col flex="40px" />
                <Col flex="auto">
                  <Text type="secondary" className="input-panel-header">
                    <strong>气温 °C</strong>
                  </Text>
                </Col>
                <Col flex="auto">
                  <Text type="secondary" className="input-panel-header">
                    <strong>降水量 mm</strong>
                  </Text>
                </Col>
              </Row>

              {/* 12 行输入 */}
              {ds.months.map((m, i) => (
                <Row key={i} gutter={[8, 4]} align="center">
                  <Col flex="40px">
                    <Text className="input-panel-label">{MONTH_LABELS[i]}</Text>
                  </Col>
                  <Col flex="auto">
                    <InputNumber
                      value={m.temp ?? undefined}
                      onChange={handleInputChange(i, 'temp')}
                      min={-90}
                      max={60}
                      step={0.1}
                      precision={1}
                      placeholder="气温"
                      size="small"
                      className="input-panel-number"
                      suffix="°C"
                      hideControl
                    />
                  </Col>
                  <Col flex="auto">
                    <InputNumber
                      value={m.precip ?? undefined}
                      onChange={handleInputChange(i, 'precip')}
                      min={0}
                      max={2000}
                      step={1}
                      precision={0}
                      placeholder="降水量"
                      size="small"
                      className="input-panel-number"
                      suffix="mm"
                      hideControl
                    />
                  </Col>
                </Row>
              ))}
            </div>
          </Tabs.TabPane>
        )
      })}
      </Tabs>
    </Card>
  )
}
