import { useMemo, useState, useCallback } from 'react'
import {
  Collapse,
  Button,
  Typography,
  Empty,
  Tag,
} from '@arco-design/web-react'
import { IconExpand } from '@arco-design/web-react/icon'
import type { Dataset, LLMSettings } from '../types'
import { getDatasetColor } from '../types'
import { classifyClimate } from '../utils/climate'
import ClimateReportPanel from './report/ClimateReportPanel'

interface Props {
  datasets: Dataset[]
  settings: LLMSettings
  onExpandReport: () => void
}

const { Title, Text } = Typography
const CollapseItem = Collapse.Item

export default function ReportArea({ datasets, settings, onExpandReport }: Props) {
  const completeDatasets = useMemo(
    () =>
      datasets.filter(
        (ds) => ds.months.filter((m) => m.temp !== null && m.precip !== null).length >= 12
      ),
    [datasets]
  )

  const hasData = completeDatasets.length > 0

  // 默认展开第一个数据集
  const [activeKeys, setActiveKeys] = useState<string[]>(
    completeDatasets.length > 0 ? [completeDatasets[0].id] : []
  )

  const handleCollapseChange = useCallback((_key: string, keys: string[]) => {
    setActiveKeys(keys)
  }, [])

  return (
    <div className="report-area">
      {/* 工具栏 */}
      <div className="report-toolbar">
        <Title heading={5}>气候分析报告</Title>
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
          <Empty
            className="report-empty"
            description={
              <>
                <Text type="secondary" className="report-empty-title">
                  <strong>暂无分析报告</strong>
                </Text>
                <Text type="secondary">
                  输入完整 12 个月数据后点击「生成报告」
                </Text>
              </>
            }
          />
        ) : (
          <Collapse
            activeKey={activeKeys}
            onChange={handleCollapseChange}
            expandIconPosition="right"
          >
            {completeDatasets.map((ds) => {
              const cr = classifyClimate(ds.months)
              const color = getDatasetColor(datasets.indexOf(ds))

              return (
                <CollapseItem
                  key={ds.id}
                  name={ds.id}
                  header={
                    <span>
                      <strong>{ds.name}</strong>
                      {cr && (
                        <Tag
                          size="small"
                          color={color.name as any}
                          style={{ marginLeft: 8 }}
                        >
                          {cr.nameZh}
                        </Tag>
                      )}
                    </span>
                  }
                >
                  <ClimateReportPanel
                    ds={ds}
                    index={datasets.indexOf(ds)}
                    settings={settings}
                    active={activeKeys.includes(ds.id)}
                    generated={true}
                  />
                </CollapseItem>
              )
            })}
          </Collapse>
        )}
      </div>
    </div>
  )
}
