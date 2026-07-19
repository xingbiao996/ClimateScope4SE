import { Button, Radio, Slider, Typography, Space } from '@arco-design/web-react'
import { IconSettings } from '@arco-design/web-react/icon'
import type { ViewMode } from '../types'

const { Title } = Typography

interface Props {
  viewMode: ViewMode
  chartWidth: number
  onChangeMode: (mode: ViewMode) => void
  onChangeWidth: (width: number) => void
  onGenerateReport: () => void
  onOpenSettings: () => void
}

export default function ControlsBar({
  viewMode,
  chartWidth,
  onChangeMode,
  onChangeWidth,
  onGenerateReport,
  onOpenSettings,
}: Props) {
  return (
    <div className="controls-bar">
      <Title heading={5}>ClimateScope 气候探境</Title>

      <div className="controls-bar-spacer" />

      {/* 对比模式下的卡片宽度滑块 */}
      {viewMode === 'compare' && (
        <Space size="mini" className="controls-bar-slider">
          <Typography.Text type="secondary">卡片宽度</Typography.Text>
          <Slider
            value={chartWidth}
            onChange={(v) => onChangeWidth(typeof v === 'number' ? v : v[0])}
            min={280}
            max={770}
            className="controls-bar-slider__input"
          />
          <Typography.Text type="secondary">{chartWidth}px</Typography.Text>
        </Space>
      )}

      {/* 模式切换 */}
      <Radio.Group
        value={viewMode}
        onChange={(v) => onChangeMode(v as ViewMode)}
        type="button"
        size="mini"
      >
        <Radio value="compare">对比</Radio>
        <Radio value="overlay">叠加</Radio>
      </Radio.Group>

      <Button type="primary" onClick={onGenerateReport} size="mini">
        生成报告
      </Button>

      <Button icon={<IconSettings />} onClick={onOpenSettings} size="mini">
        设置
      </Button>
    </div>
  )
}
