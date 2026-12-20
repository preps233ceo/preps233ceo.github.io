/*
  KONLERA website data. This is the ONLY file you need to edit to update the site.

  - Add one line per member in MEMBERS. "paid" lists the dues paid per year, e.g. paid: { 2027: 500 }.
    A part payment is fine, e.g. paid: { 2027: 200 }.
  - Executives point to a member by name, or can be anyone.
  - Each project has a budget and a status: "Planned", "Ongoing" or "Completed".
  - Every cedi spent goes in EXPENSES with the project it was spent on.
  - Other money received (donations, levies, etc.) goes in OTHER_INCOME.

  While SAMPLE_DATA is true, the site shows a notice that the lists are examples.
  Set it to false once the real lists are in.
*/

const SAMPLE_DATA = true;

// Phone layout: "a" bottom tabs (chosen), "b" menu button, "c" scrolling tabs.
const PHONE_LAYOUT = "a";

const ASSOCIATION = {
  name: "Kotoku New Legon Residents Association",
  short: "KONLERA",
  location: "Kotoku New Legon, Ghana",
  duesAmount: 500,          // cedis per member per year
  duesStartYear: 2027,
  duesDeadline: "31 March", // shown on the site; change as agreed
  contact: "",              // e.g. "Secretary: 024 000 0000"
  lastUpdated: "20 December 2026",
};

const EXECUTIVES = [
  { role: "Chairperson",            name: "Sample Executive 1" },
  { role: "Vice Chairperson",       name: "Sample Executive 2" },
  { role: "Secretary",              name: "Sample Executive 3" },
  { role: "Assistant Secretary",    name: "Sample Executive 4" },
  { role: "Treasurer",              name: "Sample Executive 5" },
  { role: "Organiser",              name: "Sample Executive 6" },
  { role: "Women's Representative", name: "Sample Executive 7" },
];

const MEMBERS = [
  { name: "Sample Resident 1",  house: "House 1",  paid: { 2027: 500 } },
  { name: "Sample Resident 2",  house: "House 2",  paid: { 2027: 500 } },
  { name: "Sample Resident 3",  house: "House 3",  paid: { 2027: 200 } },
  { name: "Sample Resident 4",  house: "House 4",  paid: {} },
  { name: "Sample Resident 5",  house: "House 5",  paid: { 2027: 500 } },
  { name: "Sample Resident 6",  house: "House 6",  paid: {} },
  { name: "Sample Resident 7",  house: "House 7",  paid: { 2027: 500 } },
  { name: "Sample Resident 8",  house: "House 8",  paid: {} },
  { name: "Sample Resident 9",  house: "House 9",  paid: { 2027: 500 } },
  { name: "Sample Resident 10", house: "House 10", paid: {} },
];

const PROJECTS = [
  { name: "Street lights",       status: "Planned",   budget: 3000, start: "2027",
    description: "Solar street lights on the main access road." },
  { name: "Road grading",        status: "Planned",   budget: 5000, start: "2027",
    description: "Grading and filling potholes on the internal roads." },
  { name: "Drain clearing",      status: "Ongoing",   budget: 1200, start: "2027",
    description: "Quarterly clearing of the community drains before the rains." },
  { name: "Neighbourhood watch", status: "Planned",   budget: 2000, start: "2027",
    description: "Night watchmen and a residents' alert group." },
];

const EXPENSES = [
  // { date: "2027-02-10", project: "Drain clearing", description: "Labour for clearing", amount: 400 },
  { date: "2027-02-10", project: "Drain clearing", description: "Labour for clearing (sample)", amount: 400 },
];

const OTHER_INCOME = [
  // { date: "2027-01-15", source: "Donation from ...", amount: 1000 },
];
