import frappe

from erp4swiss.payment_entry import DEFAULT_MODE_OF_PAYMENT


def after_install():
	ensure_default_mode_of_payment()


def after_migrate():
	ensure_default_mode_of_payment()


def ensure_default_mode_of_payment():
	"""Make sure the payment method "Traite bancaire" (Bank Draft) exists and has a bank
	account for every company. An existing method is reused, never renamed or re-enabled,
	and accounts that are already set are never changed."""
	mode = next((m for m in DEFAULT_MODE_OF_PAYMENT if frappe.db.exists("Mode of Payment", m)), None)

	if not mode:
		# ERPNext names this method in the site language when it is set up.
		lang = frappe.db.get_single_value("System Settings", "language") or ""
		mode = "Traite bancaire" if lang.startswith("fr") else "Bank Draft"
		frappe.get_doc(
			{"doctype": "Mode of Payment", "mode_of_payment": mode, "type": "Bank", "enabled": 1}
		).insert(ignore_permissions=True)

	doc = frappe.get_doc("Mode of Payment", mode)
	companies_with_account = {row.company for row in doc.accounts}
	added = False

	for company in frappe.get_all("Company", pluck="name"):
		if company in companies_with_account:
			continue
		account = get_company_bank_account(company)
		if account:
			doc.append("accounts", {"company": company, "default_account": account})
			added = True

	if added:
		doc.save(ignore_permissions=True)


def get_company_bank_account(company: str) -> str | None:
	"""The company's default bank account, or its only bank account. None if unclear."""
	account = frappe.db.get_value("Company", company, "default_bank_account")
	if account:
		return account

	accounts = frappe.get_all(
		"Account",
		filters={"company": company, "account_type": "Bank", "is_group": 0, "disabled": 0},
		pluck="name",
	)
	return accounts[0] if len(accounts) == 1 else None
