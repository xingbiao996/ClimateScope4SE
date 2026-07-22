/**
 * 典型地区对比模块 — Arco Table 展示全球同气候类型代表城市
 */
import { Card, Table, Tag, Typography } from '@arco-design/web-react'
import type { TableColumnProps } from '@arco-design/web-react'
import type { SimilarRegion } from '../../services/reportSchema'

const { Text } = Typography

interface Props {
  data: SimilarRegion[]
}

export default function SimilarRegionsTable({ data }: Props) {
  const columns: TableColumnProps<SimilarRegion>[] = [
    {
      title: '城市',
      dataIndex: 'city',
      width: 100,
      render: (val, record) => (
        <Text>
          <strong>{val as string}</strong>
          <Text type="secondary" style={{ marginLeft: 4, fontSize: 11 }}>
            {record.country}
          </Text>
        </Text>
      ),
    },
    {
      title: '年均温',
      dataIndex: 'annualMeanTemp',
      width: 80,
      align: 'center',
      render: (val) => (
        <Text style={{ fontVariantNumeric: 'tabular-nums' }}>
          {(val as number).toFixed(1)}°C
        </Text>
      ),
    },
    {
      title: '年降水',
      dataIndex: 'annualPrecip',
      width: 80,
      align: 'center',
      render: (val) => (
        <Text style={{ fontVariantNumeric: 'tabular-nums' }}>
          {(val as number).toLocaleString()}mm
        </Text>
      ),
    },
    {
      title: '相似点 / 差异',
      dataIndex: 'similarityReason',
      render: (val, record) => (
        <div>
          <Tag size="small" color="green" style={{ marginRight: 4 }}>似</Tag>
          <Text style={{ fontSize: 12 }}>{val as string}</Text>
          <br />
          <Tag size="small" color="orangered" style={{ marginRight: 4 }}>异</Tag>
          <Text style={{ fontSize: 12 }}>{record.differenceNote}</Text>
        </div>
      ),
    },
  ]

  return (
    <Card bordered size="small" title="典型地区对比">
      <Table
        columns={columns}
        data={data}
        pagination={false}
        size="small"
        border={{ wrapper: true, cell: true }}
      />
    </Card>
  )
}
