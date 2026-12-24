import React from 'react';
import { Document, Page, StyleSheet, Text, View, renderToBuffer } from '@react-pdf/renderer';
import { formatIDR } from './domain/money';
import { formatWibDate, formatWibDateTime } from './domain/wib';
import type { BankAccountSetting } from './settings';

const styles = StyleSheet.create({
  page: {
    padding: 36,
    fontSize: 9,
    color: '#2E2E32',
    fontFamily: 'Helvetica',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 1.5,
    borderBottomColor: '#B82026',
    paddingBottom: 12,
    marginBottom: 18,
  },
  brand: {
    fontSize: 18,
    fontFamily: 'Helvetica-Bold',
    color: '#1A1A1A',
  },
  tagline: {
    fontSize: 9,
    color: '#B82026',
    marginTop: 2,
  },
  metaRight: {
    textAlign: 'right',
    fontSize: 8.5,
    color: '#666670',
  },
  docTitle: {
    fontSize: 13,
    fontFamily: 'Helvetica-Bold',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
    marginBottom: 16,
  },
  infoBox: {
    flex: 1,
    padding: 10,
    backgroundColor: '#F8F8FA',
    borderWidth: 1,
    borderColor: '#E6E6EB',
  },
  label: {
    fontSize: 7.5,
    color: '#666670',
    marginBottom: 3,
    textTransform: 'uppercase',
  },
  bold: {
    fontFamily: 'Helvetica-Bold',
    color: '#1A1A1A',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#1A1A1A',
    color: '#FFFFFF',
    paddingVertical: 6,
    paddingHorizontal: 8,
    fontFamily: 'Helvetica-Bold',
    fontSize: 8,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E6E6EB',
    paddingVertical: 6,
    paddingHorizontal: 8,
    fontSize: 8.5,
  },
  colSku: { width: '16%' },
  colName: { width: '36%' },
  colQty: { width: '12%', textAlign: 'right' },
  colPrice: { width: '18%', textAlign: 'right' },
  colTotal: { width: '18%', textAlign: 'right' },
  totalsWrap: {
    marginTop: 14,
    marginLeft: '55%',
    borderTopWidth: 1,
    borderTopColor: '#E6E6EB',
    paddingTop: 8,
  },
  totalLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  grandTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1.5,
    borderTopColor: '#1A1A1A',
    paddingTop: 6,
    marginTop: 4,
    fontFamily: 'Helvetica-Bold',
    fontSize: 10.5,
    color: '#1A1A1A',
  },
  footer: {
    marginTop: 28,
    borderTopWidth: 1,
    borderTopColor: '#E6E6EB',
    paddingTop: 10,
    fontSize: 8,
    color: '#666670',
  },
});

export interface OrderPdfPayload {
  kind: 'PO' | 'INVOICE' | 'SURAT_JALAN';
  orderNumber: string;
  createdAt: Date;
  dueDate?: Date | null;
  statusLabel: string;
  customerPoNumber?: string | null;
  companyName: string;
  npwp?: string | null;
  shippingAddressText: string;
  billingAddressText: string;
  courierName?: string | null;
  trackingNumber?: string | null;
  items: Array<{
    sku: string;
    name: string;
    unit: string;
    quantity: number;
    unitPrice: string;
    lineTotal: string;
  }>;
  subtotal: string;
  dppAmount: string;
  taxRatePercent: string;
  taxAmount: string;
  shippingCost: string;
  shippingConfirmed: boolean;
  grandTotal: string;
  sellerName: string;
  sellerAddress?: string | null;
  sellerNpwp?: string | null;
  sellerWhatsapp: string;
  bankAccounts: BankAccountSetting[];
  notes?: string | null;
}

