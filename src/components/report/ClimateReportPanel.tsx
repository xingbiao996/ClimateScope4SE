/**
 * 单数据集气候报告面板
 * 使用 Collapse.Panel 包装，内部模块声明式配置
 */
import { useEffect, useState, useRef } from 'react'
import { Card, Spin, Space, Tag, Typography, Grid } from '@arco-design/web-react'
import type { Dataset, LLMSettings } from '../../types'
import { getDatasetColor } from '../../types'
import { classifyClimate } from '../../utils/climate'
import { generateDatasetReport } from '../../services/llmAdapter'
import type { LLMReportOutput } from '../../services/reportSchema'

import JudgmentSteps from './JudgmentSteps'
import ClimateInterpretationPanel from './ClimateInterpretation'
import VegetationCard from './VegetationCard'
import SimilarRegionsTable from './SimilarRegionsTable'
import SceneReference from './SceneReference'

const { Text } = Typography
const { Row, Col } = Grid

interface Props {
  ds: Dataset
  index: number
  settings: LLMSettings
  /** 是否展开（受外部 Collapse 控制） */
  active?: boolean
  /** 是否生成报告 */
  generated: boolean
}

export default function ClimateReportPanel({ ds, index, settings, active, generated }: Props) {
  const [reportData, setReportData] = useState<LLMReportOutput | null>(null)
  const [loading, setLoading] = useState(false)
  const [dataSource, setDataSource] = useState<'llm' | 'fallback' | null>(null)

  const color = getDatasetColor(index)
  const hasFetched = useRef(false)

  // 当面板激活且需要生成时，触发 LLM 调用（仅一次）
  useEffect(() => {
    if (!generated || !active || hasFetched.current) return
    hasFetched.current = true

    let cancelled = false
    setLoading(true)

    generateDatasetReport(ds, settings).then((result) => {
      if (cancelled) return
      setReportData(result.data)
      setDataSource(result.source)
      setLoading(false)
    })

    return () => { cancelled = true }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [generated, active])

  if (loading) {
    return (
      <div style={{ padding: 24, textAlign: 'center' }}>
        <Spin tip="正在生成气候分析报告..." />
      </div>
    )
  }

  if (!reportData) {
    return (
      <div style={{ padding: 16, textAlign: 'center' }}>
        <Text type="secondary">点击「生成报告」开始分析</Text>
      </div>
    )
  }

  const { climateInterpretation, vegetation, similarRegions } = reportData
  const cr = classifyClimate(ds.months)

  return (
    <div className="climate-report-panel">
      {/* 数据来源标签 */}
      {dataSource && (
        <div style={{ marginBottom: 12, textAlign: 'right' }}>
          <Tag size="small" color={dataSource === 'llm' ? 'arcoblue' : 'gray'}>
            {dataSource === 'llm' ? 'AI 生成' : '本地模板'}
          </Tag>
        </div>
      )}

      <Row gutter={[12, 12]}>
        {/* 左栏：判断依据 + 气候解读 + 典型地区 */}
        <Col xs={24} lg={14}>
          <Space direction="vertical" size="small" style={{ width: '100%' }}>
            {/* 判断依据 */}
            <Card bordered size="small" title="判断依据">
              {cr && (
                <JudgmentSteps
                  cr={cr}
                  color={color.name}
                />
              )}
              {!cr && (
                <Text type="secondary">暂无气候分类数据</Text>
              )}
            </Card>

            {/* 气候特征解读 */}
            <ClimateInterpretationPanel
              data={climateInterpretation}
              color={color.name}
            />

            {/* 典型地区对比 */}
            <SimilarRegionsTable
              data={similarRegions}
            />
          </Space>
        </Col>

        {/* 右栏：植被 + 实景 */}
        <Col xs={24} lg={10}>
          <Space direction="vertical" size="small" style={{ width: '100%' }}>
            <VegetationCard
              data={vegetation}
              color={color.name}
            />
            <SceneReference />
          </Space>
        </Col>
      </Row>
    </div>
  )
}
