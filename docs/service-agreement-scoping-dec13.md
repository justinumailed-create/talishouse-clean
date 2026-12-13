# Service Agreement: scoping note (Ralf, Dec 13)

Today: /talisu/contract is a DocuSign-style sign page (ContractSigner, app/talisu/contract/actions.ts). It is gated by an agent/associate code (Aishaa, Websterr, TP- codes), held in memory only, and the signed status comes from the server. 19 blanks plus checkboxes are required, Ralf's signature is fixed, initials are entered once. Signed agreements are stored per FAST Code and listed in /admin/contracts. The registration gate (pmc-gate) and Do More both lead to it.
For Bruce-like projects only: it needs its own entry (not the general Do More/Register flow), a PDF form step first (fill and download or upload), then the existing e-signature step.
Per-person access needs an access table (person, agreement, granted_by, expires), a code or link issued per person, and an admin level above Arun and Ralf (a super-admin role) that grants and revokes it; today there is no such role.
Not built in this batch: the PDF form, the stricter access control, and any change to the pmc-gate registration dependency.
