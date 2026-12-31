export function downloadRafelInvoice(payment, companyName = "Client Organization") {
  if (!payment) return;

  const invoiceNo = payment.invoice_number || `REF-${payment.reference}`;
  const currency = payment.currency === "NGN" ? "₦" : `${payment.currency || "NGN"} `;
  const amount = Number(payment.amount || 0).toLocaleString("en-NG");
  const paidDate = new Date(payment.paid_at || payment.created_at || Date.now()).toLocaleDateString(
    "en-NG",
    { year: "numeric", month: "long", day: "numeric" }
  );

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${invoiceNo} — RAFEL Global Invoice</title>
  <style>
    body { font-family: Arial, sans-serif; color: #0d1b3e; margin: 0; padding: 36px; background: #fff; }
    .hdr { display: flex; justify-content: space-between; border-bottom: 3px solid #d4af37; padding-bottom: 18px; margin-bottom: 28px; }
    .brand { font-size: 24px; font-weight: 900; letter-spacing: 1px; color: #0d1b3e; }
    .sub { font-size: 11px; color: #b8860b; font-weight: 700; letter-spacing: 2px; text-transform: uppercase; }
    .meta { text-align: right; font-size: 13px; line-height: 1.6; }
    table { width: 100%; border-collapse: collapse; margin-top: 24px; font-size: 14px; }
    th { background: #0d1b3e; color: #fff; text-align: left; padding: 12px; }
    td { padding: 12px; border-bottom: 1px solid #e2e8f0; }
    .total { text-align: right; font-size: 18px; font-weight: 800; margin-top: 20px; }
    .note { margin-top: 40px; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 14px; }
    @media print { body { padding: 18px; } }
  </style>
</head>
<body>
  <div class="hdr">
    <div>
      <div class="brand">RAFEL</div>
      <div class="sub">Global Operations Platform</div>
      <div style="font-size:12px;color:#475569;margin-top:8px;">rafelglobal1@gmail.com</div>
    </div>
    <div class="meta">
      <div><strong>INVOICE</strong></div>
      <div>Invoice #: ${invoiceNo}</div>
      <div>Reference: ${payment.reference}</div>
      <div>Date: ${paidDate}</div>
      <div>Status: <strong style="text-transform:uppercase;">${payment.status}</strong></div>
    </div>
  </div>

  <div style="font-size:14px;margin-bottom:20px;">
    <div style="color:#64748b;font-size:12px;text-transform:uppercase;">Billed To</div>
    <div style="font-weight:700;font-size:16px;margin-top:4px;">${companyName}</div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Description</th>
        <th style="text-align:right;">Amount</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>RAFEL Global Subscription (${payment.purpose || "subscription"})</td>
        <td style="text-align:right;font-weight:700;">${currency}${amount}</td>
      </tr>
    </tbody>
  </table>

  <div class="total">Total Paid: ${currency}${amount}</div>

  <div class="note">
    This invoice is generated from verified RAFEL Global payment records. Emergency panic reporting remains protected regardless of billing status.
  </div>

  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`;

  const win = window.open("", "_blank", "width=820,height=900");
  if (!win) {
    alert("Please allow pop-ups to download or print your invoice.");
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
}