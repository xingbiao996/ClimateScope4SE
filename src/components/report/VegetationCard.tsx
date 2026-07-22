/**
 * 植被与自然带模块
 */
import { Card, Badge, Tag, Typography } from '@arco-design/web-react'
import { IconBranch } from '@arco-design/web-react/icon'
import type { VegetationInfo } from '../../services/reportSchema'

const { Text } = Typography

interface Props {
  data: VegetationInfo
  color?: string
}

export default function VegetationCard({ data, color }: Props) {
  return (
    <Card bordered size="small" title="植被与自然带">
      {/* 自然带 Badge */}
      <div style={{ marginBottom: 12 }}>
        <Badge status="success" text={`自然带：${data.naturalZone}`} />
      </div>

      {/* 植被类型 */}
      <div style={{ marginBottom: 10 }}>
        <IconBranch style={{ marginRight: 4, color: 'var(--color-success-5)' }} />
        <Text><strong>植被类型：</strong>{data.vegetationType}</Text>
      </div>

      {/* 代表物种 Tags */}
      <div style={{ marginBottom: 10 }}>
        <Text type="secondary" style={{ marginRight: 8 }}>
          <strong>代表物种：</strong>
        </Text>
        {data.typicalSpecies.map((sp) => (
          <Tag key={sp} size="small" color={color as any || 'green'} style={{ marginRight: 4 }}>
            {sp}
          </Tag>
        ))}
      </div>

      {/* 土壤类型 */}
      <div style={{ marginBottom: 8 }}>
        <Text><strong>土壤类型：</strong>{data.soilType}</Text>
      </div>

      {/* 生态系统特征 */}
      <Text type="secondary">{data.ecosystemNote}</Text>
    </Card>
  )
}
