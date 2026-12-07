<template>
  <div class="w-100">
    <button
      :id="controlId"
      ref="triggerRef"
      type="button"
      :disabled="disabled"
      :aria-invalid="hasError ? 'true' : undefined"
      :aria-describedby="describedById"
      aria-haspopup="dialog"
      :aria-expanded="isOpen ? 'true' : 'false'"
      class="form-control app-control app-picker-trigger d-flex align-items-center justify-content-between gap-2 text-start"
      :class="[sizeClass, inputClass, { 'is-invalid': hasError, 'is-open': isOpen }]"
      @click="toggle"
    >
      <span class="text-truncate" :class="{ 'text-muted': !modelValue }">
        {{ displayText }}
      </span>
      <ion-icon
        :icon="mode === 'time' ? timeOutline : calendarOutline"
        class="app-picker-icon flex-shrink-0"
      />
    </button>

    <input v-if="name" type="hidden" :name="name" :value="modelValue || ''" />

    <Teleport to="body">
      <div v-if="isOpen" class="app-select-backdrop" @click="close" />
      <Transition name="app-select-pop">
        <div
          v-if="isOpen"
          class="app-dropdown-menu app-picker-popover"
          :class="{ 'open-up': openUpward }"
          :style="menuStyle"
          role="dialog"
          :aria-label="mode === 'time' ? 'Pilih Waktu' : 'Pilih Tanggal'"
        >
          <!-- DATE PICKER -->
          <template v-if="mode === 'date'">
            <div class="d-flex align-items-center justify-content-between gap-1 mb-2">
              <AppButton
                variant="ghost-primary"
                size="xs"
                icon-only
                :icon="chevronBackOutline"
                title="Bulan Sebelumnya"
                @click="shiftMonth(-1)"
              />
              <button
                type="button"
                class="app-picker-month-btn"
                @click="showMonthYearGrid = !showMonthYearGrid"
              >
                <span>{{ currentMonthLabel }} {{ viewYear }}</span>
                <ion-icon :icon="chevronDownOutline" class="text-xs" />
              </button>
              <AppButton
                variant="ghost-primary"
                size="xs"
                icon-only
                :icon="chevronForwardOutline"
                title="Bulan Berikutnya"
                @click="shiftMonth(1)"
              />
            </div>

            <!-- Quick Month/Year Selector -->
            <div v-if="showMonthYearGrid" class="mb-2">
              <div class="d-flex align-items-center justify-content-between mb-2 px-1">
                <AppButton variant="light" size="xs" :icon="chevronBackOutline" icon-only @click="viewYear -= 1" />
                <span class="fw-bold text-dark small">{{ viewYear }}</span>
                <AppButton variant="light" size="xs" :icon="chevronForwardOutline" icon-only @click="viewYear += 1" />
              </div>
              <div class="app-picker-months-grid">
                <button
                  v-for="(mName, mIdx) in monthNamesShort"
                  :key="mIdx"
                  type="button"
                  class="app-picker-month-chip"
                  :class="{ active: mIdx === viewMonth }"
                  @click="selectMonth(mIdx)"
                >
                  {{ mName }}
                </button>
              </div>
            </div>

            <!-- Calendar Days Grid -->
            <template v-else>
              <div class="app-picker-weekdays">
                <span v-for="d in weekdayLabels" :key="d">{{ d }}</span>
              </div>
              <div class="app-picker-days-grid">
                <button
                  v-for="cell in calendarCells"
                  :key="cell.iso"
                  type="button"
                  class="app-picker-day"
                  :class="{
                    'other-month': !cell.inMonth,
                    'is-today': cell.isToday,
                    'is-selected': cell.iso === modelValue
                  }"
                  :disabled="cell.disabled"
                  @click="selectDate(cell.iso)"
                >
                  {{ cell.day }}
                </button>
              </div>
            </template>

            <div class="d-flex align-items-center justify-content-between gap-2 pt-2 mt-2 border-top">
              <AppButton variant="ghost-primary" size="xs" @click="pickToday">
                Hari Ini
              </AppButton>
              <div class="d-flex align-items-center gap-1">
                <AppButton v-if="!required && modelValue" variant="ghost-danger" size="xs" @click="clearValue">
                  Hapus
                </AppButton>
                <AppButton variant="light" size="xs" @click="close">
                  Tutup
                </AppButton>
              </div>
            </div>
          </template>

          <!-- TIME PICKER -->
          <template v-else>
            <div class="d-flex align-items-center justify-content-between mb-2 pb-2 border-bottom">
              <span class="fw-bold text-dark text-xs">
                Jam Terpilih: <span class="text-primary">{{ selectedHour }}:{{ selectedMinute }}</span>
              </span>
              <AppButton variant="ghost-primary" size="xs" @click="pickNowTime">
                Sekarang
              </AppButton>
            </div>

            <div class="app-time-columns">
              <div ref="hourColRef" class="app-time-col">
                <div class="app-time-col-head">Jam</div>
                <button
                  v-for="h in hoursList"
                  :key="`h-${h}`"
                  type="button"
                  class="app-dropdown-item justify-content-center py-1"
                  :class="{ active: h === selectedHour }"
                  @click="pickHour(h)"
                >
                  {{ h }}
                </button>
              </div>
              <div ref="minuteColRef" class="app-time-col">
                <div class="app-time-col-head">Menit</div>
                <button
                  v-for="m in minutesList"
                  :key="`m-${m}`"
                  type="button"
                  class="app-dropdown-item justify-content-center py-1"
                  :class="{ active: m === selectedMinute }"
                  @click="pickMinute(m)"
                >
                  {{ m }}
                </button>
              </div>
            </div>

            <div class="d-flex align-items-center justify-content-between gap-1 pt-2 mt-2 border-top">
              <div class="d-flex gap-1 flex-wrap">
                <button
                  v-for="preset in ['08:00', '12:00', '17:00']"
                  :key="preset"
                  type="button"
                  class="app-picker-preset-chip"
                  @click="applyTimeString(preset, true)"
                >
                  {{ preset }}
                </button>
              </div>
              <AppButton variant="primary" size="xs" @click="close">
                Selesai
              </AppButton>
            </div>
          </template>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script>
