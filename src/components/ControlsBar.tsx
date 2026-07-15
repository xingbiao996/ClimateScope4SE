import { Button, Radio, Slider } from '@arco-design/web-react'
import { IconSettings } from '@arco-design/web-react/icon'
import type { ViewMode } from '../types'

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
      <span className="page-title">ClimateScope 气候探境</span>

      <div style={{ flex: 1 }} />

      {/* 对比模式下的卡片宽度滑块 */}
      {viewMode === 'compare' && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 160 }}>
          <span style={{ fontSize: 11, color: 'var(--color-text-3)', whiteSpace: 'nowrap' }}>
            卡片宽度
          </span>
          <Slider
            value={chartWidth}
            onChange={(v) => onChangeWidth(v as number)}
            min={280}
            max={770}
            style={{ width: 100 }}
          />
          <span style={{ fontSize: 11, color: 'var(--color-text-3)', minWidth: 32, textAlign: 'right' }}>
            {chartWidth}px
          </span>
        </div>
      )}

      {/* 模式切换 */}
      <Radio.Group
        value={viewMode}
        onChange={(v) => onChangeMode(v as ViewMode)}
        type="button"
        size="small"
      >
        <Radio value="compare">对比模式</Radio>
        <Radio value="overlay">叠加模式</Radio>
      </Radio.Group>

      <Button type="primary" onClick={onGenerateReport} size="small">
        生成分析报告
      </Button>

      <Button
        icon={<IconSettings />}
        onClick={onOpenSettings}
        size="small"
      >
        设置
      </Button>
    </div>
  )
}
