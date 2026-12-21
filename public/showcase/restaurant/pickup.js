// Local rehearsal tickets only. All scheduling and labels use Florida time.
(() => {
  'use strict';
  const key = 'griddlewild.pickup.v1';
  const locations = {
    tampa: { open: 690, close: 750, weekdays: true },
    airport: { open: 360, close: 1260, weekdays: false }
  };
  const options = {
    double: ['onions', 'pickles', 'sauce'],
    skillet: ['onions', 'pickles', 'sauce'],
    chicken: ['onions', 'cucumber', 'cilantro'],
    potatoes: ['parsley', 'sauce']
  };
  const duration = 15, capacity = 5, maxTickets = 1000;
  const et = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York', hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  });
  const calendar = new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC', month: 'short', weekday: 'short', day: 'numeric'
  });

  function check(ok, message) {
    if (!ok) throw new Error(message);
  }

  // Store the ET calendar date on a UTC calendar for date-only arithmetic.
  // Every pickup window occurs well after the spring and fall clock changes.
  function easternNow(now) {
    const p = Object.fromEntries(et.formatToParts(now).map(({type, value}) => [type, Number(value)]));
    return {
      today: Date.UTC(p.year, p.month - 1, p.day),
      minutes: p.hour * 60 + p.minute + (p.second + now % 1000 / 1000) / 60
    };
  }

  function clock(minutes) {
    const hour = Math.floor(minutes / 60);
    return `${hour % 12 || 12}:${String(minutes % 60).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
  }

  function available(schedule, date) {
    const day = date.getUTCDay();
    return !schedule.weekdays || (day > 0 && day < 6);
  }

  function windowInfo(location, dateId, start) {
    const endMinutes = start + duration;
    return {
      id: `${location}/${dateId}/${start}`,
      label: `${clock(start)} – ${clock(endMinutes)}`,
      endMinutes
    };
  }

  function days(location, tickets = orders(), now = Date.now()) {
    check(typeof location === 'string' && Object.hasOwn(locations, location), 'Choose a pickup location.');
    const schedule = locations[location];
    const { today, minutes } = easternNow(now);
    const counts = new Map();
    for (const { slotId, status } of tickets) {
      if (status >= 0 && status < 3) counts.set(slotId, (counts.get(slotId) || 0) + 1);
    }
    const result = [];
    for (let offset = 0; result.length < 3; offset++) {
      const date = new Date(today + offset * 86400000);
      if (!available(schedule, date)) continue;
      const id = date.toISOString().slice(0, 10);
      const slots = [];
      for (let m = schedule.open; m < schedule.close; m += duration) {
        if (!offset && m < minutes + duration) continue;
        const slot = windowInfo(location, id, m);
        slot.left = Math.max(0, capacity - (counts.get(slot.id) || 0));
        slots.push(slot);
      }
      if (!slots.length) continue;
      const relative = offset === 0 ? 'Today, ' : offset === 1 ? 'Tomorrow, ' : '';
      result.push({ id, label: relative + calendar.format(date).replace(',', ''), slots });
    }
    return result;
  }

  function mealItems(items) {
    check(Array.isArray(items) && items.length, 'Add something to your bag first.');
    check(items.length <= 32, 'Use a smaller bag for this demo.');
    return Array.from(items, item => {
      check(item && typeof item.id === 'string' && Object.hasOwn(options, item.id), 'Check the dishes in your bag.');
      const { id, qty, removed = [] } = item;
      check(Number.isInteger(qty) && qty >= 1 && qty <= 8, 'Choose a quantity from 1 to 8.');
      const valid = options[id];
      check(Array.isArray(removed) && removed.length <= valid.length &&
        Array.from(removed).every(option => valid.includes(option)), 'Check your topping choices.');
      return { id, qty, removed: [...new Set(removed)] };
    });
  }

  function boardingTime(boarding, location, endMinutes) {
    if (boarding == null || boarding === '') return '';
    check(location === 'airport', 'Boarding times only apply to airport pickup.');
    check(typeof boarding === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(boarding), 'Choose a valid boarding time.');
    const [hour, minute] = boarding.split(':').map(Number);
    check(hour * 60 + minute >= endMinutes + 20, 'Choose a window that ends at least 20 minutes before boarding.');
    return boarding;
  }

  // Reconstruct all displayed strings from validated values on every read.
  function sanitize(rows) {
    if (!Array.isArray(rows)) return [];
    const result = [], ids = new Set();
    for (const row of rows.slice(0, maxTickets)) {
      if (!row || typeof row !== 'object') continue;
      const { id, location, slotId, status, created, utensils } = row;
      if (typeof id !== 'string' || !/^[A-Z0-9]{5}$/.test(id) || ids.has(id) ||
          typeof location !== 'string' || !Object.hasOwn(locations, location) ||
          ![-1, 0, 1, 2, 3].includes(status) || !Number.isSafeInteger(created) || created < 0 ||
          typeof utensils !== 'boolean' || typeof slotId !== 'string') continue;
      const parts = /^(tampa|airport)\/(\d{4}-\d{2}-\d{2})\/(\d{3,4})$/.exec(slotId);
      if (!parts || parts[1] !== location) continue;
      const date = new Date(parts[2] + 'T00:00:00Z');
      const start = Number(parts[3]), schedule = locations[location];
      if (!Number.isFinite(+date) || date.toISOString().slice(0, 10) !== parts[2] ||
          !available(schedule, date) || start < schedule.open || start >= schedule.close || start % duration) continue;
      const slot = windowInfo(location, parts[2], start);
      if (slot.id !== slotId) continue;
      try {
        const items = mealItems(row.items);
        const boarding = boardingTime(row.boarding, location, slot.endMinutes);
        result.push({ id, location, slotId, day: calendar.format(date), time: slot.label,
          items, boarding, utensils, status, created });
        ids.add(id);
      } catch { /* Ignore invalid entries without losing the rest of the tickets. */ }
    }
    return result.sort((a, b) => b.created - a.created);
  }

  let persistent = true, memory = [];
  function orders() {
    if (persistent) {
      let raw;
      try { raw = window.localStorage.getItem(key); }
      catch { persistent = false; }
      if (persistent) {
        try { memory = raw && raw.length <= 2500000 ? JSON.parse(raw) : []; }
        catch { memory = []; }
      }
    }
    return sanitize(memory);
  }

  function save(rows) {
    memory = sanitize(rows);
    // A browser at its storage quota may still allow a requested clear.
    if (!persistent && memory.length) return;
    try {
      if (memory.length) window.localStorage.setItem(key, JSON.stringify(memory));
      else window.localStorage.removeItem(key);
    } catch { persistent = false; }
  }

  function ticketId(rows) {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const used = new Set(rows.map(t => t.id));
    for (let attempt = 0; attempt < 10; attempt++) {
      const code = Array.from({length: 5}, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
      if (!used.has(code)) return code;
    }
    throw new Error('Could not create a pickup code. Please try again.');
  }

  function place(input) {
    const { location, slotId, items, boarding, utensils = false } = input || {};
    const rows = orders(), created = Date.now();
    const day = days(location, rows, created).find(day => day.slots.some(s => s.id === slotId));
    check(day, 'That pickup window is unavailable. Choose a new time.');
    const slot = day.slots.find(s => s.id === slotId);
    check(slot.left > 0, 'That pickup window is full. Choose another time.');
    check(typeof utensils === 'boolean', 'Check your utensil preference.');
    const ticket = {
      id: ticketId(rows), location, slotId, day: calendar.format(new Date(day.id + 'T00:00:00Z')),
      time: slot.label, items: mealItems(items), boarding: boardingTime(boarding, location, slot.endMinutes),
      utensils, status: 0, created
    };
    if (rows.length >= maxTickets) {
      const today = new Date(easternNow(created).today).toISOString().slice(0, 10);
      const index = rows.findLastIndex(row => row.status === -1 || row.status === 3 ||
        row.slotId.split('/')[1] < today);
      check(index >= 0, 'Demo history is full. Clear the history before starting again.');
      rows.splice(index, 1);
    }
    save([ticket, ...rows]);
    return ticket;
  }

  function update(id, status) {
    const rows = orders(), ticket = rows.find(t => t.id === id);
    check(ticket, 'That pickup ticket could not be found.');
    const previous = ticket.status;
    check((previous === 0 && status === -1) || (previous >= 0 && previous < 3 && status === previous + 1),
      'That status change is unavailable. Check the current ticket.');
    ticket.status = status;
    save(rows);
    return ticket;
  }

  orders();
  window.Pickup = Object.freeze({
    days: location => days(location), orders, place, update, clear: () => save([]),
    get persistent() { return persistent; }
  });
})();
