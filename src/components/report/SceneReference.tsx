/**
 * 实景参考模块 — 横向滚动图片卡片
 */
import { Card, Typography } from '@arco-design/web-react'
import { IconImage } from '@arco-design/web-react/icon'

const { Text } = Typography

export default function SceneReference() {
  return (
    <div className="report-scroll-section">
      <Text type="secondary" className="report-scroll-title">
        <strong>实景参考</strong>
      </Text>
      <div className="h-scroll">
        {[1, 2].map((n) => (
          <Card key={n} bordered size="small" className="h-scroll-card">
            <Text type="secondary" className="report-card-title">
              <strong>实景参考 {n}</strong>
            </Text>
            <div className="report-image-placeholder">
              <div style={{ textAlign: 'center' }}>
                <IconImage style={{ fontSize: 36, color: 'var(--color-text-4)', marginBottom: 4 }} />
                <br />
                <Text type="secondary" style={{ fontSize: 11 }}>
                  植被实景图片
                </Text>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
