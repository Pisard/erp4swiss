// ERP4Swiss - Payment Entry
// 1. "Chèque/N° de Référence" and its date are optional. Empty values are filled on save
//    (reference = payment entry number, date = posting date).
// 2. New payments get "Traite bancaire" (Bank Draft) as payment method by default.
// 3. The "Save" button is labelled "Save & Submit" ("Enregistrer & Valider") and saves AND
//    submits (validates) the payment in one click.

const ERP4SWISS_OPTIONAL_FIELDS = ["reference_no", "reference_date"];

frappe.ui.form.on("Payment Entry", {
	setup(frm) {
		// ERPNext switches these two fields to mandatory when a bank account is selected.
		const toggle_reqd = frm.toggle_reqd.bind(frm);
		frm.toggle_reqd = function (fields, value) {
			const list = Array.isArray(fields) ? fields : [fields];
			const others = list.filter((f) => !ERP4SWISS_OPTIONAL_FIELDS.includes(f));
			const ours = list.filter((f) => ERP4SWISS_OPTIONAL_FIELDS.includes(f));
			if (ours.length) toggle_reqd(ours, 0);
			if (others.length) toggle_reqd(others, value);
		};
	},

	onload(frm) {
		erp4swiss_relabel_save_button(frm);
	},

	refresh(frm) {
		erp4swiss_relabel_save_button(frm);
		erp4swiss_set_default_mode_of_payment(frm);
	},

	company(frm) {
		// The company may be chosen after the form opened.
		erp4swiss_set_default_mode_of_payment(frm);
	},

	after_save(frm) {
		// Runs after every save; only a saved draft is submitted, so this never loops.
		if (frm.doc.docstatus !== 0 || !frm.perm?.[0]?.submit) return;
		setTimeout(() => frappe.after_ajax(() => erp4swiss_submit_now(frm)), 0);
	},
});

function erp4swiss_set_default_mode_of_payment(frm) {
	if (!frm.is_new() || frm.doc.mode_of_payment || !frm.doc.company) return;
	// Frappe reuses the same form for every new Payment Entry: check once per record and company.
	const key = frm.doc.name + "|" + frm.doc.company;
	if (frm.__erp4swiss_mode_checked === key) return;
	frm.__erp4swiss_mode_checked = key;

	frappe.call({
		method: "erp4swiss.payment_entry.get_default_mode_of_payment",
		args: { company: frm.doc.company },
		callback(r) {
			const d = r.message;
			if (!d || !frm.is_new() || frm.doc.mode_of_payment) return;
			if (d.has_account) {
				// ERPNext also fills the bank account linked to this payment method.
				frm.set_value("mode_of_payment", d.mode);
			} else {
				// No account for this company in the payment method: show the method
				// without ERPNext's account lookup (which would raise an error).
				frm.doc.mode_of_payment = d.mode;
				frm.refresh_field("mode_of_payment");
			}
		},
	});
}

function erp4swiss_submit_now(frm) {
	// Same as ERPNext's "Submit", without the "Permanently Submit?" confirmation.
	if (frm.doc.docstatus !== 0 || frm.is_dirty()) return;
	frappe.validated = true;
	frm.script_manager.trigger("before_submit").then(() => {
		if (!frappe.validated) return;
		frm.save("Submit", (r) => {
			if (!r.exc) {
				frappe.utils.play_sound("submit");
				frm.script_manager.trigger("on_submit");
			}
		});
	});
}

function erp4swiss_relabel_save_button(frm) {
	// Frappe's toolbar sets the "Save" button again whenever the form changes, so the
	// label is adjusted each time it is set - for this Payment Entry form only.
	if (!frm.page || frm.page.__erp4swiss_relabel) return;
	frm.page.__erp4swiss_relabel = true;

	const set_primary_action = frm.page.set_primary_action.bind(frm.page);
	frm.page.set_primary_action = function (label, click, icon, working_label) {
		if (label === __("Save") && frm.doc?.docstatus === 0 && frm.perm?.[0]?.submit) {
			label = __("Save") + " & " + __("Submit");
		}
		return set_primary_action(label, click, icon, working_label);
	};
	frm.toolbar?.set_primary_action?.(true);
}
