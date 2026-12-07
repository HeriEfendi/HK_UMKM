import { db } from '../../../db/schema'
import { ProductRepository } from '../../../db/repositories'

export function formatPaymentMethodLabel(method) {
  switch (method) {
    case 'cash': return 'Tunai'
    case 'qris': return 'QRIS'
    case 'transfer': return 'Transfer Bank'
    case 'card': return 'Debit / Kartu'
    case 'credit': return 'Kasbon / Tempo'
    default: return method || 'Tunai'
  }
}

export async function processPosCheckout({
  cartItems,
  subtotal,
  discountValue,
  discountType,
  discountAmount,
  taxAmount,
  taxRate,
  grandTotal,
  paymentMethod,
  amountPaid,
  targetAccountId,
  targetAccountName,
  paymentReference,
  customerId,
  customerName,
  customerPhone,
  dueDate,
  notes,
  paperWidth,
  cashierName
}) {
  if (!Array.isArray(cartItems) || cartItems.length === 0) {
    throw new Error('Keranjang belanja masih kosong.')
  }

  const paid = Math.max(0, Number(amountPaid || 0))
  const total = Math.max(0, Number(grandTotal || 0))
  const isCredit = paymentMethod === 'credit'

  if (!isCredit && paid < total) {
    throw new Error('Nominal pembayaran masih kurang dari total tagihan.')
  }
  if (isCredit && !String(customerName || '').trim()) {
    throw new Error('Nama pelanggan wajib diisi untuk transaksi Kasbon / Tempo.')
  }

  const normalizedPaid = isCredit ? Math.min(paid, total) : paid
  const changeAmount = isCredit ? 0 : Math.max(0, normalizedPaid - total)
  const netCashReceived = isCredit ? normalizedPaid : total
  const remainingDebt = isCredit ? Math.max(0, total - normalizedPaid) : 0
  const paymentStatus = isCredit
    ? (remainingDebt <= 0 ? 'paid' : (normalizedPaid > 0 ? 'partial' : 'unpaid'))
    : 'paid'

  const totalCostCalc = cartItems.reduce(
    (sum, c) => sum + (Number(c.costPrice || 0) * Number(c.quantity || 0)),
    0
  )

  const nowIso = new Date().toISOString()
  const todayDateStr = nowIso.slice(0, 10)

  const tables = [
    db.table('products'),
    db.table('sales'),
    db.table('stockMutations'),
    db.table('saving_transactions'),
    db.table('debts')
  ]

  return await db.transaction('rw', tables, async () => {
    // 1. Validate latest stock for all items inside transaction
    const verifiedProducts = new Map()
    for (const item of cartItems) {
      const prod = await db.table('products').get(item.id)
      if (!prod || Number(prod.stock || 0) < Number(item.quantity || 0)) {
        throw new Error(`Stok "${item.name}" tidak mencukupi (sisa ${prod ? prod.stock : 0}).`)
      }
      verifiedProducts.set(item.id, prod)
    }

    // 2. Insert sale record first to get generated INV ID
    const salePayload = {
      items: cartItems.map((c) => ({
        productId: c.id,
        name: c.name,
        price: Number(c.price || 0),
        costPrice: Number(c.costPrice || 0),
        quantity: Number(c.quantity || 0)
      })),
      subtotal: Number(subtotal || 0),
      discount: Number(discountValue || 0),
      discountType: discountType || 'percent',
      discountAmount: Number(discountAmount || 0),
      taxAmount: Number(taxAmount || 0),
      taxRate: Number(taxRate || 0),
      totalAmount: total,
      totalCost: totalCostCalc,
      profit: total - totalCostCalc,
      paymentMethod,
      paymentStatus,
      amountPaid: normalizedPaid,
      changeAmount,
      remainingAmount: remainingDebt,
      targetAccountId: targetAccountId ? Number(targetAccountId) : null,
      targetAccountName: targetAccountName || '',
      paymentReference: String(paymentReference || '').trim(),
      customerId: customerId || null,
      customerName: String(customerName || '').trim(),
      customerPhone: String(customerPhone || '').trim(),
      dueDate: isCredit ? (dueDate || null) : null,
      notes: String(notes || '').trim(),
      paperWidth: paperWidth || '58mm',
      cashierName: String(cashierName || '').trim() || 'Kasir',
      savingTxId: null,
      debtId: null,
      createdAt: nowIso
    }

    const saleId = await db.table('sales').add(salePayload)

    // 3. Deduct stock & record stock mutations
    for (const item of cartItems) {
      const prod = verifiedProducts.get(item.id)
      const beforeStock = Number(prod.stock || 0)
      const qty = Number(item.quantity || 0)
      const afterStock = Math.max(0, beforeStock - qty)

      await db.table('products').update(item.id, { stock: afterStock })
      await db.table('stockMutations').add({
        productId: item.id,
        type: 'sale',
        changeQuantity: -qty,
        beforeStock,
        afterStock,
        notes: `Penjualan POS INV-${saleId}`,
        createdAt: nowIso
      })
    }

    // 4. Record real cash/bank/e-wallet inflow in saving_transactions if target account selected
    let savingTxId = null
    if (netCashReceived > 0 && targetAccountId) {
      const methodLabel = formatPaymentMethodLabel(paymentMethod)
      const refSuffix = salePayload.paymentReference ? ` (Ref: ${salePayload.paymentReference})` : ''
      const custSuffix = salePayload.customerName ? ` - ${salePayload.customerName}` : ''
      savingTxId = await db.table('saving_transactions').add({
        accountId: Number(targetAccountId),
        type: 'DEPOSIT',
        amount: netCashReceived,
        date: todayDateStr,
        category: 'Penjualan POS',
        description: `POS INV-${saleId} [${methodLabel}]${custSuffix}${refSuffix}`,
        createdAt: nowIso
      })
    }

    // 5. Record real receivable in debts if paymentMethod === 'credit' and remaining > 0
    let debtId = null
    if (isCredit && remainingDebt > 0) {
      const installments = normalizedPaid > 0
        ? [{
            id: Date.now(),
            date: todayDateStr,
            amount: normalizedPaid,
            notes: `DP Awal POS INV-${saleId}`
          }]
        : []

      debtId = await db.table('debts').add({
        type: 'receivable',
        lender: salePayload.customerName,
        phone: salePayload.customerPhone || '',
        amount: total,
        paidAmount: normalizedPaid,
        dueDate: dueDate || null,
        paymentType: 'full',
        installmentFrequency: null,
        payDayOfMonth: null,
        installmentAmount: null,
        installments,
        status: 'Belum Lunas',
        notes: `Piutang Penjualan POS INV-${saleId}${salePayload.notes ? ` - ${salePayload.notes}` : ''}`,
        createdAt: nowIso
      })
    }

    if (savingTxId || debtId) {
      await db.table('sales').update(saleId, { savingTxId, debtId })
    }

    return {
      id: saleId,
      ...salePayload,
      savingTxId,
      debtId
    }
  })
}

export async function deletePosSaleWithRollback(sale, restoreStock = true) {
  if (!sale || !sale.id) return

  const tables = [
    db.table('products'),
    db.table('sales'),
    db.table('stockMutations'),
    db.table('saving_transactions'),
    db.table('debts')
  ]

  const nowIso = new Date().toISOString()

  await db.transaction('rw', tables, async () => {
    if (restoreStock && Array.isArray(sale.items)) {
      for (const item of sale.items) {
        const prod = await ProductRepository.getById(item.productId)
        if (prod) {
          const beforeStock = Number(prod.stock || 0)
          const qty = Number(item.quantity || 0)
          const afterStock = beforeStock + qty
          await db.table('products').update(prod.id, { stock: afterStock })
          await db.table('stockMutations').add({
            productId: prod.id,
            type: 'return',
            changeQuantity: qty,
            beforeStock,
            afterStock,
            notes: `Pembatalan POS INV-${sale.id}`,
            createdAt: nowIso
          })
        }
      }
    }

    if (sale.savingTxId) {
      await db.table('saving_transactions').delete(sale.savingTxId)
    }
    if (sale.debtId) {
      await db.table('debts').delete(sale.debtId)
    }
    await db.table('sales').delete(sale.id)
  })
}
