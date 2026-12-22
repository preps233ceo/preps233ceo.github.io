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
const SAMPLE_NOTICE = "The member list is from our WhatsApp group, with names as shown there. The executives and projects shown are examples until the real ones are added.";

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
  // Where members pay dues. Shown on the site and used in every reminder. Keep it on one line.
  payTo: "the Association mobile money account, MoMo 0544465345 (KOTOKU NEW LEGON ESTATES RESIDENCE ASSOCIATION)",
  lastUpdated: "20 December 2026",
};

const EXECUTIVES = [
  { role: "Chairperson",            name: "Sample Executive 1" },
  { role: "Vice Chairperson",       name: "Sample Executive 2" },
  { role: "Secretary",              name: "Anita" },
  { role: "Assistant Secretary",    name: "Sample Executive 4" },
  { role: "Treasurer",              name: "Sample Executive 5" },
  { role: "Organiser",              name: "Sample Executive 6" },
  { role: "Women's Representative", name: "Sample Executive 7" },
];

const MEMBERS = [
  // From the WhatsApp group list, 20 Dec 2026, names as shown there. No phone numbers on the public site.
  { name: "adukofi150000kofi Aduk",  house: "", paid: {} },
  { name: "Adwoa Werekoah",          house: "", paid: {} },
  { name: "Albert Amoah",            house: "", paid: {} },
  { name: "Always Victory",          house: "", paid: {} },
  { name: "ameyaw2",                 house: "", paid: {} },
  { name: "Anita Neighbour",         house: "", paid: {} },
  { name: "Anthony",                 house: "", paid: {} },
  { name: "Asare",                   house: "", paid: {} },
  { name: "asfost",                  house: "", paid: {} },
  { name: "Barimah",                 house: "", paid: {} },
  { name: "Benji Quarcoo",           house: "", paid: {} },
  { name: "black diamond",           house: "", paid: {} },
  { name: "Boahemaa",                house: "", paid: {} },
  { name: "Braimah",                 house: "", paid: {} },
  { name: "Clara",                   house: "", paid: {} },
  { name: "Dacosta Mensah",          house: "", paid: {} },
  { name: "dankwarichard224",        house: "", paid: {} },
  { name: "Davvyd Moore",            house: "", paid: {} },
  { name: "Dennis",                  house: "", paid: {} },
  { name: "Diana Mensah",            house: "", paid: {} },
  { name: "DonMore",                 house: "", paid: {} },
  { name: "Dr. Lartey",              house: "", paid: {} },
  { name: "Elizabeth",               house: "", paid: {} },
  { name: "Emmanuel Fredua Agyeman", house: "", paid: {} },
  { name: "Eric Amoako",             house: "", paid: {} },
  { name: "Esther Boateng",          house: "", paid: {} },
  { name: "Eunice",                  house: "", paid: {} },
  { name: "Evelyn",                  house: "", paid: {} },
  { name: "Gabriel Dzokotto",        house: "", paid: {} },
  { name: "George",                  house: "", paid: {} },
  { name: "George Kwaku Edison",     house: "", paid: {} },
  { name: "Gifty Asamoah",           house: "", paid: {} },
  { name: "In Him is Life",          house: "", paid: {} },
  { name: "Ing. Sammy Egyir",        house: "", paid: {} },
  { name: "James",                   house: "", paid: {} },
  { name: "Kate",                    house: "", paid: {} },
  { name: "Kingsley E.",             house: "", paid: {} },
  { name: "Kingsley Kwasi Adaakw.",  house: "", paid: {} },
  { name: "Kojo Gyamfi",             house: "", paid: {} },
  { name: "Kwabena",                 house: "", paid: {} },
  { name: "Kwadwo",                  house: "", paid: {} },
  { name: "Maame Gyamfua",           house: "", paid: {} },
  { name: "Mapyk.D.Minato",          house: "", paid: {} },
  { name: "Margaret Oppong",         house: "", paid: {} },
  { name: "Mark Acheampong",         house: "", paid: {} },
  { name: "Merigah Adams",           house: "", paid: {} },
  { name: "Michael Opoku Asante",    house: "", paid: {} },
  { name: "Michael Tornyeva",        house: "", paid: {} },
  { name: "Micheal Asiedu",          house: "", paid: {} },
  { name: "Moses Asante",            house: "", paid: {} },
  { name: "Mr Cole",                 house: "", paid: {} },
  { name: "Ms.Junko",                house: "", paid: {} },
  { name: "Nana Adwoa",              house: "", paid: {} },
  { name: "Nana Ama",                house: "", paid: {} },
  { name: "Nicholas Mensah",         house: "", paid: {} },
  { name: "Pastor Emmanuel",         house: "", paid: {} },
  { name: "Pixie",                   house: "", paid: {} },
  { name: "Rising Titan",            house: "", paid: {} },
  { name: "Rita",                    house: "", paid: {} },
  { name: "Sam",                     house: "", paid: {} },
  { name: "Samuel Kofi Buabeng",     house: "", paid: {} },
  { name: "Sarah",                   house: "", paid: {} },
  { name: "Serwaaafia734",           house: "", paid: {} },
  { name: "Setso",                   house: "", paid: {} },
  { name: "Simon Surveyor",          house: "", paid: {} },
  { name: "Solomon Atsu",            house: "", paid: {} },
  // Members who show only a phone number in WhatsApp. Their numbers are encrypted in private.js and
  // appear only after an admin unlocks the site (footer > Admin). Rename them here once known.
  { name: "Unnamed member 1",      house: "", paid: {}, pid: 1 },
  { name: "Unnamed member 2",      house: "", paid: {}, pid: 2 },
  { name: "Unnamed member 3",      house: "", paid: {}, pid: 3 },
  { name: "Unnamed member 4",      house: "", paid: {}, pid: 4 },
  { name: "Unnamed member 5",      house: "", paid: {}, pid: 5 },
  { name: "Unnamed member 6",      house: "", paid: {}, pid: 6 },
  { name: "Unnamed member 7",      house: "", paid: {}, pid: 7 },
  { name: "Unnamed member 8",      house: "", paid: {}, pid: 8 },
  { name: "Unnamed member 9",      house: "", paid: {}, pid: 9 },
  { name: "Unnamed member 10",     house: "", paid: {}, pid: 10 },
  { name: "Unnamed member 11",     house: "", paid: {}, pid: 11 },
  { name: "Unnamed member 12",     house: "", paid: {}, pid: 12 },
  { name: "Unnamed member 13",     house: "", paid: {}, pid: 13 },
  { name: "Unnamed member 14",     house: "", paid: {}, pid: 14 },
  { name: "Unnamed member 15",     house: "", paid: {}, pid: 15 },
  { name: "Unnamed member 16",     house: "", paid: {}, pid: 16 },
  { name: "Unnamed member 17",     house: "", paid: {}, pid: 17 },
  { name: "Unnamed member 18",     house: "", paid: {}, pid: 18 },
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
];

const OTHER_INCOME = [
  // { date: "2027-01-15", source: "Donation from ...", amount: 1000 },
];
