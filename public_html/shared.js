/* Canonical JSON: object keys sorted, so two records with the same content always serialise identically.
   Used by the client (to detect what changed) and by the store (to recognise identical concurrent writes).
   Loaded with require() in Node/Electron main, and as a plain script in the renderer (window.FlowlaceShared). */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.FlowlaceShared = Object.assign(root.FlowlaceShared || {}, api);
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  function canon(v) {
    if (v === undefined || typeof v === 'function') return 'null';
    if (v === null || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    const keys = Object.keys(v).filter(k => v[k] !== undefined && typeof v[k] !== 'function').sort();
    return '{' + keys.map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
  }
  function sameData(a, b) { return canon(a) === canon(b); }
  return { canon, sameData };
});

/* Flowlace data model as stored in a workspace: which parts of the application state are shared records,
   which are personal, who may change them, and how a write operation is validated.
   Same file in the server, the Electron main process and the renderer (window.FlowlaceShared). */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.FlowlaceShared = Object.assign(root.FlowlaceShared || {}, api);
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  /* Shape version of the application data (S.version in the web build). Stored in the workspace. */
  const DATA_VERSION = 4;
  /* Lists of records with a stable id. One stored record per item. */
  const COLLECTIONS = ['people', 'roles', 'phases', 'services', 'projects', 'deliverables', 'tasks', 'projectPhases', 'projectTeams', 'assignments', 'capacityOverrides'];
  /* Single objects (one record each, id "_"). */
  const SINGLETONS = ['branding', 'company', 'defaults', 'resMeeting', 'workflow', 'workflowDraft'];
  const SINGLETON_ID = '_';
  /* Per-user state: never stored as shared records and never visible to other users. */
  const PERSONAL = ['views', 'favorites'];
  /* Company configuration: in a Company workspace only administrators may change it. */
  const ADMIN_ONLY = ['roles', 'phases', 'services', 'projectTeams', 'branding', 'company', 'defaults', 'workflow', 'workflowDraft'];
  /* Records that must point to an existing project. */
  const PROJECT_CHILDREN = ['deliverables', 'tasks', 'projectPhases', 'assignments'];
  const REQUIRED = {
    people: { name: 'string' }, roles: { name: 'string' }, phases: { name: 'string' }, services: { name: 'string' }, projects: { name: 'string' },
    deliverables: { projectId: 'string' }, tasks: { projectId: 'string', name: 'string' },
    projectPhases: { projectId: 'string', phaseId: 'string' }, projectTeams: { name: 'string' },
    assignments: { projectId: 'string', personId: 'string' }, capacityOverrides: { personId: 'string' }
  };
  const ID_RE = /^[A-Za-z0-9_.:-]{1,120}$/;
  const MAX_RECORD = 2 * 1024 * 1024;           // 2 MB per record
  const MAX_SINGLETON = 12 * 1024 * 1024;       // company / branding may hold logo images
  const MAX_OPS = 50000;

  const isColl = c => COLLECTIONS.includes(c);
  const isSingleton = c => SINGLETONS.includes(c);
  const isAdminOnly = c => ADMIN_ONLY.includes(c);
  const plain = v => v !== null && typeof v === 'object' && !Array.isArray(v);

  /* Validates the form of one operation. Returns an error message or null. Content rules that need the database
     (versions, existing parents) are checked by the store inside the transaction. */
  function checkOp(op, sizeOf) {
    if (!plain(op)) return 'Each operation must be an object.';
    const { type, coll, id } = op;
    if (!['put', 'del', 'move'].includes(type)) return `Unknown operation type "${type}".`;
    if (!isColl(coll) && !isSingleton(coll)) return `Unknown collection "${coll}".`;
    if (isSingleton(coll) ? id !== SINGLETON_ID : !(typeof id === 'string' && ID_RE.test(id))) return `Invalid id for ${coll}.`;
    if (type !== 'move' && !(Number.isInteger(op.base) && op.base >= 0)) return `Missing base version for ${coll}/${id}.`;
    if (type === 'move') {
      if (!isColl(coll)) return 'Only list records have a position.';
      if (typeof op.pos !== 'number' || !isFinite(op.pos)) return `Invalid position for ${coll}/${id}.`;
      return null;
    }
    if (op.pos !== undefined && (typeof op.pos !== 'number' || !isFinite(op.pos))) return `Invalid position for ${coll}/${id}.`;
    if (type === 'del') return isSingleton(coll) ? 'Singleton records are replaced, not deleted.' : null;
    const d = op.data;
    if (isSingleton(coll)) {
      if (!(d === null || plain(d))) return `${coll} must be an object.`;
    } else {
      if (!plain(d)) return `${coll}/${id}: data must be an object.`;
      if (d.id !== id) return `${coll}/${id}: the id inside the record doesn't match.`;
      const req = REQUIRED[coll] || {};
      for (const k of Object.keys(req)) if (typeof d[k] !== req[k]) return `${coll}/${id}: "${k}" is missing or has the wrong type.`;
    }
    const size = sizeOf ? sizeOf(d) : 0;
    if (size > (isSingleton(coll) ? MAX_SINGLETON : MAX_RECORD)) return `${coll}/${id} is too large (${Math.round(size / 1024)} KB).`;
    return null;
  }

  function checkBatch(b) {
    if (!plain(b)) return 'The request must be an object.';
    if (typeof b.opId !== 'string' || !/^[A-Za-z0-9_-]{8,80}$/.test(b.opId)) return 'Missing or invalid operation id.';
    if (!Array.isArray(b.ops) || !b.ops.length) return 'No operations to apply.';
    if (b.ops.length > MAX_OPS) return 'Too many operations in one request.';
    const seen = new Set();
    for (const op of b.ops) {
      const e = checkOp(op, d => JSON.stringify(d === undefined ? null : d).length);
      if (e) return e;
      const k = op.type + '\u0000' + op.coll + '\u0000' + op.id;
      if (op.type !== 'move' && seen.has(k)) return `${op.coll}/${op.id} appears twice in the same request.`;
      seen.add(k);
    }
    return null;
  }

  /* Human-readable label for a record (conflict dialogs, activity log). */
  function recordLabel(coll, data) {
    const names = { people: 'Person', roles: 'Role', phases: 'Phase', services: 'Discipline', projects: 'Project', deliverables: 'Deliverable', tasks: 'Task',
      projectPhases: 'Project phase', projectTeams: 'Project team', assignments: 'Planned hours', capacityOverrides: 'Capacity',
      branding: 'Appearance', company: 'Company details', defaults: 'Project defaults', resMeeting: 'Resources meeting', workflow: 'Company workflow', workflowDraft: 'Workflow draft' };
    const n = data && (data.name || data.code || data.weekStart) ? String(data.code && data.name ? data.code + ' ' + data.name : (data.name || data.code || data.weekStart)) : '';
    return (names[coll] || coll) + (n ? ' · ' + n : '');
  }

  return { DATA_VERSION, COLLECTIONS, SINGLETONS, SINGLETON_ID, PERSONAL, ADMIN_ONLY, PROJECT_CHILDREN, ID_RE,
    isColl, isSingleton, isAdminOnly, checkOp, checkBatch, recordLabel };
});

