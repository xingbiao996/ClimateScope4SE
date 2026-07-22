import { useState, useCallback, useRef, useEffect, useMemo } from 'react'
import { Portal, Button, Typography, ResizeBox, Card } from '@arco-design/web-react'
import { IconUpload, IconClose } from '@arco-design/web-react/icon'
import type { Dataset, ViewMode, LLMSettings, MonthlyData } from './types'
import { classifyClimate } from './utils/climate'

const { Title, Text } = Typography
import DataInputPanel from './components/DataInputPanel'
import ControlsBar from './components/ControlsBar'
import ChartArea, { EChartInstance } from './components/ChartArea'
import ReportArea from './components/ReportArea'
import SettingsModal from './components/SettingsModal'
import './App.css'

/** 生成唯一 ID */
function uid(): string {
  return `ds_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
}

/** 创建空数据集 */
function createEmptyDataset(name: string): Dataset {
  return {
    id: uid(),
    name,
    climateType: null,
    months: Array.from({ length: 12 }, () => ({ temp: null, precip: null })),
  }
}

/** 创建示例数据集（热带雨林） */
function createSampleDataset(index: number): Dataset {
  // 不同气候类型的示例数据
  const samples: { name: string; temps: number[]; precip: number[] }[] = [
    {
      name: `数据集 ${index}`,
      temps: [26.5, 26.8, 27.0, 27.2, 27.0, 26.5, 26.3, 26.5, 26.8, 27.0, 26.8, 26.5],
      precip: [260, 220, 280, 240, 200, 120, 80, 100, 150, 200, 240, 280],
    },
    {
      name: `数据集 ${index}`,
      temps: [-15, -10, 0, 10, 18, 24, 28, 25, 18, 8, -5, -12],
      precip: [5, 8, 15, 25, 40, 70, 100, 85, 45, 20, 10, 5],
    },
    {
      name: `数据集 ${index}`,
      temps: [18, 18.5, 20, 22, 26, 30, 32, 31, 28, 24, 21, 19],
      precip: [30, 40, 60, 80, 120, 180, 250, 280, 150, 80, 50, 30],
    },
  ]

  const s = samples[(index - 1) % samples.length]
  return {
    id: uid(),
    name: s.name,
    climateType: null,
    months: s.temps.map((t, i) => ({ temp: t, precip: s.precip[i] })),
  }
}

/** 解析 CSV 文本 */
function parseCSV(text: string): { temp: number | null; precip: number | null }[] {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0)
  const months: { temp: number | null; precip: number | null }[] = []

  for (const line of lines) {
    // 跳过注释/标题行
    if (
      line.startsWith('#') ||
      line.includes('气温') ||
      line.includes('温度') ||
      line.includes('temp') ||
      line.includes('降水') ||
      line.includes('precip')
    ) {
      continue
    }
    const cols = line.split(',').map((c) => c.trim())
    if (cols.length < 2) continue

    const temp = parseFloat(cols[0])
    const precip = parseFloat(cols[1])

    months.push({
      temp: isNaN(temp) ? null : temp,
      precip: isNaN(precip) ? null : precip,
    })
  }

  // 确保有 12 个条目
  while (months.length < 12) {
    months.push({ temp: null, precip: null })
  }
  return months.slice(0, 12)
}

/** 解析 JSON 数据 */
function parseJSON(text: string): MonthlyData[] | null {
  try {
    const data = JSON.parse(text)
    const arr = Array.isArray(data) ? data : data.months || data.data || []
    const months: MonthlyData[] = arr.slice(0, 12).map((item: any) => ({
      temp: typeof item.temp === 'number' && !isNaN(item.temp) ? item.temp : typeof item.temperature === 'number' && !isNaN(item.temperature) ? item.temperature : null,
      precip: typeof item.precip === 'number' && !isNaN(item.precip) && item.precip >= 0 ? item.precip : typeof item.precipitation === 'number' && !isNaN(item.precipitation) && item.precipitation >= 0 ? item.precipitation : null,
    }))
    while (months.length < 12) months.push({ temp: null, precip: null })
    return months.slice(0, 12)
  } catch {
    return null
  }
}

/** 从文件内容解析月度数据，返回新 Dataset（不含 id 和 climateType） */
function parseFileContent(fileName: string, text: string): { name: string; months: MonthlyData[] } | null {
  let months: MonthlyData[] | null = null

  if (fileName.endsWith('.json')) {
    months = parseJSON(text)
  } else if (fileName.endsWith('.csv')) {
    months = parseCSV(text)
  }

  if (!months) return null

  return {
    name: fileName.replace(/\.(csv|json)$/i, ''),
    months,
  }
}

/** 从 File 对象创建 Dataset */
function createDatasetFromFile(file: File): Promise<Dataset | null> {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = (ev) => {
      const text = ev.target?.result as string
      if (!text) { resolve(null); return }

      const parsed = parseFileContent(file.name, text)
      if (!parsed) { resolve(null); return }

      const newDs: Dataset = {
        id: uid(),
        name: parsed.name,
        climateType: null,
        months: parsed.months,
      }
      const cr = classifyClimate(parsed.months)
      newDs.climateType = cr?.nameZh ?? null
      resolve(newDs)
    }
    reader.onerror = () => resolve(null)
    reader.readAsText(file)
  })
}

export default function App() {
  // ═══ 状态管理 ═══
  const [datasets, setDatasets] = useState<Dataset[]>([
    createSampleDataset(1),
    createSampleDataset(2),
    createSampleDataset(3),
  ])
  const [activeDatasetId, setActiveDatasetId] = useState<string>(datasets[0]?.id ?? '')
  const [viewMode, setViewMode] = useState<ViewMode>('compare')
  const [chartWidth, setChartWidth] = useState(350)
  const [reportGenerated, setReportGenerated] = useState(false)

  // 设置
  const [showSettings, setShowSettings] = useState(false)
  const [settings, setSettings] = useState<LLMSettings>({
    apiUrl: '',
    apiKey: '',
    model: '',
  })

  // 全屏
  const [fullscreenChartId, setFullscreenChartId] = useState<string | null>(null)
  const [fullscreenReport, setFullscreenReport] = useState(false)

  // 拖放
  const [isDragOver, setIsDragOver] = useState(false)
  const dragCounter = useRef(0)

  // 文件选择 input ref
  const fileInputRef = useRef<HTMLInputElement>(null)

  // ═══ 面板分割大小（ResizeBox.Split 受控） ═══
  const [leftWidth, setLeftWidth] = useState('420px')
  const [chartHeight, setChartHeight] = useState(0.6)

  // ═══ 数据集操作 ═══
  const handleAddDataset = useCallback(() => {
    setDatasets((prev) => {
      const newDs = createEmptyDataset(`数据集 ${prev.length + 1}`)
      setActiveDatasetId(newDs.id)
      return [...prev, newDs]
    })
  }, [])

  const handleDeleteDataset = useCallback(
    (id: string) => {
      setDatasets((prev) => {
        if (prev.length <= 1) return prev
        const next = prev.filter((d) => d.id !== id)
        // 如果删除的是当前活跃数据集，切换到第一个
        setActiveDatasetId((current) => {
          if (current === id) return next[0]?.id ?? ''
          return current
        })
        return next
      })
    },
    []
  )

  const handleMonthChange = useCallback(
    (datasetIdx: number, monthIdx: number, field: 'temp' | 'precip', value: number | null) => {
      setDatasets((prev) =>
        prev.map((ds, i) => {
          if (i !== datasetIdx) return ds
          const newMonths = [...ds.months]
          newMonths[monthIdx] = { ...newMonths[monthIdx], [field]: value }
          // 重新计算气候类型
          const cr = classifyClimate(newMonths)
          return {
            ...ds,
            months: newMonths,
            climateType: cr?.nameZh ?? null,
          }
        })
      )
    },
    []
  )

  const handleClearDataset = useCallback((datasetIdx: number) => {
    setDatasets((prev) =>
      prev.map((ds, i) => {
        if (i !== datasetIdx) return ds
        return {
          ...ds,
          climateType: null,
          months: Array.from({ length: 12 }, () => ({ temp: null, precip: null })),
        }
      })
    )
  }, [])

  /** 触发文件选择对话框 */
  const handleImportClick = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  /** 生成报告 */
  const handleGenerateReport = useCallback(() => {
    // 重新计算所有数据集的气候类型
    setDatasets((prev) =>
      prev.map((ds) => {
        const cr = classifyClimate(ds.months)
        return { ...ds, climateType: cr?.nameZh ?? null }
      })
    )
    setReportGenerated(true)
  }, [])

  // ═══ 全屏拖放文件导入 ═══
  useEffect(() => {
    const handleDragEnter = (e: DragEvent) => {
      e.preventDefault()
      dragCounter.current++
      setIsDragOver(true)
    }
    const handleDragLeave = (e: DragEvent) => {
      e.preventDefault()
      dragCounter.current--
      if (dragCounter.current <= 0) {
        dragCounter.current = 0
        setIsDragOver(false)
      }
    }
    const handleDragOver = (e: DragEvent) => {
      e.preventDefault()
    }
    const handleDrop = (e: DragEvent) => {
      e.preventDefault()
      dragCounter.current = 0
      setIsDragOver(false)

      const files = e.dataTransfer?.files
      if (!files || files.length === 0) return

      Array.from(files).forEach(async (file) => {
        const newDs = await createDatasetFromFile(file)
        if (newDs) {
          setDatasets((prev) => [...prev, newDs])
          setActiveDatasetId(newDs.id)
        }
      })
    }

    document.addEventListener('dragenter', handleDragEnter)
    document.addEventListener('dragleave', handleDragLeave)
    document.addEventListener('dragover', handleDragOver)
    document.addEventListener('drop', handleDrop)

    return () => {
      document.removeEventListener('dragenter', handleDragEnter)
      document.removeEventListener('dragleave', handleDragLeave)
      document.removeEventListener('dragover', handleDragOver)
      document.removeEventListener('drop', handleDrop)
    }
  }, [])

  // ═══ 全屏图表 ═══
  const fullscreenDataset = useMemo(
    () => datasets.find((d) => d.id === fullscreenChartId),
    [datasets, fullscreenChartId]
  )

  // Escape 关闭全屏
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFullscreenChartId(null)
        setFullscreenReport(false)
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  return (
    <>
      {/* ═══ 全屏拖放导入遮罩 ═══ */}

      {isDragOver && (
        <Portal>
          <div className="drop-overlay">
            <div className="drop-overlay-inner">
              <div className="drop-icon">
                <IconUpload />
              </div>
              <Title heading={4} className="drop-title">
                拖放文件到此处导入
              </Title>
              <Text type="secondary">
                CSV · JSON — 自动解析气温与降水量数据
              </Text>
            </div>
          </div>
        </Portal>
      )}

      {/* ═══ 隐藏文件选择 input ═══ */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,.json"
        multiple
        className="hidden-file-input"
        onChange={async (e) => {
          const files = e.target.files
          if (!files) return
          for (const file of Array.from(files)) {
            const newDs = await createDatasetFromFile(file)
            if (newDs) {
              setDatasets((prev) => [...prev, newDs])
              setActiveDatasetId(newDs.id)
            }
          }
          // 重置 input，允许再次选择同一文件
          e.target.value = ''
        }}
      />

      {/* ═══ 设置模态框 ═══ */}
      <SettingsModal
        visible={showSettings}
        settings={settings}
        onClose={() => setShowSettings(false)}
        onSave={setSettings}
      />

      {/* ═══ 应用主体 — ResizeBox.Split 面板分割嵌套 ═══ */}
      <ResizeBox.Split
        direction="horizontal"
        size={leftWidth}
        min="280px"
        max="600px"
        onMoving={(_, size) => setLeftWidth(typeof size === 'number' ? `${size}px` : size)}
        className="app-shell"
        panes={[
          /* ── 左面板：数据输入 ── */
          <div className="left-pane" key="left">
            <DataInputPanel
              datasets={datasets}
              activeDatasetId={activeDatasetId}
              onChangeDataset={setActiveDatasetId}
              onAddDataset={handleAddDataset}
              onDeleteDataset={handleDeleteDataset}
              onMonthChange={handleMonthChange}
              onClearDataset={handleClearDataset}
              onImportClick={handleImportClick}
            />
          </div>,

          /* ── 右面板：图表 + 报告 ── */
          <div className="right-pane" key="right">
            <ControlsBar
              viewMode={viewMode}
              chartWidth={chartWidth}
              onChangeMode={setViewMode}
              onChangeWidth={setChartWidth}
              onGenerateReport={handleGenerateReport}
              onOpenSettings={() => setShowSettings(true)}
            />

            <ResizeBox.Split
              direction="vertical"
              size={chartHeight}
              min={0.2}
              max={0.85}
              onMoving={(_, size) =>
                setChartHeight(typeof size === 'number' ? size : parseFloat(size))
              }
              className="right-pane-resizebox"
              panes={[
                /* 上方：图表区域 */
                <div className="chart-pane" key="chart">
                  <ChartArea
                    datasets={datasets}
                    viewMode={viewMode}
                    chartWidth={chartWidth}
                    onExpandChart={setFullscreenChartId}
                  />
                </div>,

                /* 下方：报告区域 */
                <ReportArea
                  key="report"
                  datasets={reportGenerated ? datasets : []}
                  settings={settings}
                  onExpandReport={() => setFullscreenReport(true)}
                />,
              ]}
            />
          </div>,
        ]}
      />

      {/* ═══ 全屏图表 ═══ */}
      {fullscreenChartId && fullscreenDataset && (
        <Portal>
          <div className="fs-overlay">
            <div className="fs-overlay-toolbar">
              <Title heading={5} className="fs-title">
                {fullscreenDataset.name} — 气温与降水量图表
              </Title>
              <Button
                type="text"
                icon={<IconClose />}
                onClick={() => setFullscreenChartId(null)}
                size="small"
              />
            </div>
            <div className="fs-overlay-body fs-overlay-body--center">
              <Card bordered={false} className="fs-chart-card">
                <EChartInstance datasets={[fullscreenDataset]} isOverlay={false} />
              </Card>
            </div>
          </div>
        </Portal>
      )}

      {/* ═══ 全屏报告 ═══ */}
      {fullscreenReport && (
        <Portal>
          <div className="fs-overlay">
            <div className="fs-overlay-toolbar">
              <Title heading={5} className="fs-title">
                气候分析报告 — 全屏展示
              </Title>
              <Button
                type="text"
                icon={<IconClose />}
                onClick={() => setFullscreenReport(false)}
                size="small"
              />
            </div>
            <div className="fs-overlay-body">
              <Card bordered={false} className="fs-report-card">
                <ReportArea datasets={datasets} settings={settings} onExpandReport={() => {}} />
              </Card>
            </div>
          </div>
        </Portal>
      )}
    </>
  )
}
