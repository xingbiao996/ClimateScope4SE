/**
 * 气候特征解读模块
 * 展示 LLM 生成的结构化气候解读：成因分析 / 四季特征 / 气候影响 / 关键词
 */
import { Card, Descriptions, Timeline, Tag, Typography, Grid } from '@arco-design/web-react'
import {
  IconCloud,
  IconSun,
  IconHome,
  IconBranch,
} from '@arco-design/web-react/icon'
import type { ClimateInterpretation } from '../../services/reportSchema'

const { Text } = Typography
const { Row, Col } = Grid

interface Props {
  data: ClimateInterpretation
  color?: string
}

/** 图标映射 */
const IMPACT_ICONS: Record<string, React.ReactNode> = {
  agriculture: <IconBranch />,
  building: <IconHome />,
  'daily-life': <IconCloud />,
}

/** 四季季度色 */
function seasonColor(season: string): string {
  switch (season) {
    case '夏': return 'var(--color-warning-5)'
    case '冬': return 'var(--color-primary-5)'
    default: return 'var(--color-success-5)'
  }
}

export default function ClimateInterpretationPanel({ data, color }: Props) {
  return (
    <Card bordered size="small" title="气候特征解读">
      {/* 总结 */}
      <div style={{ marginBottom: 12 }}>
        <Text type="secondary">
          <strong>气候总结：</strong>{data.summary}
        </Text>
      </div>

      {/* 成因分析 — Descriptions */}
      <Descriptions
        border
        size="small"
        column={1}
        data={[
          { label: '大气环流', value: data.causes.circulation },
          { label: '海陆位置', value: data.causes.location },
          { label: '地形因素', value: data.causes.topography },
        ]}
        style={{ marginBottom: 12 }}
      />

      {/* 四季特征 — Timeline */}
      <Text type="secondary" style={{ display: 'block', marginBottom: 8 }}>
        <strong>四季特征</strong>
      </Text>
      <Timeline style={{ marginBottom: 12 }}>
        {data.seasonalFeatures.map((sf, i) => (
          <Timeline.Item
            key={i}
            label={sf.season}
            dotColor={seasonColor(sf.season)}
          >
            <Text>{sf.temp} · {sf.precip}</Text>
          </Timeline.Item>
        ))}
      </Timeline>

      {/* 气候影响 — Card 网格 */}
      <Text type="secondary" style={{ display: 'block', marginBottom: 8 }}>
        <strong>气候影响</strong>
      </Text>
      <Row gutter={[8, 8]} style={{ marginBottom: 12 }}>
        {data.climateImpact.map((item, i) => (
          <Col span={8} key={i}>
            <Card
              bordered
              size="small"
              bodyStyle={{ padding: '10px 12px', textAlign: 'center' }}
            >
              <div style={{ fontSize: 20, marginBottom: 4, color: 'var(--color-text-3)' }}>
                {IMPACT_ICONS[item.icon] || <IconSun />}
              </div>
              <Text style={{ fontSize: 12 }} type="secondary">
                <strong>{item.domain}</strong>
              </Text>
              <br />
              <Text style={{ fontSize: 11 }}>{item.impact}</Text>
            </Card>
          </Col>
        ))}
      </Row>

      {/* 关键词 Tags */}
      <div>
        <Text type="secondary" style={{ marginRight: 8 }}>
          <strong>关键词：</strong>
        </Text>
        {data.keyTerms.map((term) => (
          <Tag key={term} size="small" color={color as any || 'arcoblue'} style={{ marginRight: 4 }}>
            {term}
          </Tag>
        ))}
      </div>
    </Card>
  )
}