/* company permissions catalogue and change rules (server/src/permissions.json) */
window.FLW_PERMS = {"_comment":"Company permissions. Keys are stable internal names (never rename: they are stored in roles). The server (Perm.php) and the browser (built into shared.js) both read this file. Anything not granted is denied. Platform Owner is NOT a permission: it is a protected account flag and cannot be granted here.","groups":[{"key":"company","label":"Company administration","perms":[{"key":"company.settings","label":"Manage company settings","hint":"Company details and logo, project defaults, phases & milestones, disciplines, professional roles and project teams."},{"key":"company.audit","label":"View the security log","hint":"Sign-ins, invitations, role, permission and access changes of this company."}]},{"key":"users","label":"Users & invitations","perms":[{"key":"users.view","label":"View members and invitations"},{"key":"users.invite","label":"Invite people, resend and revoke invitations","requires":["users.view"],"hint":"Can only give roles whose permissions they have themselves."},{"key":"users.manage","label":"Change members’ roles, deactivate and reactivate memberships","requires":["users.view"],"hint":"Never changes passwords or accounts: only the membership in this company."}]},{"key":"roles","label":"Roles & permissions","perms":[{"key":"roles.manage","label":"Create, edit and delete roles","requires":["users.view"],"hint":"Can only grant permissions they have themselves. The Company Owner role is protected."}]},{"key":"projects","label":"Projects","perms":[{"key":"projects.create","label":"Create projects","hint":"The creator gets access to the new project automatically."},{"key":"projects.edit","label":"Edit project information and phase schedule","hint":"Name, code, client, status, manager, team, disciplines, description, notes, links, order and phase dates."},{"key":"projects.archive","label":"Archive and restore projects"},{"key":"projects.delete","label":"Delete projects"},{"key":"projects.access","label":"Manage who can access each project","requires":["users.view"]}]},{"key":"workflows","label":"Workflows","perms":[{"key":"workflows.edit","label":"Edit workflow structure and dependencies","hint":"Steps, links and decisions of the company workflow draft, and the workflow scope of projects."},{"key":"workflows.layout","label":"Edit diagram layouts","hint":"Card positions, zone and lane sizes, routes, bends and anchors (company and project diagrams)."},{"key":"workflows.publish","label":"Publish the shared company workflow","requires":["workflows.edit"],"hint":"Applies the workflow template to every project of the company."}]},{"key":"tasks","label":"Tasks & deliverables","perms":[{"key":"tasks.create","label":"Create tasks and deliverables"},{"key":"tasks.edit","label":"Edit tasks and deliverables","hint":"Name, notes, links, phase, discipline, deliverable, order."},{"key":"tasks.status","label":"Change status, progress, dates and priority"},{"key":"tasks.assign","label":"Change assignees","hint":"Only active people authorised on the project can be assigned. Includes who covers each workflow role."},{"key":"tasks.delete","label":"Delete tasks and deliverables"}]},{"key":"resources","label":"Resources","perms":[{"key":"resources.plan","label":"Plan hours on projects"},{"key":"resources.manage","label":"Manage people and capacity","hint":"The people list (assignable resources), their capacity, and the resources meeting."}]},{"key":"data","label":"Reports & exports","perms":[{"key":"data.export","label":"Export data (JSON)","hint":"Only the projects this person can access."},{"key":"data.import","label":"Import data (JSON)","hint":"Each imported change still needs its own permission."}]}],"presets":[{"key":"owner","name":"Company Owner","description":"Full control of this company: settings, projects, workflows, users, roles and permissions. Sees every project of the company.","protected":true,"perms":"*"},{"key":"project_manager","name":"Project Manager","description":"Creates projects, manages the projects they can access, edits workflows and layouts, creates and assigns tasks.","perms":["users.view","projects.create","projects.edit","projects.archive","workflows.edit","workflows.layout","tasks.create","tasks.edit","tasks.status","tasks.assign","tasks.delete","resources.plan","data.export"]},{"key":"task_editor","name":"Task Editor","description":"Works on every task of the projects they can access: creates, edits and assigns tasks, updates status, dates and priority.","perms":["tasks.create","tasks.edit","tasks.status","tasks.assign","data.export"]},{"key":"viewer","name":"Viewer","description":"Read-only access to the projects they can access: tasks, workflows and dashboards. Manages only their own password and display preferences.","perms":[]}],"rules":{"_comment":"Which permission a change needs. A value is one key, or a list meaning 'any of these'. 'fields' = changed fields with their own permission; 'other' = any other changed field; 'neutral' = bookkeeping fields that never need a permission on their own. Records of projects and their children also need access to the project(s) involved.","phases":{"all":"company.settings"},"services":{"all":"company.settings"},"roles":{"all":"company.settings"},"projectTeams":{"all":"company.settings"},"company":{"all":"company.settings"},"branding":{"all":"company.settings"},"defaults":{"all":"company.settings"},"people":{"all":"resources.manage"},"capacityOverrides":{"all":"resources.manage"},"resMeeting":{"all":"resources.manage"},"assignments":{"all":"resources.plan"},"workflowDraft":{"fields":{"layout":"workflows.layout"},"other":"workflows.edit","delete":"workflows.edit"},"workflow":{"fields":{"layout":"workflows.layout"},"other":"workflows.publish"},"projects":{"create":"projects.create","delete":"projects.delete","move":"projects.edit","fields":{"archived":"projects.archive","wfScope":"workflows.edit","wfDecide":"workflows.edit","wfVersion":"workflows.edit","wfLayout":"workflows.layout","wfRoleMap":"tasks.assign"},"neutral":["updatedAt"],"other":"projects.edit"},"tasks":{"create":"tasks.create","delete":"tasks.delete","move":"tasks.edit","fields":{"assignedToId":"tasks.assign","wfConsultant":"tasks.assign","status":"tasks.status","priority":"tasks.status","due":"tasks.status","start":"tasks.status","end":"tasks.status","progress":"tasks.status","completedAt":"tasks.status","wfAnswer":"tasks.status","wfAnswerLog":"tasks.status","wfReview":"tasks.status","wfRound":"tasks.status","wfAttempts":"tasks.status","wfModeLog":"tasks.status"},"neutral":["updatedAt"],"other":"tasks.edit"},"deliverables":{"create":"tasks.create","delete":"tasks.delete","move":"tasks.edit","fields":{"ownerId":"tasks.assign","status":"tasks.status","start":"tasks.status","due":"tasks.status","checks":"tasks.status","completedAt":"tasks.status"},"neutral":["updatedAt"],"other":"tasks.edit"},"projectPhases":{"create":["projects.edit","tasks.edit"],"delete":"projects.edit","move":"projects.edit","fields":{"start":["projects.edit","tasks.status"],"end":["projects.edit","tasks.status"],"status":["projects.edit","tasks.status"]},"other":"projects.edit"}}};
