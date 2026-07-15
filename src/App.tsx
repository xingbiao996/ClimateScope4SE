import { useState, useCallback, useRef, useEffect, useMemo } from 'react'
import { Portal } from '@arco-design/web-react'
import { IconUpload } from '@arco-design/web-react/icon'
import type { Dataset, ViewMode, LLMSettings, MonthlyData } from './types'
import { classifyClimate } from './utils/climate'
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

    return arr.slice(0, 12).map((item: any) => ({
      temp: typeof item.temp === 'number' ? item.temp : typeof item.temperature === 'number' ? item.temperature : null,
      precip: typeof item.precip === 'number' ? item.precip : typeof item.precipitation === 'number' ? item.precipitation : null,
    }))
  } catch {
    return null
  }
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

  // ═══ 拖放大小 ═══
  const [leftWidth, setLeftWidth] = useState(420)
  const [chartHeight, setChartHeight] = useState<number | null>(null)
  const isResizingH = useRef(false)
  const isResizingV = useRef(false)
  const rightPanelRef = useRef<HTMLDivElement>(null)

  // 水平 resize
  const handleHMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    isResizingH.current = true
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
  }, [])

  // 垂直 resize
  const handleVMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    isResizingV.current = true
    document.body.style.cursor = 'row-resize'
    document.body.style.userSelect = 'none'
  }, [])

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isResizingH.current) {
        const newWidth = Math.max(280, Math.min(600, e.clientX))
        setLeftWidth(newWidth)
      }
      if (isResizingV.current && rightPanelRef.current) {
        const rect = rightPanelRef.current.getBoundingClientRect()
        const newChartH = Math.max(180, e.clientY - rect.top - 80) // 80 = controls bar approx
        setChartHeight(newChartH)
      }
    }

    const handleMouseUp = () => {
      if (isResizingH.current || isResizingV.current) {
        isResizingH.current = false
        isResizingV.current = false
        document.body.style.cursor = ''
        document.body.style.userSelect = ''
      }
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [])

  // ═══ 数据集操作 ═══
  const handleAddDataset = useCallback(() => {
    const newDs = createEmptyDataset(`数据集 ${datasets.length + 1}`)
    setDatasets((prev) => [...prev, newDs])
    setActiveDatasetId(newDs.id)
  }, [datasets.length])

  const handleDeleteDataset = useCallback(
    (id: string) => {
      if (datasets.length <= 1) return
      setDatasets((prev) => {
        const next = prev.filter((d) => d.id !== id)
        if (activeDatasetId === id) {
          setActiveDatasetId(next[0]?.id ?? '')
        }
        return next
      })
    },
    [datasets.length, activeDatasetId]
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

      Array.from(files).forEach((file) => {
        const reader = new FileReader()
        reader.onload = (ev) => {
          const text = ev.target?.result as string
          if (!text) return

          let months: MonthlyData[] | null = null

          if (file.name.endsWith('.json')) {
            months = parseJSON(text)
          } else if (file.name.endsWith('.csv')) {
            months = parseCSV(text)
          }

          if (months) {
            const name = file.name.replace(/\.(csv|json)$/i, '')
            const newDs: Dataset = {
              id: uid(),
              name,
              climateType: null,
              months,
            }
            // 导入后重新计算气候类型
            const cr = classifyClimate(months)
            newDs.climateType = cr?.nameZh ?? null

            setDatasets((prev) => [...prev, newDs])
            setActiveDatasetId(newDs.id)
          }
        }
        reader.readAsText(file)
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
                <IconUpload style={{ fontSize: 48 }} />
              </div>
              <div className="drop-title">拖放文件到此处导入</div>
              <div className="drop-desc">
                CSV · JSON — 自动解析气温与降水量数据
              </div>
            </div>
          </div>
        </Portal>
      )}

      {/* ═══ 设置模态框 ═══ */}
      <SettingsModal
        visible={showSettings}
        settings={settings}
        onClose={() => setShowSettings(false)}
        onSave={setSettings}
      />

      {/* ═══ 应用主体 ═══ */}
      <div className="app-shell">
        {/* 左侧面板 — 数据输入 */}
        <div className="left-panel" style={{ width: leftWidth }}>
          <div className="resize-handle-h" onMouseDown={handleHMouseDown} />
          <div className="left-panel-inner">
            <DataInputPanel
              datasets={datasets}
              activeDatasetId={activeDatasetId}
              onChangeDataset={setActiveDatasetId}
              onAddDataset={handleAddDataset}
              onDeleteDataset={handleDeleteDataset}
              onMonthChange={handleMonthChange}
              onClearDataset={handleClearDataset}
              onImportClick={() => {
                // 触发文件选择
                const input = document.createElement('input')
                input.type = 'file'
                input.accept = '.csv,.json'
                input.multiple = true
                input.onchange = (e) => {
                  const files = (e.target as HTMLInputElement).files
                  if (!files) return
                  Array.from(files).forEach((file) => {
                    const reader = new FileReader()
                    reader.onload = (ev) => {
                      const text = ev.target?.result as string
                      if (!text) return

                      let months: MonthlyData[] | null = null
                      if (file.name.endsWith('.json')) {
                        months = parseJSON(text)
                      } else if (file.name.endsWith('.csv')) {
                        months = parseCSV(text)
                      }

                      if (months) {
                        const name = file.name.replace(/\.(csv|json)$/i, '')
                        const newDs: Dataset = {
                          id: uid(),
                          name,
                          climateType: null,
                          months,
                        }
                        const cr = classifyClimate(months)
                        newDs.climateType = cr?.nameZh ?? null
                        setDatasets((prev) => [...prev, newDs])
                        setActiveDatasetId(newDs.id)
                      }
                    }
                    reader.readAsText(file)
                  })
                }
                input.click()
              }}
            />
          </div>
        </div>

        {/* 右侧面板 — 图表 + 报告 */}
        <div className="right-panel" ref={rightPanelRef}>
          {/* 控件栏 */}
          <ControlsBar
            viewMode={viewMode}
            chartWidth={chartWidth}
            onChangeMode={setViewMode}
            onChangeWidth={setChartWidth}
            onGenerateReport={handleGenerateReport}
            onOpenSettings={() => setShowSettings(true)}
          />

          {/* 图表区域 — 可垂直调整大小 */}
          <div
            className="chart-area-wrapper"
            style={{
              height: chartHeight ? `${chartHeight}px` : undefined,
              flex: chartHeight ? '0 0 auto' : 1,
            }}
          >
            <div className="chart-area-container">
              <ChartArea
                datasets={datasets}
                viewMode={viewMode}
                chartWidth={chartWidth}
                onExpandChart={setFullscreenChartId}
              />
            </div>
            <div className="resize-handle-v" onMouseDown={handleVMouseDown} />
          </div>

          {/* 报告区域 */}
          <ReportArea
            datasets={reportGenerated ? datasets : []}
            onExpandReport={() => setFullscreenReport(true)}
          />
        </div>
      </div>

      {/* ═══ 全屏图表 ═══ */}
      {fullscreenChartId && fullscreenDataset && (
        <Portal>
          <div className="fs-overlay">
            <div className="fs-overlay-toolbar">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 15, fontWeight: 600 }}>
                  {fullscreenDataset.name} — 气温与降水量图表
                </span>
              </div>
              <div
                onClick={() => setFullscreenChartId(null)}
                style={{
                  fontSize: 20,
                  cursor: 'pointer',
                  padding: '4px 10px',
                  color: '#C9CDD4',
                }}
              >
                ✕
              </div>
            </div>
            <div
              className="fs-overlay-body"
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <div
                style={{
                  width: '90%',
                  maxWidth: 1100,
                  height: '70vh',
                  background: '#fff',
                  borderRadius: 8,
                  padding: 24,
                }}
              >
                <EChartInstance datasets={[fullscreenDataset]} isOverlay={false} />
              </div>
            </div>
          </div>
        </Portal>
      )}

      {/* ═══ 全屏报告 ═══ */}
      {fullscreenReport && (
        <Portal>
          <div className="fs-overlay">
            <div className="fs-overlay-toolbar">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 15, fontWeight: 600 }}>
                  气候分析报告 — 全屏展示
                </span>
              </div>
              <div
                onClick={() => setFullscreenReport(false)}
                style={{
                  fontSize: 20,
                  cursor: 'pointer',
                  padding: '4px 10px',
                  color: '#C9CDD4',
                }}
              >
                ✕
              </div>
            </div>
            <div className="fs-overlay-body">
              <div style={{ maxWidth: 960, margin: '0 auto' }}>
                <ReportArea
                  datasets={datasets}
                  onExpandReport={() => {}}
                />
              </div>
            </div>
          </div>
        </Portal>
      )}
    </>
  )
}
