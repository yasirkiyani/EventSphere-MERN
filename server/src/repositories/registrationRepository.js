const AttendeeRegistration = require('../models/AttendeeRegistration');
const Ticket = require('../models/Ticket');

module.exports = {
  createRegistration: (data) => AttendeeRegistration.create(data),
  findRegistration: (expoId, userId) => AttendeeRegistration.findOne({ expo: expoId, attendee: userId }),
  findById: (id) => AttendeeRegistration.findById(id).populate(['expo', 'attendee']),
  list: ({ expo, attendee, status, search, page, limit }) => {
    const filter = {};
    if (expo) filter.expo = expo;
    if (attendee) filter.attendee = attendee;
    if (status) filter.status = status;
    const query = AttendeeRegistration.find(filter)
      .populate('expo', 'title startDate venue').populate('attendee', 'name email')
      .populate('checkedInBy', 'name');
    return query.skip(page.skip).limit(page.limit).sort('-createdAt');
  },
  count: (filter = {}) => AttendeeRegistration.countDocuments(filter),
  updateById: (id, data) => AttendeeRegistration.findByIdAndUpdate(id, data, { new: true }),
  deleteById: (id) => AttendeeRegistration.findByIdAndDelete(id),

  createTicket: (data) => Ticket.create(data),
  findTicketByRegistration: (regId) => Ticket.findOne({ registration: regId }),
  findTicketByNumber: (num) => Ticket.findOne({ ticketNumber: num }).populate(['expo', 'attendee']),
};
