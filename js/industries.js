// Industry packs: the same lessons, with reading texts, meetings and Director questions
// from the learner's own world. Texts follow shared templates so every industry trains the
// same sounds, past-tense endings, numbers and structures. "general" uses the default texts.

const baseline = (o) => `Thank you for waiting. This quarter, our team launched three strategic ${o.what}. We asked our ${o.who} what they valued most, and the results were clear: they want ${o.w1} and better ${o.w2}. Every sheet of data showed the same thing. Our colleagues are comfortable with the plan, and their feedback will determine the next steps. Next month, we will develop a new ${o.sched} schedule, reduce ${o.reduce} by six percent, and visit our biggest ${o.visit} in Spain and Brazil. This is a very important change for the ${o.org}. Thank you. I'm happy to share more details.`;

const boss1 = (o) => `Thanks for waiting, everyone. Here's where we are. Last month, we launched ${o.launch} in three ${o.where}. We asked our ${o.who} for feedback, and the results were strong: they valued ${o.v1} and ${o.v2}. ${o.m1} dropped by six percent, and ${o.m2} improved in Spain and Brazil. However, ${o.change}, and our colleagues think ${o.tight}. So I want to be clear: the next steps are to review ${o.review}, increase our ${o.staff} staff, and present a detailed proposal to the ${o.exec} on Thursday. Here's what matters: we started well, and we will finish well. Thank you.`;

const day2 = (o) => `Good afternoon, everyone, and thank you for your patience while we prepared these numbers. Thank you for joining this quarterly ${o.review}. I'd like to walk you through three topics: our results, our challenges, and our priorities for the next quarter. First, the results. ${o.r1}, the highest in two years. ${o.r2}. Second, the challenges. Our ${o.team} team is still too small for the number of ${o.reqs} we receive, and our ${o.tool} tools are slow. These problems affect our ${o.who} every day. Third, our priorities. We will hire ${o.hire}, we will replace the ${o.tool} tool before March, and we will review every ${o.every}. Let me be clear: these priorities are realistic, they are funded, and each one has an owner. Thank you. What questions do you have?`;

const day3 = (o) => `Thanks for waiting for this update. Here's where we are. Last week, our team finished ${o.finished}. We ${o.a1}, ${o.a2}, and delivered ${o.deliv} on Friday. On Monday, we asked ${o.asked} for feedback. They liked ${o.liked}, but they reported two problems with ${o.prob}. We analyzed both problems, changed ${o.changed}, and solved them in less than a day. One correction: I sent the wrong file last week. That's on me, and the correct one is in your inbox. On Wednesday, ${o.approver} approved ${o.approved}. We also signed ${o.signed}, and we started ${o.started}. Overall, ${o.overall} moved faster than expected. Costs dropped by four percent, and the risks decreased. These are the next steps: we will ${o.n1}, we will ${o.n2}, and we will update the stakeholders every Thursday. Thanks for your time.`;

const speedmap = (o) => `Thanks for your patience with these numbers. We looked at the ${o.nums} from all ${o.units}. Most of them were stable, and the costs were in line with the plan. But ${o.key}. That's our best result in three years. The team there ${o.changed} in March, and ${o.noticed} noticed it quickly. So my recommendation is simple: ${o.rec}.`;

const boring = (o) => `Thanks for waiting, everyone. This is the Q3 ${o.area} update. ${o.r1}. ${o.grew || "The northeast region grew the most."} ${o.complaints} went down from 300 to 180. However, ${o.problem} is still a problem. ${o.avg} ${o.comp} If we don't fix this, ${o.risk}. My recommendation is to invest in ${o.invest}. The cost is 800 thousand, and we can recover it in eighteen months. I need a decision from this team by the end of October. Thank you.`;
const boringEnd = (o) => `My recommendation is to invest in ${o.invest}. I need a decision by the end of October.`;

const thought = (o) => `Last quarter / ${o.lost}. // The reason / was ${o.reason}. // So this quarter / we're changing ${o.changing}. // Starting in January, / ${o.every} / will ${o.will}. // That's the commitment / I'm making today.`;

