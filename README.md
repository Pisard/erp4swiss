## ERP4Swiss

ERPNext customisations for Switzerland.

### What it contains

| Item | Where | What it does |
|---|---|---|
| Print Format `QR_Sales_Invoice` | `erp4swiss/erp4swiss/print_format/qr_sales_invoice/` | French Sales Invoice (Facture) layout; address placed for a right-window envelope; prints `Reference` and `Concerne` when filled |
| Default print format | `erp4swiss/fixtures/property_setter.json` | Sales Invoice prints with `QR_Sales_Invoice` by default |
| Reference / Concerne fields | `erp4swiss/fixtures/custom_field.json` | Adds `Reference` and `Subject` to Sales Invoice (section "Reference Information") |
| "Envoyer par email" button | `erp4swiss/public/js/sales_invoice.js`, `erp4swiss/api.py` | On submitted Sales Invoices: opens the email window pre-filled (customer email, French text) with the invoice + QR slip PDF attached |
| Email Template `Facture (ERP4Swiss)` | `erp4swiss/fixtures/email_template.json` | French invoice email text, editable in ERPNext |
| Email footer | `erp4swiss/templates/emails/email_footer.html` | "Sent via ERP4SWISS" instead of "Sent via ERPNext"; no read-tracking image |
| Payment Entry reference optional | `erp4swiss/payment_entry.py`, `erp4swiss/public/js/payment_entry.js`, `fixtures/property_setter.json` | "Chèque/N° de Référence" and its date no longer mandatory; filled automatically (entry number / posting date) when empty |
| Payment Entry: default method + one-click | `erp4swiss/public/js/payment_entry.js`, `erp4swiss/payment_entry.py`, `erp4swiss/install.py` | New payments get "Traite bancaire" (Bank Draft) by default (created/linked to the company bank account on migrate if missing); button "Save & Submit" / "Enregistrer & Valider" saves and submits in one click |
| Line annotations | `fixtures/custom_field.json`, `print_format/qr_sales_invoice/` | Column "Annotation" in the item table of Quotation, Sales Order, Delivery Note and Sales Invoice (copied along when one is made from another). On the invoice it prints as a bold, underlined heading above that line (e.g. "ZONE N°1", "Pièce 1"). Print only: no effect on totals, VAT or the QR bill |
| A4 QR slip | `erp4swiss/overrides/qr_bill.py` | The QR slip page made by `swiss_accounting_software` is set to A4 (it is drawn as US Letter) |

### Requirements

- Frappe / ERPNext v16
- `swiss_accounting_software` installed on the site
- `Reference` and `Subject` fields on Sales Invoice are created by this app

### Installation

```bash
cd ~/frappe-bench
bench get-app https://github.com/Pisard/erp4swiss.git --branch main
bench --site <site-name> install-app erp4swiss
bench restart
```

### Update

```bash
cd ~/frappe-bench/apps/erp4swiss && git pull origin main
cd ~/frappe-bench && bench --site <site-name> migrate
bench restart
```

### Changing the print format

`QR_Sales_Invoice` is a standard print format: change it in
`erp4swiss/erp4swiss/print_format/qr_sales_invoice/qr_sales_invoice.json`
(update the `modified` timestamp to now), push, then run the update steps above.

### License

MIT
