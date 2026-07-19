import { useState, useEffect } from 'react'
import { Modal, Form, Input, Button, Message, Descriptions, Divider } from '@arco-design/web-react'
import type { LLMSettings } from '../types'

interface Props {
  visible: boolean
  settings: LLMSettings
  onClose: () => void
  onSave: (settings: LLMSettings) => void
}

export default function SettingsModal({
  visible,
  settings,
  onClose,
  onSave,
}: Props) {
  const [form] = Form.useForm<LLMSettings>()
  const [testing, setTesting] = useState(false)

  useEffect(() => {
    if (visible) {
      form.setFieldsValue(settings)
    }
  }, [visible, settings, form])

  /** 测试 LLM 连接 */
  const handleTestConnection = async () => {
    const values = await form.validate()
    if (!values) return

    setTesting(true)
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 15000)
    try {
      const resp = await fetch(values.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${values.apiKey}`,
        },
        body: JSON.stringify({
          model: values.model,
          messages: [{ role: 'user', content: 'Hello' }],
          max_tokens: 5,
        }),
        signal: controller.signal,
      })

      if (resp.ok) {
        Message.success('连接测试成功')
      } else {
        const text = await resp.text().catch(() => '')
        Message.error(`连接失败：HTTP ${resp.status}${text ? ` — ${text.slice(0, 100)}` : ''}`)
      }
    } catch (err: any) {
      if (err.name === 'AbortError') {
        Message.error('连接超时（15 秒）—— 请检查 API 地址是否正确')
      } else {
        Message.error(`连接失败：${err.message || '网络错误'}`)
      }
    } finally {
      clearTimeout(timeoutId)
      setTesting(false)
    }
  }

  /** 保存设置 */
  const handleSave = async () => {
    const values = await form.validate()
    if (!values) return
    onSave(values)
    Message.success('设置已保存')
    onClose()
  }

  return (
    <Modal
      title="LLM 连接设置"
      visible={visible}
      onCancel={onClose}
      maskClosable
      footer={null}
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={settings}
      >
        <Form.Item
          field="apiUrl"
          label="API 地址"
          rules={[
            { required: true, message: '请输入 API 地址' },
            { type: 'url', message: '请输入有效的 URL' },
          ]}
        >
          <Input placeholder="https://api.openai.com/v1/chat/completions" />
        </Form.Item>

        <Form.Item
          field="apiKey"
          label="API Key"
          rules={[{ required: true, message: '请输入 API Key' }]}
        >
          <Input.Password placeholder="sk-..." />
        </Form.Item>

        <Form.Item
          field="model"
          label="模型名称"
          rules={[{ required: true, message: '请输入模型名称' }]}
        >
          <Input placeholder="gpt-4o / gpt-4o-mini / deepseek-chat" />
        </Form.Item>
      </Form>

      <div className="settings-modal-footer">
        <Button onClick={handleTestConnection} loading={testing}>
          测试连接
        </Button>
        <Button type="primary" onClick={handleSave}>
          保存
        </Button>
      </div>

      <Divider />

      <Descriptions
        border={false}
        size="small"
        column={2}
        data={[
          { label: '产品', value: 'ClimateScope4SE' },
          { label: '版本', value: '0.1.0' },
          { label: '框架', value: 'React + Arco Design' },
          { label: '许可证', value: 'MIT' },
        ]}
      />
    </Modal>
  )
}