export async function renderOrderPdfBuffer(data: OrderPdfPayload): Promise<Buffer> {
  const isDeliveryNote = data.kind === 'SURAT_JALAN';
  const docTitle =
    data.kind === 'PO'
      ? 'RINGKASAN PESANAN (PO)'
      : data.kind === 'INVOICE'
        ? 'FAKTUR PENJUALAN (INVOICE)'
        : 'SURAT JALAN PENGIRIMAN';

  const doc = (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>{data.sellerName}</Text>
            <Text style={styles.tagline}>Hospitality Supplier</Text>
            {data.sellerAddress ? <Text>{data.sellerAddress}</Text> : null}
            {data.sellerNpwp ? <Text>NPWP: {data.sellerNpwp}</Text> : null}
            <Text>WhatsApp: {data.sellerWhatsapp}</Text>
          </View>
          <View style={styles.metaRight}>
            <Text style={styles.docTitle}>{docTitle}</Text>
            <Text>No: {data.orderNumber}</Text>
            <Text>Tanggal: {formatWibDateTime(data.createdAt)}</Text>
            {data.dueDate && data.kind === 'INVOICE' ? (
              <Text>Jatuh Tempo: {formatWibDate(data.dueDate)}</Text>
            ) : null}
            {data.customerPoNumber ? <Text>PO Pelanggan: {data.customerPoNumber}</Text> : null}
            <Text>Status: {data.statusLabel}</Text>
          </View>
        </View>

        <View style={styles.sectionRow}>
          <View style={styles.infoBox}>
            <Text style={styles.label}>Kepada / Penagihan</Text>
            <Text style={styles.bold}>{data.companyName}</Text>
            {data.npwp ? <Text>NPWP: {data.npwp}</Text> : null}
            <Text>{data.billingAddressText}</Text>
          </View>
          <View style={styles.infoBox}>
            <Text style={styles.label}>Alamat Pengiriman</Text>
            <Text>{data.shippingAddressText}</Text>
            {data.courierName ? <Text>Armada/Kurir: {data.courierName}</Text> : null}
            {data.trackingNumber ? <Text>Resi/No. SJ: {data.trackingNumber}</Text> : null}
          </View>
        </View>

        <View style={styles.tableHeader}>
          <Text style={styles.colSku}>SKU</Text>
          <Text style={styles.colName}>Nama Produk</Text>
          <Text style={styles.colQty}>Jumlah</Text>
          {!isDeliveryNote ? <Text style={styles.colPrice}>Harga Satuan</Text> : null}
          {!isDeliveryNote ? <Text style={styles.colTotal}>Subtotal</Text> : null}
        </View>

        {data.items.map((item, idx) => (
          <View key={`${item.sku}-${idx}`} style={styles.tableRow}>
            <Text style={styles.colSku}>{item.sku}</Text>
            <Text style={styles.colName}>{item.name}</Text>
            <Text style={styles.colQty}>
              {item.quantity} {item.unit}
            </Text>
            {!isDeliveryNote ? (
              <Text style={styles.colPrice}>{formatIDR(item.unitPrice)}</Text>
            ) : null}
            {!isDeliveryNote ? (
              <Text style={styles.colTotal}>{formatIDR(item.lineTotal)}</Text>
            ) : null}
          </View>
        ))}

        {!isDeliveryNote ? (
          <View style={styles.totalsWrap}>
            <View style={styles.totalLine}>
              <Text>Subtotal</Text>
              <Text>{formatIDR(data.subtotal)}</Text>
            </View>
            <View style={styles.totalLine}>
              <Text>DPP</Text>
              <Text>{formatIDR(data.dppAmount)}</Text>
            </View>
            <View style={styles.totalLine}>
              <Text>PPN ({data.taxRatePercent}%)</Text>
              <Text>{formatIDR(data.taxAmount)}</Text>
            </View>
            <View style={styles.totalLine}>
              <Text>Ongkos Kirim</Text>
              <Text>
                {data.shippingConfirmed ? formatIDR(data.shippingCost) : 'Dikonfirmasi Admin'}
              </Text>
            </View>
            <View style={styles.grandTotal}>
              <Text>Total Tagihan</Text>
              <Text>{formatIDR(data.grandTotal)}</Text>
            </View>
          </View>
        ) : null}

        {isDeliveryNote ? (
          <View style={[styles.sectionRow, { marginTop: 40 }]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.bold}>Pengirim ({data.sellerName})</Text>
              <Text style={{ marginTop: 42 }}>__________________________</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.bold}>Penerima ({data.companyName})</Text>
              <Text style={{ marginTop: 42 }}>__________________________</Text>
            </View>
          </View>
        ) : null}

        {!isDeliveryNote && data.bankAccounts.length > 0 ? (
          <View style={{ marginTop: 18 }}>
            <Text style={styles.label}>Rekening Pembayaran Resmi</Text>
            {data.bankAccounts.map((bank, idx) => (
              <Text key={`${bank.bankName}-${idx}`}>
                {bank.bankName} — {bank.accountNumber} a.n. {bank.accountHolder}
              </Text>
            ))}
          </View>
        ) : null}

        {data.notes ? (
          <View style={{ marginTop: 12 }}>
            <Text style={styles.label}>Catatan</Text>
            <Text>{data.notes}</Text>
          </View>
        ) : null}

        <View style={styles.footer}>
          <Text>
            Dokumen diterbitkan secara resmi oleh {data.sellerName} — Hospitality Supplier. Hubungi
            WhatsApp {data.sellerWhatsapp} untuk konfirmasi pengiriman atau pembayaran.
          </Text>
        </View>
      </Page>
    </Document>
  );

  const raw = await renderToBuffer(doc);
  return Buffer.from(raw);
}

