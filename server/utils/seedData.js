// Demo data: buildings, users and ~40 issues spread over the last 45 days.
const User = require('../models/User');
const Building = require('../models/Building');
const Issue = require('../models/Issue');
const Counter = require('../models/Counter');
const Notification = require('../models/Notification');
const { SLA_HOURS } = require('./constants');

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const hours = (h) => h * 3600 * 1000;

const BUILDINGS = [
  { name: 'Main Academic Block', code: 'MAB', type: 'Academic', floors: 5 },
  { name: 'Science Block', code: 'SCI', type: 'Academic', floors: 4 },
  { name: 'Computer Centre', code: 'CC', type: 'Academic', floors: 3 },
  { name: 'Central Library', code: 'LIB', type: 'Library', floors: 3 },
  { name: 'Boys Hostel A', code: 'BHA', type: 'Hostel', floors: 6 },
  { name: 'Girls Hostel B', code: 'GHB', type: 'Hostel', floors: 6 },
  { name: 'Cafeteria', code: 'CAF', type: 'Facility', floors: 1 },
  { name: 'Sports Complex', code: 'SPC', type: 'Sports', floors: 2 },
  { name: 'Admin Block', code: 'ADM', type: 'Admin', floors: 3 },
  { name: 'Auditorium', code: 'AUD', type: 'Facility', floors: 2 },
];

const TEMPLATES = [
  ['Electrical', 'Tube light flickering in classroom', 'Two tube lights at the back of the room keep flickering during lectures. Hard to read the board.', 'Medium'],
  ['Electrical', 'Ceiling fan not working', 'The fan near the window doesn’t turn on at all. The regulator seems fine.', 'Medium'],
  ['Electrical', 'Sparking from power socket', 'The socket next to the projector sparked when a laptop charger was plugged in. Nobody is using it now.', 'Critical'],
  ['Electrical', 'Corridor lights off at night', 'All corridor lights on this floor are off after 8 pm. It’s very dark near the stairs.', 'High'],
  ['Plumbing', 'Water leaking from washroom tap', 'Tap in the washroom keeps running even when fully closed. Water is being wasted all day.', 'Medium'],
  ['Plumbing', 'Water cooler not cooling', 'The drinking water cooler gives warm water. Students are buying bottled water.', 'High'],
  ['Plumbing', 'Blocked drain in washroom', 'Floor drain is blocked and water collects on the floor. Slippery and smells bad.', 'High'],
  ['Plumbing', 'No water supply on top floor', 'No water in taps on the top floor since morning.', 'Critical'],
  ['Furniture', 'Broken benches in lecture hall', 'Three benches in the last row have broken seats. Students are standing during class.', 'Medium'],
  ['Furniture', 'Library chair wobbling', 'Several chairs in the reading area wobble and one has a cracked leg.', 'Low'],
  ['Furniture', 'Door handle broken', 'The main door handle came off. The door can’t be closed properly.', 'Medium'],
  ['IT & Network', 'Wi‑Fi not working in hostel rooms', 'Campus Wi‑Fi drops every few minutes on this floor. Can’t attend online classes or submit assignments.', 'High'],
  ['IT & Network', 'Projector shows no signal', 'Projector turns on but shows “No signal” with both HDMI and VGA cables.', 'High'],
  ['IT & Network', 'Lab PCs not booting', 'Five systems in the lab are stuck on the boot screen.', 'Medium'],
  ['IT & Network', 'Printer jammed in library', 'The library printer shows a paper jam error. Students can’t print.', 'Low'],
  ['Cleanliness', 'Garbage not collected', 'Dustbins near the entrance are overflowing for two days.', 'Medium'],
  ['Cleanliness', 'Washroom needs cleaning', 'Washroom hasn’t been cleaned today and there’s no soap.', 'Medium'],
  ['Cleanliness', 'Pigeon droppings on stairs', 'The staircase is covered in pigeon droppings. Netting may be needed.', 'Low'],
  ['Civil & Building', 'Ceiling plaster falling', 'Pieces of plaster are falling from the ceiling near the window.', 'High'],
  ['Civil & Building', 'Water seepage on wall', 'Damp patch on the wall is growing after rain. Paint is peeling.', 'Medium'],
  ['Civil & Building', 'Cracked floor tiles', 'Several tiles near the entrance are cracked and sharp.', 'Low'],
  ['Safety', 'Fire extinguisher expired', 'The extinguisher on this floor shows an expiry date from last year.', 'High'],
  ['Safety', 'Emergency exit blocked', 'Old furniture is stacked in front of the emergency exit door.', 'Critical'],
  ['Safety', 'Stair railing loose', 'The railing on the second-floor stairs is loose and moves when you hold it.', 'High'],
  ['Other', 'Notice board glass broken', 'The glass on the notice board is cracked.', 'Low'],
];