const dojo = (o) => `Thanks for joining. Here's the update on ${o.what}. We finished the testing phase last week, and the results were good. ${o.result} The next step is the training plan${o.for ? " for " + o.for : ""}, and then the launch in March. The budget is on track, and the main risk is ${o.risk}. To reduce it, we will run two extra test cycles in February.`;

const meeting = (o) => [
  { who: "Ana", text: `So the budget for ${o.budget} is approved, as long as we stay under eight hundred thousand.` },
  { who: "Pedro", text: `Good. I can send ${o.send} by Thursday.` },
  { who: "Linda", text: `And I'll book ${o.book} for next Tuesday.` },
  { who: "Ana", text: `Perfect. And we decided to start ${o.start} in January, right?` },
  { who: "Pedro", text: `Yes. Kenji will prepare ${o.prepare} by the end of the month.` }
];

function pack(name, o) {
  const p = { name, texts: {}, decks: o.decks || {} };
  if (o.baseline) p.texts.BASELINE = baseline(o.baseline);
  if (o.boss1) p.texts.BOSS = boss1(o.boss1);
  if (o.day2) p.texts.DAY2 = day2(o.day2);
  if (o.day3) p.texts.DAY3 = day3(o.day3);
  if (o.speedmap) p.texts.SPEEDMAP = speedmap(o.speedmap);
  if (o.boring) { p.texts.BORING = boring(o.boring); p.texts.BORING_END = boringEnd(o.boring); }
  if (o.thought) p.texts.THOUGHT = thought(o.thought);
  if (o.dojo) p.texts.DOJO = dojo(o.dojo);
  if (o.meeting) p.meeting = meeting(o.meeting);
  if (o.hook) p.texts.HOOK_TOPIC = o.hook;
  return p;
}

