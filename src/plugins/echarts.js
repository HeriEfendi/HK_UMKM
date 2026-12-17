import { computed, defineComponent, h } from 'vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { PieChart, BarChart, LineChart } from 'echarts/charts'
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  TitleComponent,
  DatasetComponent,
  GraphicComponent
} from 'echarts/components'
import { LegacyGridContainLabel } from 'echarts/features'
import RawVChart from 'vue-echarts'
import store, { resolveEffectiveTheme } from '@/store'

use([
  CanvasRenderer,
  PieChart,
  BarChart,
  LineChart,
  GridComponent,
  LegacyGridContainLabel,
  TooltipComponent,
  LegendComponent,
  TitleComponent,
  DatasetComponent,
  GraphicComponent
])

const DARK_COLOR_MAP = {
  '#ffffff': '#182234',
  '#fff': '#182234',
  '#f1f5f9': '#263449',
  '#e2e8f0': '#334155',
  '#64748b': '#94a3b8',
  '#475569': '#94a3b8',
  '#1e293b': '#e2e8f0',
  '#0f172a': '#f1f5f9',
  '#10b981': '#059669',
  '#ef4444': '#dc2626',
  '#3b82f6': '#2563eb',
  '#f59e0b': '#d97706',
  '#6366f1': '#4f46e5',
  '#8b5cf6': '#7c3aed',
  '#06b6d4': '#0891b2',
  '#ea580c': '#c2410c'
}

function mapDarkColor(val) {
  if (typeof val !== 'string') return val
  return DARK_COLOR_MAP[val.toLowerCase()] || val
}

function transformOptionForDark(node) {
  if (Array.isArray(node)) return node.map(transformOptionForDark)
  if (!node || typeof node !== 'object') return node

  const out = {}
  for (const [k, v] of Object.entries(node)) {
    if (k === 'color' || k === 'borderColor') {
      out[k] = Array.isArray(v) ? v.map(mapDarkColor) : mapDarkColor(v)
    } else if (k === 'textStyle' || k === 'axisLabel' || k === 'axisLine' || k === 'splitLine' || k === 'lineStyle' || k === 'itemStyle' || k === 'legend' || k === 'xAxis' || k === 'yAxis' || k === 'series' || k === 'title') {
      out[k] = transformOptionForDark(v)
    } else {
      out[k] = v
    }
  }
  return out
}

const VChart = defineComponent({
  name: 'VChart',
  inheritAttrs: false,
  props: {
    option: {
      type: Object,
      default: () => ({})
    }
  },
  setup(props, { attrs }) {
    const themedOption = computed(() => {
      const isDark = resolveEffectiveTheme(store.state.theme) === 'dark'
      if (!isDark || !props.option) return props.option
      return transformOptionForDark(props.option)
    })

    return () => h(RawVChart, { ...attrs, option: themedOption.value })
  }
})

export { VChart }
