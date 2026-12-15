export const CATEGORIES = ['Electrical', 'Plumbing', 'Furniture', 'IT & Network', 'Cleanliness', 'Civil & Building', 'Safety', 'Other'];
export const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

export const CATEGORY_ICONS = {
  Electrical: 'bi-lightning-charge',
  Plumbing: 'bi-droplet',
  Furniture: 'bi-lamp',
  'IT & Network': 'bi-wifi',
  Cleanliness: 'bi-trash3',
  'Civil & Building': 'bi-bricks',
  Safety: 'bi-fire',
  Other: 'bi-three-dots',
};

export const STATUS = {
  open: { label: 'Open', color: '#e8590c', icon: 'bi-circle' },
  assigned: { label: 'Assigned', color: '#7048e8', icon: 'bi-person-check' },
  in_progress: { label: 'In progress', color: '#1c7ed6', icon: 'bi-tools' },
  resolved: { label: 'Resolved', color: '#2b8a3e', icon: 'bi-check-circle' },
  closed: { label: 'Closed', color: '#5c6670', icon: 'bi-lock' },
  rejected: { label: 'Rejected', color: '#c92a2a', icon: 'bi-x-octagon' },
};

export const STATUS_FLOW = ['open', 'assigned', 'in_progress', 'resolved', 'closed'];

export const PRIORITY = {
  Low: { color: '#5c6670', sla: '14 days' },
  Medium: { color: '#1c7ed6', sla: '7 days' },
  High: { color: '#e8590c', sla: '3 days' },
  Critical: { color: '#c92a2a', sla: '24 hours' },
};

export const ROLES = {
  student: { label: 'Student', icon: 'bi-mortarboard' },
  staff: { label: 'Staff', icon: 'bi-briefcase' },
  technician: { label: 'Technician', icon: 'bi-wrench-adjustable' },
  admin: { label: 'Admin', icon: 'bi-shield-check' },
};
