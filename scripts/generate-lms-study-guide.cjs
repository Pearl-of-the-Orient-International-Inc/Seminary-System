const fs = require("fs");
const path = require("path");
const {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} = require("docx");

const outputDirectory = path.resolve(__dirname, "..", "public", "study-materials");
const outputPath = path.join(outputDirectory, "chaplaincy-ministry-care-guide.docx");

const green = "0B4F2D";
const paleGreen = "E8F3EC";

const heading = (text, level = HeadingLevel.HEADING_1) =>
  new Paragraph({
    text,
    heading: level,
    spacing: { before: 260, after: 120 },
  });

const bullet = (text) =>
  new Paragraph({
    text,
    bullet: { level: 0 },
    spacing: { after: 70 },
  });

const cell = (text, options = {}) =>
  new TableCell({
    width: { size: options.width ?? 50, type: WidthType.PERCENTAGE },
    shading: options.header ? { type: ShadingType.CLEAR, fill: green } : undefined,
    borders: {
      top: { style: BorderStyle.SINGLE, color: "D9D9D9", size: 4 },
      bottom: { style: BorderStyle.SINGLE, color: "D9D9D9", size: 4 },
      left: { style: BorderStyle.SINGLE, color: "D9D9D9", size: 4 },
      right: { style: BorderStyle.SINGLE, color: "D9D9D9", size: 4 },
    },
    children: [
      new Paragraph({
        spacing: { before: 50, after: 50 },
        children: [
          new TextRun({
            text,
            bold: Boolean(options.header),
            color: options.header ? "FFFFFF" : "000000",
          }),
        ],
      }),
    ],
  });

const document = new Document({
  sections: [
    {
      properties: {
        page: {
          margin: { top: 900, right: 900, bottom: 900, left: 900 },
        },
      },
      children: [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 80 },
          children: [
            new TextRun({
              text: "Pearl of the Orient Theological Seminary and Colleges",
              bold: true,
              color: green,
              size: 24,
            }),
          ],
        }),
        new Paragraph({
          text: "Chaplaincy Ministry Care Guide",
          style: "Title",
          alignment: AlignmentType.CENTER,
          spacing: { after: 80 },
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 260 },
          children: [
            new TextRun({
              text: "Study material for Chaplaincy Ministry",
              italics: true,
              color: "555555",
            }),
          ],
        }),
        new Paragraph({
          shading: { type: ShadingType.CLEAR, fill: paleGreen },
          spacing: { before: 120, after: 180 },
          children: [
            new TextRun({
              text: "Purpose. This guide equips students to offer compassionate, ethical, and theologically grounded care to persons and families in moments of crisis, grief, transition, and hope.",
              bold: true,
            }),
          ],
        }),
        heading("Core Practices"),
        bullet("Begin with presence: introduce yourself, obtain consent to talk, and listen before giving advice or prayer."),
        bullet("Attend to the whole person: spiritual concerns often overlap with emotional, family, cultural, and practical needs."),
        bullet("Protect confidentiality and explain its limits when there is risk of harm, abuse, or a legal safeguarding duty."),
        bullet("Offer prayer, Scripture, ritual, or referral only in ways that respect the person's tradition, wishes, and autonomy."),
        heading("A Simple Pastoral Conversation"),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({ children: [cell("Stage", { header: true }), cell("Practice", { header: true })] }),
            new TableRow({ children: [cell("Welcome"), cell("Create safety, clarify your role, and ask permission to continue.")] }),
            new TableRow({ children: [cell("Listen"), cell("Use open questions and reflect both facts and feelings without rushing to fix the situation.")] }),
            new TableRow({ children: [cell("Discern"), cell("Identify immediate needs, strengths, supports, and any safeguarding concerns.")] }),
            new TableRow({ children: [cell("Respond"), cell("Agree on a next step: prayer, practical support, referral, or a follow-up conversation.")] }),
            new TableRow({ children: [cell("Record"), cell("Document only what your ministry policy requires and store it securely.")] }),
          ],
        }),
        heading("Reflection Questions"),
        bullet("How does your own theology of care shape the way you listen to people in distress?"),
        bullet("What boundaries help a chaplain remain compassionate without taking over another person's decisions?"),
        bullet("Which local community partners could you refer to when a concern exceeds pastoral support?"),
        heading("Prayerful Closing"),
        new Paragraph({
          text: "God of comfort, grant us attentive hearts, wise words, and humble courage as we accompany people entrusted to our care. Amen.",
          italics: true,
          spacing: { after: 100 },
        }),
      ],
    },
  ],
});

