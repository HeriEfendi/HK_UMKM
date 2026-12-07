import { reactive } from 'vue'

const dialogState = reactive({
  isOpen: false,
  mode: 'alert', // 'alert' | 'confirm'
  title: '',
  message: '',
  confirmText: 'OK',
  cancelText: 'Batal',
  variant: 'primary', // 'primary' | 'danger' | 'warning' | 'success'
  resolve: null
})

const toastState = reactive({
  items: []
})

let toastUid = 0

export function showConfirm(options = {}) {
  const opts = typeof options === 'string' ? { message: options } : options
  if (dialogState.isOpen && typeof dialogState.resolve === 'function') {
    dialogState.resolve(false)
  }

  return new Promise((resolve) => {
    dialogState.mode = 'confirm'
    dialogState.title = opts.title || 'Konfirmasi'
    dialogState.message = opts.message || ''
    dialogState.confirmText = opts.confirmText || 'Ya, Lanjutkan'
    dialogState.cancelText = opts.cancelText || 'Batal'
    dialogState.variant = opts.variant || 'danger'
    dialogState.resolve = resolve
    dialogState.isOpen = true
  })
}

export function showAlert(options = {}) {
  const opts = typeof options === 'string' ? { message: options } : options
  if (dialogState.isOpen && typeof dialogState.resolve === 'function') {
    dialogState.resolve(false)
  }

  return new Promise((resolve) => {
    dialogState.mode = 'alert'
    dialogState.title = opts.title || 'Informasi'
    dialogState.message = opts.message || ''
    dialogState.confirmText = opts.confirmText || 'Mengerti'
    dialogState.cancelText = ''
    dialogState.variant = opts.variant || 'primary'
    dialogState.resolve = resolve
    dialogState.isOpen = true
  })
}

export function closeAppDialog(result = false) {
  const resolver = dialogState.resolve
  dialogState.isOpen = false
  dialogState.resolve = null
  if (typeof resolver === 'function') {
    resolver(dialogState.mode === 'confirm' ? Boolean(result) : undefined)
  }
}

export function showAppToast(message, color = 'success', duration = 2600) {
  const id = ++toastUid
  toastState.items.push({ id, message, color })
  if (duration > 0) {
    setTimeout(() => {
      dismissAppToast(id)
    }, duration)
  }
  return id
}

export function dismissAppToast(id) {
  const idx = toastState.items.findIndex((t) => t.id === id)
  if (idx >= 0) {
    toastState.items.splice(idx, 1)
  }
}

export function useAppDialog() {
  return {
    dialogState,
    toastState,
    showConfirm,
    showAlert,
    closeAppDialog,
    showToast: showAppToast,
    dismissToast: dismissAppToast
  }
}