export const INDUSTRIES = {
  general: { name: "General business", texts: {}, decks: {} },

  tech: pack("Tech / IT", {
    baseline: { what: "projects", who: "users", w1: "faster systems", w2: "support", sched: "release", reduce: "downtime", visit: "data centers", org: "company" },
    boss1: { launch: "the new cloud platform", where: "regions", who: "key users", v1: "the faster response times", v2: "the clearer dashboards", m1: "Incidents", m2: "system availability", change: "the security requirements are changing", tight: "the schedule is too tight", review: "the architecture", staff: "support", exec: "executive team" },
    day2: { review: "service review", r1: "System availability reached ninety-nine point eight percent", r2: "We closed four thousand tickets, and most of them were solved on the same day", team: "service desk", reqs: "requests", tool: "monitoring", who: "users", hire: "two new support engineers", every: "major incident with the business" },
    day3: { finished: "the system upgrade in the test environment", a1: "tested sixty interfaces", a2: "fixed nine defects", deliv: "the test report", asked: "the key users", liked: "the new screens", prob: "the approval workflow", changed: "the configuration", approver: "the change board", approved: "the production date", signed: "the support contract with the vendor", started: "the cutover plan", overall: "the project", n1: "freeze the code", n2: "book the go-live weekend" },
    speedmap: { nums: "incident numbers", units: "regions", key: "response time in São Paulo improved by forty percent", changed: "automated the first-level checks", noticed: "the users", rec: "we roll out the automation to every region" },
    boring: { area: "IT", r1: "System availability was ninety-nine point five percent, which is above our target", grew: "The finance systems were the most stable.", complaints: "Tickets", problem: "disaster recovery", avg: "Today, a full recovery takes nine hours.", comp: "The industry standard is four.", risk: "a major outage could stop the business for a full day", invest: "a second data center region" },
    thought: { lost: "we had two major outages", reason: "a single point of failure", changing: "the architecture", every: "every critical system", will: "have a backup region" },
    dojo: { what: "the new monitoring platform", result: "The new alerts caught ninety percent of the incidents before users noticed them.", risk: "the data migration" },
    meeting: { budget: "the cloud migration", send: "the vendor comparison", book: "the architecture review", start: "the pilot with the finance systems", prepare: "the migration plan" },
    hook: "why we need to automate our service desk",
    decks: {
      HOTSEAT: ["Why did the go-live slip by two weeks?", "Why should we approve your cloud budget?", "I'm not convinced by your availability numbers.", "What's the biggest security risk in your plan?", "The business complained about the last outage. What happened?", "What would you do differently on the next upgrade?", "Give me one reason not to cancel this project.", "Can you give me an exact go-live date?", "Your team seems tired after the migration. Is everything okay?"],
      SAYNO: ["Can your team also support the new acquisition's systems from Monday?", "Can you move the go-live two weeks earlier?", "Can you join every change board meeting from now on?"],
      QA: ["How much downtime will the migration cause?", "What happens if we do nothing?", "Who will own the system after go-live?", "Why now, and not next year?"],
      OPENER: ["Weekly IT operations meeting: decide the on-call schedule, 20 minutes", "Project kickoff: agree on the migration scope, 45 minutes", "Change board: approve the release, 30 minutes", "Incident review: choose two improvements, 25 minutes"]
    }
  }),

  sales: pack("Sales & customer success", {
    baseline: { what: "campaigns", who: "customers", w1: "faster answers", w2: "support", sched: "account", reduce: "churn", visit: "clients", org: "company" },
    boss1: { launch: "the new pricing", where: "markets", who: "biggest customers", v1: "the simpler contracts", v2: "the faster onboarding", m1: "Churn", m2: "sales", change: "the competition is changing", tight: "the targets are too high", review: "the discount policy", staff: "customer success", exec: "executive team" },
    day2: { review: "business review", r1: "We reached one hundred eight percent of our sales target", r2: "Customer satisfaction is at eighty-seven percent, and renewals are up", team: "onboarding", reqs: "new customers", tool: "CRM", who: "customers", hire: "two customer success managers", every: "customer at risk with the account owner" },
    day3: { finished: "the negotiation with our biggest prospect", a1: "presented the final proposal", a2: "answered thirty questions", deliv: "the contract", asked: "the client", liked: "the price", prob: "the pilot and the support terms", changed: "the terms", approver: "their board", approved: "the deal", signed: "two renewals with existing customers", started: "the onboarding plan", overall: "the quarter", n1: "prepare the kickoff", n2: "assign the account team" },
    speedmap: { nums: "sales numbers", units: "regions", key: "São Paulo grew by eighteen percent", changed: "changed the follow-up process", noticed: "the customers", rec: "we invest more in São Paulo" },
    boring: { area: "sales", r1: "Revenue was 4.2 million, which is 12 percent above target", complaints: "Customer complaints", problem: "churn", avg: "On average, we lose nine customers a month.", comp: "Our best competitor loses five.", risk: "we will miss next year's target", invest: "a dedicated customer success team" },
    thought: { lost: "we lost two big customers", reason: "slow support", changing: "the process", every: "every key account", will: "have a named manager" },
    dojo: { what: "the new customer portal", result: "Customers solved ninety percent of their questions without calling us.", for: "the sales team", risk: "the CRM integration" },
    meeting: { budget: "the Alpha account discount", send: "the revised proposal", book: "the meeting with their CFO", start: "the pilot", prepare: "the onboarding plan" },
    hook: "why we need a customer success team",
    decks: {
      HOTSEAT: ["Why are you two deals behind target?", "Why should we approve more discount for this client?", "I'm not convinced by your pipeline numbers.", "What's the biggest risk in your forecast?", "A key customer complained about your team. What happened?", "What would you do differently with this account?", "Give me one reason not to drop this customer.", "Can you give me an exact closing date?", "Your team seems tired at the end of the quarter. Is everything okay?"],
      SAYNO: ["Can you give this client a 25 percent discount today?", "Can your team also cover the northern region from Monday?", "Can you deliver the proposal two days earlier?"],
      QA: ["How much will this cost the customer?", "What happens if we lose this account?", "Who will own the relationship?", "Why now, and not next year?"],
      OPENER: ["Weekly pipeline meeting: decide the top five deals, 20 minutes", "Client kickoff: agree on the success plan, 45 minutes", "Quarterly business review: approve next quarter's plan, 30 minutes", "Lost-deal review: choose two improvements, 25 minutes"]
    }
  }),

  finance: pack("Finance", {
    baseline: { what: "projects", who: "business partners", w1: "faster reports", w2: "analysis", sched: "closing", reduce: "costs", visit: "subsidiaries", org: "company" },
    boss1: { launch: "the new budgeting tool", where: "countries", who: "budget owners", v1: "the faster process", v2: "the clearer reports", m1: "Costs", m2: "margins", change: "interest rates are changing", tight: "the forecast is too optimistic", review: "the assumptions", staff: "analysis", exec: "executive team" },
    day2: { review: "finance review", r1: "Our operating margin reached eighteen percent", r2: "We closed the books in five days, two days faster than last year", team: "planning", reqs: "requests", tool: "reporting", who: "business partners", hire: "two new analysts", every: "major cost center with its owner" },
    day3: { finished: "the quarterly close", a1: "reconciled forty accounts", a2: "fixed eleven errors", deliv: "the final report", asked: "the business controllers", liked: "the new dashboards", prob: "the cost allocations", changed: "the rules", approver: "the audit committee", approved: "the results", signed: "the contract with the new bank", started: "the budget process", overall: "the close", n1: "prepare the forecast", n2: "book the board presentation" },
    speedmap: { nums: "numbers", units: "business units", key: "the Brazilian unit increased its margin by eighteen percent", changed: "renegotiated its main contracts", noticed: "the business", rec: "we apply the same approach to every unit" },
    boring: { area: "finance", r1: "Revenue was 4.2 million, which is 12 percent above budget", complaints: "Overdue invoices", problem: "our cash cycle", avg: "On average, customers pay in nine weeks.", comp: "Our competitors collect in five.", risk: "we will need more credit next year", invest: "an automated collections system" },
    thought: { lost: "we missed the forecast by four percent", reason: "late data", changing: "the process", every: "every unit", will: "report on day three" },
    dojo: { what: "the new planning tool", result: "Budget owners completed ninety percent of their plans without help.", risk: "the data from the old system" },
    meeting: { budget: "the new collections system", send: "the supplier comparison", book: "the meeting with the auditors", start: "with the Brazilian unit", prepare: "the business case" },
    hook: "why we need to automate our monthly close",
    decks: {
      HOTSEAT: ["Why did the close take two days longer this month?", "Why should we approve your budget request?", "I'm not convinced by your forecast.", "What's the biggest risk in these numbers?", "A business unit complained about your team. What happened?", "What would you do differently in the next budget cycle?", "Give me one reason not to cut this cost.", "Can you give me an exact number by Friday?", "Your team seems tired after the year-end close. Is everything okay?"],
      SAYNO: ["Can you approve this extra spending today, without the business case?", "Can your team prepare the board deck two days earlier?", "Can you also take over the tax reporting from Monday?"],
      QA: ["What's the return on this investment?", "What happens if we do nothing?", "Who will own this budget?", "Why now, and not next year?"],
      OPENER: ["Monthly close meeting: decide the open adjustments, 20 minutes", "Budget kickoff: agree on the planning calendar, 45 minutes", "Investment committee: approve the project, 30 minutes", "Audit follow-up: choose two improvements, 25 minutes"]
    }
  }),

  hr: pack("HR / People", {
    baseline: { what: "programs", who: "employees", w1: "faster answers", w2: "development", sched: "training", reduce: "turnover", visit: "teams", org: "company" },
    boss1: { launch: "the new onboarding program", where: "countries", who: "new hires", v1: "the clearer first week", v2: "the faster access to tools", m1: "Turnover", m2: "engagement", change: "the job market is changing", tight: "the hiring plan is too ambitious", review: "the salary bands", staff: "recruiting", exec: "executive team" },
    day2: { review: "people review", r1: "Our engagement score reached seventy-eight percent", r2: "We hired one hundred twenty people, and most of them started on time", team: "recruiting", reqs: "open positions", tool: "HR", who: "managers", hire: "two new recruiters", every: "resignation with the manager" },
    day3: { finished: "the annual performance cycle", a1: "trained forty managers", a2: "reviewed eleven appeals", deliv: "the final report", asked: "the managers", liked: "the new forms", prob: "the rating scale", changed: "the guidelines", approver: "the leadership team", approved: "the salary budget", signed: "the contract with the new training provider", started: "the development plans", overall: "the cycle", n1: "prepare the communication", n2: "book the calibration sessions" },
    speedmap: { nums: "turnover numbers", units: "regions", key: "in São Paulo, turnover fell by eighteen percent", changed: "changed the onboarding process", noticed: "new hires", rec: "we use the same onboarding everywhere" },
    boring: { area: "people", r1: "We hired 420 people, which is 12 percent above plan", complaints: "Complaints", problem: "time to hire", avg: "On average, a position stays open for nine weeks.", comp: "Our competitors fill it in five.", risk: "we will lose good candidates next year", invest: "a new recruiting platform" },
    thought: { lost: "we lost two senior engineers", reason: "a lack of career paths", changing: "the process", every: "every employee", will: "have a development plan" },
    dojo: { what: "the new HR portal", result: "Employees completed ninety percent of their requests without help.", for: "managers", risk: "the data migration" },
    meeting: { budget: "the leadership program", send: "the provider comparison", book: "the session with the regional managers", start: "with the new managers", prepare: "the program outline" },
    hook: "why we need a leadership program for new managers",
    decks: {
      HOTSEAT: ["Why are thirty positions still open?", "Why should we approve your training budget?", "I'm not convinced by your engagement numbers.", "What's the biggest risk in your hiring plan?", "A manager complained about your team. What happened?", "What would you do differently in the next reorganization?", "Give me one reason not to cancel this program.", "Can you give me an exact start date for the new hires?", "Your team seems tired after the performance cycle. Is everything okay?"],
      SAYNO: ["Can you fill these ten positions by Friday?", "Can your team also run the company event next month?", "Can you skip the consultation process to save time?"],
      QA: ["How much will this program cost?", "What happens if we do nothing?", "Who will own this process?", "Why now, and not next year?"],
      OPENER: ["Weekly recruiting meeting: decide the priority roles, 20 minutes", "Program kickoff: agree on the training scope, 45 minutes", "Leadership review: approve the salary budget, 30 minutes", "Exit-interview review: choose two improvements, 25 minutes"]
    }
  }),

  marketing: pack("Marketing", {
    baseline: { what: "campaigns", who: "customers", w1: "simpler messages", w2: "content", sched: "campaign", reduce: "acquisition costs", visit: "agencies", org: "brand" },
    boss1: { launch: "the new brand campaign", where: "markets", who: "target customers", v1: "the clearer message", v2: "the stronger visuals", m1: "Cost per lead", m2: "brand awareness", change: "the social media algorithms are changing", tight: "the launch date is too tight", review: "the media plan", staff: "content", exec: "executive team" },
    day2: { review: "marketing review", r1: "We generated twelve thousand qualified leads", r2: "Website traffic grew by thirty percent, and most of it came from organic search", team: "content", reqs: "campaign requests", tool: "analytics", who: "sales colleagues", hire: "two content designers", every: "campaign with the sales team" },
    day3: { finished: "the launch campaign for the new product", a1: "produced forty ads", a2: "tested eleven headlines", deliv: "the final videos", asked: "a group of customers", liked: "the main message", prob: "the landing page", changed: "the call to action", approver: "the brand committee", approved: "the media budget", signed: "the contract with the new agency", started: "the influencer program", overall: "the campaign", n1: "launch the ads on Monday", n2: "book the results review" },
    speedmap: { nums: "campaign numbers", units: "channels", key: "email conversion grew by eighteen percent", changed: "personalized the subject lines", noticed: "the customers", rec: "we personalize every email campaign" },
    boring: { area: "marketing", r1: "We generated 4.2 thousand leads, which is 12 percent above target", grew: "Social media grew the most.", complaints: "Unsubscribes", problem: "our cost per lead", avg: "On average, one lead costs us nine dollars.", comp: "Our best competitor pays five.", risk: "we will run out of budget before the end of the year", invest: "a marketing automation platform" },
    thought: { lost: "our campaign missed its target", reason: "a message that was not clear", changing: "the process", every: "every campaign", will: "be tested with customers first" },
    dojo: { what: "the new brand guidelines", result: "Teams created ninety percent of their materials without asking the brand team.", for: "the regional teams", risk: "the old materials still in use" },
    meeting: { budget: "the summer campaign", send: "the agency proposals", book: "the photo shoot", start: "the social media tests", prepare: "the media plan" },
    hook: "why we need to test every campaign with customers first",
    decks: {
      HOTSEAT: ["Why did the campaign miss its lead target?", "Why should we approve your media budget?", "I'm not convinced by your brand awareness numbers.", "What's the biggest risk in your launch plan?", "Sales complained about the quality of your leads. What happened?", "What would you do differently in the next campaign?", "Give me one reason not to cut the marketing budget.", "Can you show me the exact return on this campaign?", "Your team seems tired after the launch. Is everything okay?"],
      SAYNO: ["Can you launch the campaign one week earlier?", "Can your team also create all the sales presentations from Monday?", "Can you double the leads next month with the same budget?"],
      QA: ["How much will this campaign cost?", "What happens if we do nothing?", "Who will own the results?", "Why now, and not next year?"],
      OPENER: ["Weekly marketing meeting: decide the campaign priorities, 20 minutes", "Campaign kickoff: agree on the message and the channels, 45 minutes", "Brand committee: approve the new visuals, 30 minutes", "Campaign review: choose two improvements, 25 minutes"]
    }
  }),

  ops: pack("Operations & logistics", {
    baseline: { what: "projects", who: "customers", w1: "faster deliveries", w2: "tracking", sched: "delivery", reduce: "costs", visit: "warehouses", org: "company" },
    boss1: { launch: "the new routing system", where: "markets", who: "biggest clients", v1: "the faster deliveries", v2: "the clearer tracking", m1: "Costs", m2: "on-time delivery", change: "fuel prices are changing", tight: "the schedule is too tight", review: "the routes", staff: "warehouse", exec: "executive team" },
    day2: { review: "operations review", r1: "On-time delivery reached ninety-four percent", r2: "We shipped two million orders, and most of them arrived on time", team: "warehouse", reqs: "orders", tool: "tracking", who: "clients", hire: "twenty new operators", every: "late delivery with the carrier" },
    day3: { finished: "the move to the new warehouse", a1: "tested forty docks", a2: "fixed eleven problems", deliv: "the first orders", asked: "the drivers", liked: "the new layout", prob: "the loading times", changed: "the schedule", approver: "the operations board", approved: "the budget for phase two", signed: "the contract with the new carrier", started: "the training plan", overall: "the project", n1: "prepare the peak season plan", n2: "book extra trucks" },
    speedmap: { nums: "delivery numbers", units: "regions", key: "in São Paulo, on-time delivery grew by eighteen percent", changed: "changed the picking process", noticed: "the clients", rec: "we use the same process in every warehouse" },
    dojo: { what: "the new warehouse system", result: "Operators completed ninety percent of the orders without help.", risk: "the inventory migration" },
    hook: "why we need a second warehouse",
    decks: {
      HOTSEAT: ["Why are deliveries two days late this month?", "Why should we approve your budget for new trucks?", "I'm not convinced by your on-time numbers.", "What's the biggest risk in your peak season plan?", "A client complained about a lost shipment. What happened?", "What would you do differently next peak season?", "Give me one reason not to outsource the warehouse.", "Can you give me an exact date for the new routes?", "Your team seems tired after the peak. Is everything okay?"],
      SAYNO: ["Can you deliver this order tomorrow, without extra cost?", "Can your team also run the night shift from Monday?", "Can you cut the delivery time in half next month?"],
      QA: ["How much will the new routes cost?", "What happens if we do nothing?", "Who will own the warehouse project?", "Why now, and not next year?"],
      OPENER: ["Daily operations meeting: decide today's priorities, 15 minutes", "Project kickoff: agree on the warehouse move plan, 45 minutes", "Monthly review: approve the peak season plan, 30 minutes", "Incident review: choose two safety improvements, 25 minutes"]
    }
  }),

  health: pack("Healthcare", {
    baseline: { what: "projects", who: "patients", w1: "shorter waiting times", w2: "communication", sched: "shift", reduce: "waiting times", visit: "clinics", org: "hospital group" },
    boss1: { launch: "the new appointment system", where: "clinics", who: "patients", v1: "the shorter waiting times", v2: "the clearer reminders", m1: "Missed appointments", m2: "satisfaction", change: "the regulations are changing", tight: "the schedule is too tight", review: "the patient flow", staff: "nursing", exec: "board" },
    day2: { review: "clinical operations review", r1: "Patient satisfaction reached eighty-seven percent", r2: "We treated twelve thousand patients, and most of them were seen on time", team: "nursing", reqs: "patients", tool: "scheduling", who: "patients", hire: "ten new nurses", every: "serious delay with the team" },
    day3: { finished: "the first phase of the new electronic records system", a1: "trained forty nurses", a2: "fixed eleven issues", deliv: "the final report", asked: "the doctors", liked: "the new screens", prob: "the prescriptions", changed: "the configuration", approver: "the board", approved: "the budget for phase two", signed: "the contract with the new supplier", started: "the training plan", overall: "the project", n1: "prepare the go-live plan", n2: "book extra staff for the first week" },
    speedmap: { nums: "waiting times", units: "clinics", key: "in São Paulo, waiting times fell by eighteen percent", changed: "changed the triage process", noticed: "the patients", rec: "we use the same triage in every clinic" },
    boring: { area: "clinical operations", r1: "We treated 42 thousand patients, which is 12 percent above plan", grew: "The northeast clinics grew the most.", complaints: "Complaints", problem: "waiting time", avg: "On average, patients wait nine days for an appointment.", comp: "The best hospitals in the region need five.", risk: "patients will go elsewhere next year", invest: "a second outpatient clinic in Recife" },
    thought: { lost: "we had two serious delays in the emergency room", reason: "the night shift", changing: "the schedule", every: "every night shift", will: "have a senior nurse" },
    dojo: { what: "the new scheduling system", result: "Patients booked ninety percent of their appointments without calling us.", for: "the reception teams", risk: "the data migration" },
    meeting: { budget: "the new outpatient clinic", send: "the equipment list", book: "the site visit", start: "hiring nurses", prepare: "the job descriptions" },
    hook: "why we need online appointment booking",
    decks: {
      HOTSEAT: ["Why are waiting times up this month?", "Why should we approve your request for more staff?", "I'm not convinced by your patient satisfaction numbers.", "What's the biggest risk in your plan?", "A patient's family complained about your team. What happened?", "What would you do differently next winter?", "Give me one reason not to close this clinic.", "Can you give me an exact date for the new system?", "Your team seems exhausted after the winter peak. Is everything okay?"],
      SAYNO: ["Can your team cover two extra night shifts this week?", "Can you open the new clinic a month earlier?", "Can you skip the training to save time?"],
      QA: ["How much will this cost?", "What happens to patients if we do nothing?", "Who will own this project?", "Why now, and not next year?"],
      OPENER: ["Daily huddle: decide today's priorities, 15 minutes", "Project kickoff: agree on the new clinic plan, 45 minutes", "Monthly quality review: approve the action plan, 30 minutes", "Incident review: choose two safety improvements, 25 minutes"]
    }
  }),
  food: pack("Food & hospitality", {
    baseline: { what: "menu projects", who: "guests", w1: "faster service", w2: "vegetarian options", sched: "kitchen", reduce: "food waste", visit: "restaurants", org: "restaurant group" },
    boss1: { launch: "the new seasonal menu", where: "restaurants", who: "guests", v1: "the fresher ingredients", v2: "the faster service", m1: "Food waste", m2: "guest ratings", change: "our main supplier is raising prices", tight: "the kitchen schedule is too tight", review: "the supplier contracts", staff: "kitchen", exec: "owners" },
    day2: { review: "restaurant performance review", r1: "Guest satisfaction reached ninety-one percent", r2: "We served forty thousand guests, and most tables got their main course in under fifteen minutes", team: "kitchen", reqs: "orders", tool: "ordering", who: "guests", hire: "six new cooks", every: "late order with the team" },
    day3: { finished: "the opening of the new terrace", a1: "trained eight new waiters", a2: "tested the new menu with forty guests", deliv: "the final menu", asked: "the head chefs", liked: "the new dishes", prob: "the delivery app", changed: "the order settings", approver: "the owners", approved: "the budget for the second kitchen", signed: "the contract with a local farm", started: "the allergy training", overall: "the opening", n1: "prepare the summer menu", n2: "book extra staff for the first weekend" },
    speedmap: { nums: "food costs", units: "restaurants", key: "in Lisbon, food waste fell by eighteen percent", changed: "changed the way they plan the daily prep", noticed: "the other managers", rec: "we use the same prep plan in every restaurant" },
    boring: { area: "restaurant operations", r1: "We served 42 thousand guests, which is 12 percent above plan", grew: "The city-center restaurants grew the most.", complaints: "Guest complaints", problem: "the waiting time for main courses", avg: "On average, guests wait twenty-two minutes for their main course.", comp: "The best restaurants in the city need twelve.", risk: "guests will go elsewhere next year", invest: "a second kitchen line in our busiest restaurant" },
    thought: { lost: "we had two serious complaints about allergies", reason: "the busy Friday shift", changing: "the briefing", every: "every service", will: "start with an allergy check" },
    dojo: { what: "the new kitchen display system", result: "Orders reached the kitchen thirty seconds faster, and mistakes dropped by half.", for: "the waiters and cooks", risk: "the busy weekend shifts" },
    meeting: { budget: "the new terrace", send: "the furniture list", book: "the health inspection", start: "hiring summer staff", prepare: "the job ads" },
    hook: "why we should cut the menu by a third",
    decks: {
      HOTSEAT: ["Why are food costs up eight percent this month?", "Why should we approve your request for two more cooks?", "I'm not convinced by your guest satisfaction numbers.", "What's the biggest risk in the new menu?", "We got two bad reviews about slow service. What happened?", "What would you do differently next summer?", "Give me one reason not to close the terrace in winter.", "Can you give me an exact date for the new kitchen?", "Your team seems exhausted after the Christmas season. Is everything okay?"],
      SAYNO: ["Can the kitchen add a tasting menu for Saturday's private event?", "Can you open the new restaurant a month earlier?", "Can you skip the allergy training to save time?"],
      QA: ["How long until the new menu pays back?", "What happens if the supplier is late again?", "Who will own the food safety plan?", "Why change the menu now, before the summer?"],
      OPENER: ["Pre-service briefing: today's specials, allergies and VIP tables, 10 minutes", "New menu kickoff: agree on the dishes and prices, 45 minutes", "Monthly cost review: approve the supplier plan, 30 minutes", "Complaint review: choose two service improvements, 25 minutes"]
    }
  })
};
export const INDUSTRY_ORDER = ["general", "tech", "sales", "marketing", "finance", "hr", "ops", "health", "food"];