export interface QuotationPdfPayload {
  quotationNumber: string;
  rfqNumber: string;
  createdAt: Date;
  validUntil: Date;
  companyName: string;
  contactName: string;
  items: Array<{
    sku: string;
    name: string;
    unit: string;
    quantity: number;
    unitPrice: string;
    lineTotal: string;
  }>;
  subtotal: string;
  dppAmount: string;
  taxRatePercent: string;
  taxAmount: string;
  shippingCost: string;
  grandTotal: string;
  notes?: string | null;
  sellerName: string;
  sellerWhatsapp: string;
}

export async function renderQuotationPdfBuffer(data: QuotationPdfPayload): Promise<Buffer> {
  const doc = (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>{data.sellerName}</Text>
            <Text style={styles.tagline}>Hospitality Supplier</Text>
            <Text>WhatsApp: {data.sellerWhatsapp}</Text>
          </View>
          <View style={styles.metaRight}>
            <Text style={styles.docTitle}>SURAT PENAWARAN HARGA</Text>
            <Text>No. Penawaran: {data.quotationNumber}</Text>
            <Text>Ref. RFQ: {data.rfqNumber}</Text>
            <Text>Tanggal: {formatWibDate(data.createdAt)}</Text>
            <Text>Berlaku Hingga: {formatWibDate(data.validUntil)}</Text>
          </View>
        </View>

        <View style={styles.infoBox}>
          <Text style={styles.label}>Ditujukan Kepada</Text>
          <Text style={styles.bold}>{data.companyName}</Text>
          <Text>Up. {data.contactName}</Text>
        </View>

        <View style={[styles.tableHeader, { marginTop: 14 }]}>
          <Text style={styles.colSku}>SKU</Text>
          <Text style={styles.colName}>Nama Produk</Text>
          <Text style={styles.colQty}>Jumlah</Text>
          <Text style={styles.colPrice}>Harga Satuan</Text>
          <Text style={styles.colTotal}>Subtotal</Text>
        </View>

        {data.items.map((item, idx) => (
          <View key={`${item.sku}-${idx}`} style={styles.tableRow}>
            <Text style={styles.colSku}>{item.sku}</Text>
            <Text style={styles.colName}>{item.name}</Text>
            <Text style={styles.colQty}>
              {item.quantity} {item.unit}
            </Text>
            <Text style={styles.colPrice}>{formatIDR(item.unitPrice)}</Text>
            <Text style={styles.colTotal}>{formatIDR(item.lineTotal)}</Text>
          </View>
        ))}

        <View style={styles.totalsWrap}>
          <View style={styles.totalLine}>
            <Text>Subtotal</Text>
            <Text>{formatIDR(data.subtotal)}</Text>
          </View>
          <View style={styles.totalLine}>
            <Text>DPP</Text>
            <Text>{formatIDR(data.dppAmount)}</Text>
          </View>
          <View style={styles.totalLine}>
            <Text>PPN ({data.taxRatePercent}%)</Text>
            <Text>{formatIDR(data.taxAmount)}</Text>
          </View>
          <View style={styles.totalLine}>
            <Text>Ongkos Kirim</Text>
            <Text>{formatIDR(data.shippingCost)}</Text>
          </View>
          <View style={styles.grandTotal}>
            <Text>Total Penawaran</Text>
            <Text>{formatIDR(data.grandTotal)}</Text>
          </View>
        </View>

        {data.notes ? (
          <View style={{ marginTop: 14 }}>
            <Text style={styles.label}>Syarat & Catatan</Text>
            <Text>{data.notes}</Text>
          </View>
        ) : null}
      </Page>
    </Document>
  );

  const raw = await renderToBuffer(doc);
  return Buffer.from(raw);
}