import { IonIcon } from '@ionic/vue'
import {
  calendarOutline,
  timeOutline,
  chevronBackOutline,
  chevronForwardOutline,
  chevronDownOutline
} from 'ionicons/icons'

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
]
const MONTH_NAMES_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
]
const WEEKDAY_LABELS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']

function toIsoDate(d) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export default {
  name: 'AppDateTimePicker',
  components: { IonIcon },
  props: {
    modelValue: { type: [String, Number], default: '' },
    mode: {
      type: String,
      default: 'date',
      validator: (v) => ['date', 'time'].includes(v)
    },
    controlId: { type: String, default: '' },
    name: { type: String, default: '' },
    placeholder: { type: String, default: '' },
    disabled: { type: Boolean, default: false },
    readonly: { type: Boolean, default: false },
    required: { type: Boolean, default: false },
    min: { type: [String, Number], default: undefined },
    max: { type: [String, Number], default: undefined },
    hasError: { type: Boolean, default: false },
    describedById: { type: String, default: undefined },
    sizeClass: { type: String, default: '' },
    inputClass: { type: String, default: '' }
  },
  emits: ['update:modelValue', 'change'],
  data() {
    const now = new Date()
    return {
      isOpen: false,
      openUpward: false,
      menuStyle: {},
      viewYear: now.getFullYear(),
      viewMonth: now.getMonth(),
      showMonthYearGrid: false,
      selectedHour: '08',
      selectedMinute: '00',
      calendarOutline,
      timeOutline,
      chevronBackOutline,
      chevronForwardOutline,
      chevronDownOutline,
      monthNamesShort: MONTH_NAMES_SHORT,
      weekdayLabels: WEEKDAY_LABELS
    }
  },
  computed: {
    displayText() {
      const val = String(this.modelValue || '').trim()
      if (!val) {
        return this.placeholder || (this.mode === 'time' ? 'Pilih jam...' : 'Pilih tanggal...')
      }
      if (this.mode === 'time') {
        return val.slice(0, 5)
      }
      const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(val)
      if (!match) return val
      const y = Number(match[1])
      const m = Number(match[2]) - 1
      const d = Number(match[3])
      return `${d} ${MONTH_NAMES_SHORT[m] || ''} ${y}`
    },
    currentMonthLabel() {
      return MONTH_NAMES[this.viewMonth] || ''
    },
    hoursList() {
      return Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'))
    },
    minutesList() {
      return Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'))
    },
    calendarCells() {
      const first = new Date(this.viewYear, this.viewMonth, 1)
      const mondayOffset = (first.getDay() + 6) % 7
      const startDate = new Date(this.viewYear, this.viewMonth, 1 - mondayOffset)
      const todayIso = toIsoDate(new Date())
      const minStr = this.min ? String(this.min).slice(0, 10) : ''
      const maxStr = this.max ? String(this.max).slice(0, 10) : ''

      const cells = []
      for (let i = 0; i < 42; i += 1) {
        const cur = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i)
        const iso = toIsoDate(cur)
        const disabled = Boolean((minStr && iso < minStr) || (maxStr && iso > maxStr))
        cells.push({
          iso,
          day: cur.getDate(),
          inMonth: cur.getMonth() === this.viewMonth,
          isToday: iso === todayIso,
          disabled
        })
      }
      return cells
    }
  },
  mounted() {
    window.addEventListener('resize', this.handleViewportChange)
    window.addEventListener('keydown', this.handleGlobalKeydown)
  },
  beforeUnmount() {
    window.removeEventListener('resize', this.handleViewportChange)
    window.removeEventListener('keydown', this.handleGlobalKeydown)
  },
  methods: {
    syncFromModel() {
      const val = String(this.modelValue || '').trim()
      if (this.mode === 'date') {
        const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(val)
        if (match) {
          this.viewYear = Number(match[1])
          this.viewMonth = Number(match[2]) - 1
        } else {
          const now = new Date()
          this.viewYear = now.getFullYear()
          this.viewMonth = now.getMonth()
        }
        this.showMonthYearGrid = false
      } else {
        const match = /^(\d{2}):(\d{2})/.exec(val)
        if (match) {
          this.selectedHour = match[1]
          this.selectedMinute = match[2]
        } else {
          this.selectedHour = '08'
          this.selectedMinute = '00'
        }
      }
    },
    toggle() {
      if (this.disabled || this.readonly) return
      if (this.isOpen) this.close()
      else this.open()
    },
    open() {
      this.syncFromModel()
      this.updatePosition()
      this.isOpen = true
      if (this.mode === 'time') {
        this.$nextTick(() => this.scrollTimeColumns())
      }
    },
    close() {
      this.isOpen = false
    },
    emitValue(val) {
      this.$emit('update:modelValue', val)
      this.$emit('change', { target: { value: val } })
    },
    shiftMonth(delta) {
      const next = new Date(this.viewYear, this.viewMonth + delta, 1)
      this.viewYear = next.getFullYear()
      this.viewMonth = next.getMonth()
    },
    selectMonth(mIdx) {
      this.viewMonth = mIdx
      this.showMonthYearGrid = false
    },
    selectDate(iso) {
      this.emitValue(iso)
      this.close()
    },
    pickToday() {
      const iso = toIsoDate(new Date())
      this.emitValue(iso)
      this.close()
    },
    clearValue() {
      this.emitValue('')
      this.close()
    },
    pickHour(h) {
      this.selectedHour = h
      this.emitValue(`${this.selectedHour}:${this.selectedMinute}`)
    },
    pickMinute(m) {
      this.selectedMinute = m
      this.emitValue(`${this.selectedHour}:${this.selectedMinute}`)
    },
    applyTimeString(str, shouldClose = false) {
      const [h, m] = str.split(':')
      this.selectedHour = h
      this.selectedMinute = m
      this.emitValue(str)
      if (shouldClose) this.close()
      else this.$nextTick(() => this.scrollTimeColumns())
    },
    pickNowTime() {
      const now = new Date()
      const h = String(now.getHours()).padStart(2, '0')
      const m = String(now.getMinutes()).padStart(2, '0')
      this.applyTimeString(`${h}:${m}`, true)
    },
    scrollTimeColumns() {
      const scrollActive = (col) => {
        if (!col) return
        const active = col.querySelector('.active')
        if (active) {
          col.scrollTop = Math.max(0, active.offsetTop - col.clientHeight / 2 + active.clientHeight / 2)
        }
      }
      scrollActive(this.$refs.hourColRef)
      scrollActive(this.$refs.minuteColRef)
    },
    updatePosition() {
      const trigger = this.$refs.triggerRef
      if (!trigger) return
      const rect = trigger.getBoundingClientRect()
      const vw = window.innerWidth
      const vh = window.innerHeight
      const margin = 12
      const gap = 6
      const width = this.mode === 'time' ? Math.min(248, vw - margin * 2) : Math.min(308, vw - margin * 2)
      const estimatedHeight = this.mode === 'time' ? 280 : 330

      const spaceBelow = vh - rect.bottom - margin - gap
      const spaceAbove = rect.top - margin - gap
      const openUpward = spaceBelow < estimatedHeight && spaceAbove > spaceBelow
      this.openUpward = openUpward

      const style = {
        position: 'fixed',
        width: `${width}px`,
        zIndex: 30001
      }

      if (openUpward) {
        style.bottom = `${Math.max(margin, vh - rect.top + gap)}px`
        style.top = 'auto'
      } else {
        style.top = `${Math.min(vh - margin - 200, rect.bottom + gap)}px`
        style.bottom = 'auto'
      }

      if (rect.left + width > vw - margin) {
        style.right = `${Math.max(margin, vw - rect.right)}px`
        style.left = 'auto'
      } else {
        style.left = `${Math.max(margin, rect.left)}px`
        style.right = 'auto'
      }

      this.menuStyle = style
    },
    handleViewportChange() {
      if (this.isOpen) this.updatePosition()
    },
    handleGlobalKeydown(event) {
      if (this.isOpen && event.key === 'Escape') {
        event.stopPropagation()
        this.close()
        this.$nextTick(() => this.$refs.triggerRef?.focus())
      }
    },
    focus() {
      this.$refs.triggerRef?.focus()
    }
  }
}
</script>
