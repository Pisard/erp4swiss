import frappe

# ERPNext makes "Reference No" and "Reference Date" mandatory on Payment Entries
# against a bank account. ERP4Swiss makes them optional: when left empty,
# they are filled automatically before ERPNext validates the entry.

# Default payment method for new Payment Entries ("Bank Draft" is shown as "Traite bancaire").
DEFAULT_MODE_OF_PAYMENT = ("Bank Draft", "Traite bancaire")


def fill_bank_reference(doc, method=None):
	"""Payment Entry before_validate."""
	if not doc.reference_no:
		doc.reference_no = doc.name
	if not doc.reference_date:
		doc.reference_date = doc.posting_date


@frappe.whitelist()
def get_default_mode_of_payment(company: str) -> str | None:
	"""The default payment method, only if it is enabled and has a bank/cash account for
	this company (ERPNext needs that account as soon as the method is selected)."""
	for mode in find_default_modes_of_payment():
		if not frappe.db.get_value("Mode of Payment", mode, "enabled"):
			continue
		if frappe.db.get_value(
			"Mode of Payment Account", {"parent": mode, "company": company}, "default_account"
		):
			return mode
	return None


def find_default_modes_of_payment() -> list[str]:
	"""Existing records matching DEFAULT_MODE_OF_PAYMENT, with their exact names as stored
	(e.g. "Traite Bancaire" - the database ignores upper/lower case when searching)."""
	names = []
	for candidate in DEFAULT_MODE_OF_PAYMENT:
		name = frappe.db.exists("Mode of Payment", candidate)
		if name and name not in names:
			names.append(name)
	return names