const createCompanionGuide = (title, subject, purpose, sections) =>
  new Document({
    sections: [{
      properties: { page: { margin: { top: 900, right: 900, bottom: 900, left: 900 } } },
      children: [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 80 },
          children: [new TextRun({ text: "Pearl of the Orient Theological Seminary and Colleges", bold: true, color: green, size: 24 })],
        }),
        new Paragraph({ text: title, style: "Title", alignment: AlignmentType.CENTER, spacing: { after: 80 } }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 260 },
          children: [new TextRun({ text: `Study material for ${subject}`, italics: true, color: "555555" })],
        }),
        new Paragraph({
          shading: { type: ShadingType.CLEAR, fill: paleGreen },
          spacing: { before: 120, after: 180 },
          children: [new TextRun({ text: purpose, bold: true })],
        }),
        ...sections.flatMap((section) => [heading(section.title), ...section.points.map(bullet)]),
      ],
    }],
  });

fs.mkdirSync(outputDirectory, { recursive: true });

Promise.all([
  Packer.toBuffer(document).then((buffer) => fs.writeFileSync(outputPath, buffer)),
  Packer.toBuffer(createCompanionGuide(
    "Contemporary Church Issues Discussion Guide",
    "Contemporary Church Issues",
    "Purpose. This guide helps students discuss current church challenges faithfully, thoughtfully, and with attention to the people affected by ministry decisions.",
    [
      { title: "Reading Current Contexts", points: ["Separate verified information from rumor, opinion, and social-media pressure.", "Ask how culture, economics, technology, and politics shape the question before the church."] },
      { title: "Pastoral Discernment", points: ["Read Scripture in context and consider the church's historic witness.", "Listen especially to people who may be harmed, excluded, or unheard.", "Name both convictions and uncertainty with humility."] },
      { title: "Discussion Prompts", points: ["How can a local church be faithful without becoming reactive or partisan?", "What practices build trust when believers disagree about a contemporary issue?", "How should a chaplain respond when a person seeks care but does not share the chaplain's beliefs?"] },
    ],
  )).then((buffer) => fs.writeFileSync(path.join(outputDirectory, "contemporary-church-issues-discussion-guide.docx"), buffer)),
  Packer.toBuffer(createCompanionGuide(
    "Introduction to Theology Foundations Notes",
    "Introduction to Theology",
    "Purpose. These notes introduce theology as faithful reflection on God, Scripture, the church, and life in the world.",
    [
      { title: "What Theology Does", points: ["Theology asks who God is, what God has done, and how people should live in response.", "It joins worship, study, prayer, reason, tradition, and service rather than treating doctrine as abstract information."] },
      { title: "Core Lenses", points: ["Scripture is the primary witness to God's saving work and the foundation for Christian teaching.", "Tradition, reason, and lived experience help communities interpret, test, and embody faith responsibly."] },
      { title: "Study Questions", points: ["How does the doctrine of creation shape Christian care for people and the world?", "Why does the incarnation matter for chaplaincy and pastoral presence?", "How can theology help the church practice humility while holding convictions?" ] },
    ],
  )).then((buffer) => fs.writeFileSync(path.join(outputDirectory, "introduction-to-theology-foundations-notes.docx"), buffer)),
]).catch((error) => {
  console.error(error);
  process.exit(1);
});