const COMMENTS = [
  'Same problem in the room next door too.',
  'This is still happening today.',
  'Checked it, parts have been ordered.',
  'Will visit after 3 pm today.',
  'Thanks, it’s working now!',
  'Can this be done before exams next week?',
];

async function seedDemo({ reset = false, log = console.log } = {}) {
  if (reset) {
    await Promise.all([User.deleteMany({}), Building.deleteMany({}), Issue.deleteMany({}), Counter.deleteMany({}), Notification.deleteMany({})]);
  }

  const buildings = await Building.insertMany(BUILDINGS);

  const mk = (data) => new User(data).save();
  const admin = await mk({ name: 'Dr. Kavita Rao', email: 'admin@campus.edu', password: 'admin123', role: 'admin', department: 'Estate Office', phone: '+91 98200 11111' });
  const techs = await Promise.all([
    mk({ name: 'Ravi Kumar', email: 'tech@campus.edu', password: 'tech123', role: 'technician', specialization: 'Electrical', phone: '+91 98200 22222' }),
    mk({ name: 'Suresh Patil', email: 'plumber@campus.edu', password: 'tech123', role: 'technician', specialization: 'Plumbing', phone: '+91 98200 33333' }),
    mk({ name: 'Neha Joshi', email: 'it@campus.edu', password: 'tech123', role: 'technician', specialization: 'IT & Network', phone: '+91 98200 44444' }),
    mk({ name: 'Imran Shaikh', email: 'civil@campus.edu', password: 'tech123', role: 'technician', specialization: 'Civil & Building', phone: '+91 98200 55555' }),
  ]);
  const students = await Promise.all([
    mk({ name: 'Ananya Verma', email: 'student@campus.edu', password: 'student123', role: 'student', department: 'Computer Engineering', rollNo: 'CE21045' }),
    mk({ name: 'Rohan Mehta', email: 'rohan@campus.edu', password: 'student123', role: 'student', department: 'Mechanical', rollNo: 'ME21012' }),
    mk({ name: 'Priya Nair', email: 'priya@campus.edu', password: 'student123', role: 'student', department: 'Electronics', rollNo: 'EC22007' }),
    mk({ name: 'Prof. Arjun Desai', email: 'staff@campus.edu', password: 'staff123', role: 'staff', department: 'Physics' }),
  ]);

  const techFor = (cat) => techs.find((t) => t.specialization === cat) || pick(techs);
  const now = Date.now();
  const docs = [];
  const statusPool = ['open', 'open', 'assigned', 'in_progress', 'in_progress', 'resolved', 'closed', 'closed', 'closed', 'rejected'];

  for (let n = 1; n <= 40; n++) {
    const [category, title, description, priority] = pick(TEMPLATES);
    const building = pick(buildings);
    const reporter = n <= 8 ? students[0] : pick(students);
    const ageH = n > 34 ? Math.random() * 30 : 24 + Math.random() * 45 * 24; // a few very recent ones
    const createdAt = new Date(now - hours(ageH));
    let status = n > 34 ? pick(['open', 'open', 'assigned']) : pick(statusPool);
    const assignee = status === 'open' || (status === 'rejected' && Math.random() < 0.5) ? null : techFor(category);
    if (status === 'rejected') status = 'rejected';

    const history = [{ action: 'created', to: 'open', by: reporter._id, at: createdAt }];
    let t = createdAt.getTime();
    const step = (h) => { t = Math.min(now - hours(0.2), t + hours(h)); return new Date(t); };
    let resolvedAt; let closedAt; let rating; let feedback = '';

    if (assignee) history.push({ action: 'assigned', to: assignee.name, by: admin._id, at: step(1 + Math.random() * 10) });
    if (['assigned', 'in_progress', 'resolved', 'closed'].includes(status) && assignee) {
      history.push({ action: 'status', from: 'open', to: 'assigned', by: admin._id, at: new Date(t) });
    }
    if (['in_progress', 'resolved', 'closed'].includes(status)) history.push({ action: 'status', from: 'assigned', to: 'in_progress', by: assignee._id, at: step(2 + Math.random() * 20) });
    if (['resolved', 'closed'].includes(status)) {
      resolvedAt = step(4 + Math.random() * SLA_HOURS[priority] * 0.9);
      history.push({ action: 'status', from: 'in_progress', to: 'resolved', note: 'Fixed and tested on site.', by: assignee._id, at: resolvedAt });
    }
    if (status === 'closed') {
      rating = pick([3, 4, 4, 5, 5, 5]);
      feedback = rating >= 4 ? 'Quick fix, thank you.' : 'Took a while but it’s fixed.';
      closedAt = step(2 + Math.random() * 24);
      history.push({ action: 'feedback', from: 'resolved', to: 'closed', note: `${rating}/5 – ${feedback}`, by: reporter._id, at: closedAt });
    }
    if (status === 'rejected') history.push({ action: 'status', from: 'open', to: 'rejected', note: 'Duplicate of an existing ticket.', by: admin._id, at: step(3) });

    const comments = Math.random() < 0.55
      ? [{ user: pick([...students, ...(assignee ? [assignee] : [])])._id, text: pick(COMMENTS), createdAt: step(1), updatedAt: new Date(t) }]
      : [];

    const upvotes = students.filter(() => Math.random() < 0.35).map((s) => s._id);

    const issue = new Issue({
      ticketNo: n, title, description, category, priority, status,
      building: building._id,
      location: `${building.code}-${Math.ceil(Math.random() * building.floors)}0${Math.ceil(Math.random() * 9)}`,
      reporter: reporter._id, assignee: assignee?._id,
      upvotes, comments, history, resolvedAt, closedAt, rating, feedback,
    });
    issue.createdAt = createdAt;
    issue.updatedAt = new Date(t);
    issue.setDueDate();
    docs.push(issue.toObject({ virtuals: false }));
  }

  // Raw insert keeps our historical createdAt values
  await Issue.collection.insertMany(docs);
  await Counter.findByIdAndUpdate('issue', { seq: 40 }, { upsert: true });

  await Notification.insertMany([
    { user: admin._id, title: 'Welcome to FixMyCampus', message: 'New issues from students and staff will show up here.' },
    { user: techs[0]._id, title: 'You have tasks waiting', message: 'Open “My tasks” to see issues assigned to you.' },
    { user: students[0]._id, title: 'Welcome to FixMyCampus', message: 'Report broken things on campus and track them until they’re fixed.' },
  ]);

  log('✔ Demo data loaded:');
  log('    Admin       admin@campus.edu    / admin123');
  log('    Technician  tech@campus.edu     / tech123');
  log('    Student     student@campus.edu  / student123');
  log('    Staff       staff@campus.edu    / staff123');
}

module.exports = { seedDemo };
