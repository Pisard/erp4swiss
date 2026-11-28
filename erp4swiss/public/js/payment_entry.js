// ERP4Swiss - Payment Entry
// 1. "Chèque/N° de Référence" and its date are optional. Empty values are filled on save
//    (reference = payment entry number, date = posting date).
// 2. New payments get "Traite bancaire" (Bank Draft) as payment method by default.
// 3. "Enregistrer" saves AND submits (validates) the payment in one click.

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

	refresh(frm) {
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
	if (frm.__erp4swiss_mode_checked) return;
	frm.__erp4swiss_mode_checked = true;

	frappe.call({
		method: "erp4swiss.payment_entry.get_default_mode_of_payment",
		args: { company: frm.doc.company },
		callback(r) {
			if (r.message && frm.is_new() && !frm.doc.mode_of_payment) {
				frm.set_value("mode_of_payment", r.message);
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
