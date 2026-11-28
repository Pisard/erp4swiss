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
def get_default_mode_of_payment(company: str) -> dict | None:
	"""The default payment method (if it exists and is enabled) and whether it has a
	bank/cash account for this company. ERPNext fills that account as soon as the method
	is selected, and shows an error if it is missing - so the form only lets ERPNext do
	that when has_account is true."""
	modes = [m for m in find_default_modes_of_payment() if frappe.db.get_value("Mode of Payment", m, "enabled")]
	for mode in modes:
		if frappe.db.get_value(
			"Mode of Payment Account", {"parent": mode, "company": company}, "default_account"
		):
			return {"mode": mode, "has_account": True}
	if modes:
		return {"mode": modes[0], "has_account": False}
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
