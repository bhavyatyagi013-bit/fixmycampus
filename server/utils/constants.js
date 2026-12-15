const CATEGORIES = ['Electrical', 'Plumbing', 'Furniture', 'IT & Network', 'Cleanliness', 'Civil & Building', 'Safety', 'Other'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const STATUSES = ['open', 'assigned', 'in_progress', 'resolved', 'closed', 'rejected'];
const ACTIVE_STATUSES = ['open', 'assigned', 'in_progress'];
const ROLES = ['student', 'staff', 'technician', 'admin'];

// Target time to resolve, by priority (hours)
const SLA_HOURS = { Critical: 24, High: 72, Medium: 168, Low: 336 };

const STATUS_LABELS = {
  open: 'Open', assigned: 'Assigned', in_progress: 'In progress',
  resolved: 'Resolved', closed: 'Closed', rejected: 'Rejected',
};

module.exports = { CATEGORIES, PRIORITIES, STATUSES, ACTIVE_STATUSES, ROLES, SLA_HOURS, STATUS_LABELS };
