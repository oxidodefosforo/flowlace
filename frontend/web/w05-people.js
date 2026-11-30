/* ---------- web: assignee pickers offer only people who may work on that project ----------
   Replaces personPicker() of the copied interface (same arguments). A person is offered when they are active and,
   if linked to a Flowlace account, that account is an active member of this company with access to the project.
   People without an account (planning resources) stay assignable as before. The server checks the same rule. */
function pickerProjectId(attrs) {
  const m = String(attrs || '').match(/data-ent="(\w+)" data-id="([^"]+)"/);
  if (!m) return null;
  if (m[1] === 'p') return m[2];
  if (m[1] === 't') { const t = S.tasks.find(x => x.id === m[2]); return t ? t.projectId : null; }
  if (m[1] === 'd') { const d = S.deliverables.find(x => x.id === m[2]); return d ? d.projectId : null; }
  return null;
}
function personAssignable(p, pid) {
  if (!p || p.active === false) return false;
  if (!p.userId) return true;
  const m = (SY.team || []).find(x => x.id === p.userId);
  if (!m) return false;
  return !pid || m.projects === null || m.projects.includes(pid);
}
function personPicker(id, value, attrs, inheritName, cls) {
  const pid = pickerProjectId(attrs);
  let o = inheritName !== undefined ? `<option value="">Project PM${inheritName ? ` (${esc(inheritName)})` : ''}</option>` : `<option value="">Unassigned</option>`;
  const list = S.people.filter(p => personAssignable(p, pid) || p.id === value).sort((a, b) => a.name.localeCompare(b.name));
  o += list.map(p => `<option value="${p.id}"${p.id === value ? ' selected' : ''}${personAssignable(p, pid) ? '' : ' disabled'}>${esc(p.name)}${personAssignable(p, pid) ? '' : ' (no access)'}</option>`).join('');
  if (can('resources.manage')) o += `<option value="__new">+ Add person…</option>`;
  return `<span class="pp"><select id="${id}" class="person-select ${cls || ''}" data-prev="${esc(value || '')}" ${attrs || ''}>${o}</select><span class="pp-new" hidden><input type="text" placeholder="Full name" aria-label="New person name" maxlength="60"><button type="button" class="btn sm primary" data-act="pp-add">Add</button><button type="button" class="btn sm ghost" data-act="pp-cancel">Cancel</button></span></span>`;
}
