// The words printed on the papers, in both languages. Cases, names, figures and prices are illustrative.
export const LANG = document.documentElement.lang === 'lv' ? 'lv' : 'en';
const one = (n) => n % 10 === 1 && n % 100 !== 11, p2 = (n) => String(n).padStart(2, '0');
const R = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const M = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  lv: ['janv.', 'febr.', 'marts', 'apr.', 'maijs', 'jūn.', 'jūl.', 'aug.', 'sept.', 'okt.', 'nov.', 'dec.'],
};
const long = { en: (d) => `${d.getDate()} ${M.en[d.getMonth()]} ${d.getFullYear()}`, lv: (d) => `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()}.` };

export const W = {
  en: {
    long: long.en,
    // Fourteen matters with days to a deadline, for the untidy office tables in the heap.
    cases: [['Tax dispute', 12, 1], ['Building permit', 4, 0], ['Social benefit', 21, 1], ['Driving licence', 34, 0], ['Customs penalty', 9, 0], ['Residence permit', 27, 1], ['Land use plan', 2, 1], ['Pension review', 40, 0], ['Public procurement', 16, 0], ['Water permit', 31, 0], ['Excise licence', 24, 1], ['Data protection fine', 7, 0], ['School closure', 18, 1], ['Property tax', 37, 0]],
    messy: [(n, d) => `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${String(d.getFullYear()).slice(2)}  ${n.toLowerCase()}`, (n, d) => `${n.toUpperCase()}  ${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`, (n, d) => `${n}, due ${d.getDate()} ${M.en[d.getMonth()].slice(0, 3)}`, (n, d) => `${d.getDate()}.${R[d.getMonth()]}  ${n}`],
    person: ['Person A', 'Person B'],
    page: { title: 'Decision', place: 'Rīga, 14 March 2025', text: [['The applicant '], ['A', 'Daniel Hughes'], [' asks the court to set the decision aside. The representative of '], ['A', 'Mr Hughes'], [' argued that it was unlawful. The Senate granted the request of '], ['A', 'D. Hughes'], ['.']] },
    kinds: ['Judgment', 'Decision', 'Ancillary decision', 'Judgment', 'Decision on an appeal'],
    says: [
      [['The court heard '], ['A', 'Mr Hughes'], [' and '], ['B', 'Ms Collins'], ['.']], [['The case of '], ['A', 'Mr Hughes'], [' is to be examined in written proceedings.']], [['The court declares that '], ['A', 'Daniel Hughes'], [' is entitled to compensation.']],
      [['The authority informed '], ['A', 'Mr Hughes'], [' of its decision too late.']], [['Parties: '], ['A', 'D. Hughes'], [', '], ['B', 'S. Collins'], ['.']], [['The Senate finds that the rights of '], ['A', 'Mr Hughes'], [' were not infringed.']],
      [['The respondent '], ['B', 'Sarah Collins'], [' disputes the claim of '], ['A', 'D. Hughes'], ['.']], [['A', 'Daniel Hughes'], [' asked for the time limit to be extended.']], [['The costs are to be recovered from '], ['A', 'D. Hughes'], ['.']],
      [['Notice was sent to '], ['A', 'Mr Hughes'], [' in March 2025.']], [['The Senate ordered '], ['A', 'Mr Hughes'], [' to submit explanations.']],
    ],
    date3: ['October 2026', 'Parliamentary elections'], plates: ['Supreme Court of Latvia', 'Central Election Commission', 'Vidzeme University', 'State Administration School'],
    offer: ['Systems', 'Training', 'Websites'], gates: ['Security requirements', 'Security audits', 'Accessibility'], server: 'The court’s server',
    tools: ['Document anonymiser', 'Similar arguments', 'Case-law tools', 'Statistics', 'Staff tools'],
    // Round 12: the two servers, the audit papers and the labels of the opening desk.
    net: ['A decision with names', 'The court’s own server', 'Outside AI service: gets the full text'],
    vault: ['Decisions with names', 'The AI runs on the court’s server', 'Anonymised: Person A', 'Outside AI service: gets nothing'],
    audit: { req: 'Security requirements', aud: 'Security audit', site: 'Website: cvk.lv', ok: 'PASSED', result: 'Result', items: ['Access control', 'Event logs', 'Data protection', 'Vulnerability testing', 'Accessibility'] },
    // Round 19: each work on the opening desk says what it changed, then for whom; the last entry is the caption over the desk.
    desk: [['Customers get a price, even at night', 'Timber warehouse'], ['Names hidden by AI, nothing sent out', 'Supreme Court'], ['Customers get a price, even at night', 'Timber warehouse'], ['Election results for all of Latvia', 'Central Election Commission'], ['More than 300 attendees', 'Hands-on AI lectures'], ['Similar arguments and case law', 'Supreme Court'], ['From idea to prototype', 'Mentor since 2024'], { cap: 'Some of my work. Pick any piece to read its story.' }],
    atHome: { t: 'Supreme Court of Latvia', s: 'Tools' },
    coach: { mark: 'this first', notes: ['Who will use it?', 'What can you drop?'] },
    badge: { t: 'Mentor', r: [['State Administration School of Latvia', '2024–2026'], ['Riga TechGirls', 'From idea to prototype']] },
    inv: { t: 'Warehouse system', live: 'live', s: 'Stock right now', h: ['Product', 'Size', 'Length', 'In stock'], r: [['Decking board', '45 × 145', '4.2 m', '214 pcs'], ['Decking board', '28 × 120', '4.2 m', '96 pcs'], ['Board', '25 × 150', '4.0 m', '380 pcs'], ['Beam', '50 × 100', '6.0 m', '142 pcs']], q: 'Checked by the AI assistant at 23:47' },
    link: ['Customer’s WhatsApp', 'Warehouse system'],
    calc: { t: 'Warehouse system', live: 'live', s: 'Working out the price', item: 'Decking board 45 × 145, 4.2 m', qty: '60 pcs', r: [['60 pcs × €9.40', '€564.00'], ['Delivery to Rīga', '€40.00'], ['Total incl. VAT', '€604.00']], q: 'Prices from the warehouse system at 23:47' },
    sale: ['60 pcs to the customer', '154 left in stock'],
    auto: { t: 'Automations', live: 'monitored', h: ['Process', 'Last run', 'Status'], r: [['Invoice entry', '08:14', 'running'], ['Sorting requests', '08:10', 'running'], ['Weekly report', '07:30', 'running'], ['Contract check', '08:02', 'waiting for a person']], card: 'Waiting for your decision', cs: 'Contract with a new supplier', ok: 'Approve', no: 'Reject', q: 'Each one tested before it went live' },
    sys: ['Repetitive work', 'Monitoring', 'A person decides'],
    deal: { t: 'Contract', s: 'with a new supplier', p: ['Supplier', 'Buyer'] },
    proto: { app: 'Application', f: ['Name', 'Email', 'Your idea'], b: 'Send', sk: 'Idea', note: 'what should people fill in?' },
    mentor: ['Idea', 'Two months', 'A prototype people can use'],
    craft: ['Custom order', '20 pcs cut to 3.1 m and painted'],
    chat: { who: 'Timber warehouse', sub: 'AI assistant', q: 'Do you have decking boards 45 × 145, 4.2 m? I need 60.', a: 'Yes, 214 in stock.', a2: '60 × €9.40 is €564.00. Delivery to Rīga is €40.00, so €604.00 in total incl. VAT.', pdf: 'Quote 1247.pdf', t: ['23:47', '23:47', '23:47', '23:48'] },
    quote: { h: 'Quote 1247', valid: 'valid for 14 days', rows: [['Decking board 45 × 145, 4.2 m', '60 pcs × €9.40', '€564.00'], ['Delivery to Rīga', '', '€40.00']], total: ['Total incl. VAT', '€604.00'], note: 'Prices from live stock at the time of the quote.' },
  },
  lv: {
    long: long.lv,
    cases: [['Nodokļu strīds', 12, 1], ['Būvatļauja', 4, 0], ['Sociālais pabalsts', 21, 1], ['Vadītāja apliecība', 34, 0], ['Muitas sods', 9, 0], ['Uzturēšanās atļauja', 27, 1], ['Detālplānojums', 2, 1], ['Pensijas pārrēķins', 40, 0], ['Publiskais iepirkums', 16, 0], ['Ūdens resursu atļauja', 31, 0], ['Akcīzes licence', 24, 1], ['Datu aizsardzības sods', 7, 0], ['Skolas slēgšana', 18, 1], ['Nekustamā īpašuma nodoklis', 37, 0]],
    messy: [(n, d) => `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${String(d.getFullYear()).slice(2)}  ${n.toLowerCase()}`, (n, d) => `${n.toUpperCase()}  ${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`, (n, d) => `${n}, termiņš ${p2(d.getDate())}/${p2(d.getMonth() + 1)}`, (n, d) => `${d.getDate()}.${R[d.getMonth()]}  ${n}`],
    person: ['[pers. A]', '[pers. B]'],
    page: { title: 'Lēmums', place: 'Rīgā, 14.03.2025.', text: [['Pieteicējs '], ['A', 'Jānis Bērziņš'], [' lūdz atcelt lēmumu. '], ['A', 'Jāņa Bērziņa'], [' pārstāvis norādīja, ka tas ir prettiesisks. Senāts uzdeva '], ['A', 'Jānim Bērziņam'], [' iesniegt paskaidrojumus.']] },
    kinds: ['Spriedums', 'Lēmums', 'Blakus lēmums', 'Spriedums', 'Rīcības sēdes lēmums'],
    says: [
      [['Tiesa uzklausīja '], ['A', 'Jāni Bērziņu'], [' un '], ['B', 'Annu Ozolu'], ['.']], [['A', 'Jāņa Bērziņa'], [' lietu izskatīt rakstveida procesā.']], [['Atzīt, ka '], ['A', 'Jānim Bērziņam'], [' ir tiesības saņemt atlīdzību.']],
      [['Iestāde lēmumu '], ['A', 'Jānim Bērziņam'], [' paziņoja novēloti.']], [['Lietas dalībnieki: '], ['A', 'Jānis Bērziņš'], [', '], ['B', 'Anna Ozola'], ['.']], [['Senāts atzīst, ka '], ['A', 'Jāņa Bērziņa'], [' tiesības nav aizskartas.']],
      [['Atbildētāja '], ['B', 'Anna Ozola'], [' iebilst pret '], ['A', 'Jāņa Bērziņa'], [' prasību.']], [['A', 'Jānis Bērziņš'], [' lūdza pagarināt termiņu.']], [['Tiesāšanās izdevumus piedzīt no '], ['A', 'Jāņa Bērziņa'], ['.']],
      [['Paziņojums '], ['A', 'Jānim Bērziņam'], [' nosūtīts 2025. gada martā.']], [['Senāts uzdeva '], ['A', 'Jānim Bērziņam'], [' iesniegt paskaidrojumus.']],
    ],
    date3: ['2026. gada oktobris', 'Saeimas vēlēšanas'], plates: ['Augstākā tiesa', 'Centrālā vēlēšanu komisija', 'Vidzemes Augstskola', 'Valsts administrācijas skola'],
    offer: ['Sistēmas', 'Mācības', 'Mājaslapas'], gates: ['Drošības prasības', 'Drošības auditi', 'Piekļūstamība'], server: 'Tiesas serveris',
    tools: ['Anonimizētājs', 'Līdzīgi argumenti', 'Judikatūras rīki', 'Statistika', 'Darbinieku rīki'],
    net: ['Nolēmums ar vārdiem', 'Tiesas serveris', 'Ārējs AI rīks saņem visu tekstu'],
    vault: ['Nolēmumi ar vārdiem', 'AI darbojas tiesas serverī', 'Vārdu vietā [pers. A]', 'Ārējs AI rīks nesaņem neko'],
    audit: { req: 'Drošības prasības', aud: 'Drošības audits', site: 'Vietne: cvk.lv', ok: 'IZTURĒTS', result: 'Rezultāts', items: ['Piekļuves kontrole', 'Notikumu žurnāli', 'Datu aizsardzība', 'Ievainojamību pārbaude', 'Piekļūstamība'] },
    desk: [['Klients saņem cenu arī naktī', 'Kokmateriālu noliktava'], ['AI anonimizē tiesas serverī', 'Augstākā tiesa'], ['Klients saņem cenu arī naktī', 'Kokmateriālu noliktava'], ['Vēlēšanu rezultāti visai Latvijai', 'Centrālā vēlēšanu komisija'], ['Vairāk nekā 300 dalībnieku', 'Praktiskas AI lekcijas'], ['Līdzīgi argumenti un judikatūra', 'Augstākā tiesa'], ['No idejas līdz prototipam', 'Riga TechGirls mentors'], { cap: 'Daži no maniem darbiem. Izvēlieties jebkuru, lai uzzinātu vairāk.' }],
    atHome: { t: 'Augstākā tiesa', s: 'Rīki' },
    coach: { mark: 'šo vispirms', notes: ['Kas to lietos?', 'Ko var izmest?'] },
    badge: { t: 'Mentors', r: [['Valsts administrācijas skola', '2024–2026'], ['Riga TechGirls', 'No idejas līdz prototipam']] },
    inv: { t: 'Noliktavas sistēma', live: 'tiešsaistē', s: 'Atlikumi šobrīd', h: ['Prece', 'Izmērs', 'Garums', 'Atlikums'], r: [['Terases dēlis', '45 × 145', '4,2 m', '214 gab.'], ['Terases dēlis', '28 × 120', '4,2 m', '96 gab.'], ['Dēlis', '25 × 150', '4,0 m', '380 gab.'], ['Brusa', '50 × 100', '6,0 m', '142 gab.']], q: 'AI asistents pārbaudīja 23:47' },
    link: ['Klienta WhatsApp', 'Noliktavas sistēma'],
    calc: { t: 'Noliktavas sistēma', live: 'tiešsaistē', s: 'Cenas aprēķins', item: 'Terases dēlis 45 × 145, 4,2 m', qty: '60 gab.', r: [['60 gab. × 9,40 €', '564,00 €'], ['Piegāde uz Rīgu', '40,00 €'], ['Kopā ar PVN', '604,00 €']], q: 'Cenas no noliktavas sistēmas 23:47' },
    sale: ['60 gab. klientam', 'Noliktavā paliek 154'],
    auto: { t: 'Automatizācijas', live: 'uzraudzībā', h: ['Process', 'Pēdējoreiz', 'Statuss'], r: [['Rēķinu ievade', '08:14', 'darbojas'], ['Pieteikumu šķirošana', '08:10', 'darbojas'], ['Nedēļas atskaite', '07:30', 'darbojas'], ['Līguma pārbaude', '08:02', 'gaida cilvēku']], card: 'Gaida jūsu lēmumu', cs: 'Līgums ar jaunu piegādātāju', ok: 'Apstiprināt', no: 'Noraidīt', q: 'Katra pārbaudīta pirms ieviešanas' },
    sys: ['Vienveidīgais darbs', 'Uzraudzība', 'Lēmumu pieņem cilvēks'],
    deal: { t: 'Līgums', s: 'ar jaunu piegādātāju', p: ['Piegādātājs', 'Pircējs'] },
    proto: { app: 'Pieteikums', f: ['Vārds', 'E-pasts', 'Jūsu ideja'], b: 'Nosūtīt', sk: 'Ideja', note: 'ko cilvēki aizpildīs?' },
    mentor: ['Ideja', 'Divi mēneši', 'Prototips, ko var lietot'],
    craft: ['Nestandarta pasūtījums', '20 gab. sazāģēti 3,1 m un nokrāsoti'],
    chat: { who: 'Kokmateriālu noliktava', sub: 'AI asistents', q: 'Vai jums ir terases dēļi 45 × 145, 4,2 m? Vajag 60 gab.', a: 'Jā, noliktavā ir 214.', a2: '60 × 9,40 € ir 564,00 €. Piegāde uz Rīgu maksā 40,00 €, kopā ar PVN 604,00 €.', pdf: 'Piedāvājums 1247.pdf', t: ['23:47', '23:47', '23:47', '23:48'] },
    quote: { h: 'Piedāvājums 1247', valid: 'derīgs 14 dienas', rows: [['Terases dēlis 45 × 145, 4,2 m', '60 gab. × 9,40 €', '564,00 €'], ['Piegāde uz Rīgu', '', '40,00 €']], total: ['Kopā ar PVN', '604,00 €'], note: 'Cenas un atlikumi uz piedāvājuma brīdi.' },
  },
}[LANG];
