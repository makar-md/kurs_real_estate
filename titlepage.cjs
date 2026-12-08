const fs = require("fs");
const path = require("path");
const os = require("os");
const CFG = process.env.XDG_CONFIG_HOME || path.join(os.homedir(), ".config");
const JSZip = require(path.join(CFG, "gigatool", "skills", "word", "vendor", "jszip.bundle.cjs"));

const FONT = '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>';

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function run(text, bold) {
  return (
    "<w:r><w:rPr>" +
    FONT +
    (bold ? "<w:b/><w:bCs/>" : "") +
    '<w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr>' +
    '<w:t xml:space="preserve">' +
    esc(text) +
    "</w:t></w:r>"
  );
}

function para(lines, opts = {}) {
  const after = opts.after == null ? 120 : opts.after;
  const before = opts.before || 0;
  const jc = opts.jc || "left";
  const rpr =
    "<w:rPr>" + FONT + (opts.bold ? "<w:b/><w:bCs/>" : "") + '<w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr>';
  const arr = Array.isArray(lines) ? lines : [lines];
  const runs = arr.map((l) => run(l, opts.bold)).join("");
  return (
    "<w:p><w:pPr>" +
    '<w:spacing w:before="' + before + '" w:after="' + after + '"/>' +
    '<w:jc w:val="' + jc + '"/>' +
    rpr +
    "</w:pPr>" +
    runs +
    "</w:p>"
  );
}

function cell(parasXml, width) {
  return (
    "<w:tc><w:tcPr>" +
    '<w:tcW w:w="' + width + '" w:type="dxa"/>' +
    '<w:tcMar><w:top w:w="80" w:type="dxa"/><w:left w:w="120" w:type="dxa"/><w:bottom w:w="80" w:type="dxa"/><w:right w:w="120" w:type="dxa"/></w:tcMar>' +
    "</w:tcPr>" +
    parasXml +
    "</w:tc>"
  );
}

function table(leftLines, rightLines) {
  const W = 5100;
  const border = (side) => '<w:' + side + ' w:val="single" w:sz="4" w:space="0" w:color="000000"/>';
  return (
    "<w:tbl><w:tblPr>" +
    '<w:tblW w:w="10200" w:type="dxa"/>' +
    "<w:tblBorders>" +
    border("top") + border("left") + border("bottom") + border("right") + border("insideH") + border("insideV") +
    "</w:tblBorders>" +
    '<w:tblLayout w:type="fixed"/>' +
    "</w:tblPr>" +
    "<w:tblGrid><w:gridCol w:w=\"" + W + "\"/><w:gridCol w:w=\"" + W + "\"/></w:tblGrid>" +
    "<w:tr>" +
    cell(leftLines.map((t) => para(t, { after: 200 })).join(""), W) +
    cell(rightLines.map((t) => para(t, { after: 200 })).join(""), W) +
    "</w:tr></w:tbl>" +
    para("", { after: 0 })
  );
}

async function addTitlePage(file, cfg) {
  const buf = fs.readFileSync(file);
  const zip = await JSZip.loadAsync(buf);
  let xml = await zip.file("word/document.xml").async("string");

  const header =
    para("МИНИСТЕРСТВО ОБРАЗОВАНИЯ НИЖЕГОРОДСКОЙ ОБЛАСТИ", { bold: true, after: 120 }) +
    para("ГОСУДАРСТВЕННОЕ БЮДЖЕТНОЕ ПРОФЕССИОНАЛЬНОЕ", { bold: true, after: 0 }) +
    para("ОБРАЗОВАТЕЛЬНОЕ УЧРЕЖДЕНИЕ", { bold: true, after: 120 }) +
    para("«НИЖЕГОРОДСКИЙ РАДИОТЕХНИЧЕСКИЙ КОЛЛЕДЖ»", { bold: true, after: 160 }) +
    para(
      "Специальность 09.02.07 Информационные системы и программирование (специалист по тестированию в области информационных технологий)",
      { bold: true, after: 200 }
    ) +
    para(cfg.workTitle, { bold: true, after: 160 }) +
    para("МДК 02.02 Инструментальные средства разработки программного обеспечения", { bold: true, after: 160 }) +
    para("Тема: " + cfg.theme, { bold: true, after: 200 });

  const block =
    header +
    table(
      ["Выполнил обучающийся", "группы 4ИСиП-23-1", "Чумакова Мария Александровна", "ФИО"],
      [
        "Проверил преподаватель",
        "Ковыляева С.Г._________",
        cfg.resultLine,
        "_______________________",
        "Дата защиты____________________",
        "Подпись______________________",
      ]
    ) +
    para("Нижний Новгород", { after: 0 }) +
    para("2026г.", { after: 0 }) +
    para("", { after: 0 }) +
    '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';

  const bodyTag = "<w:body>";
  const idx = xml.indexOf(bodyTag);
  if (idx < 0) throw new Error("body not found");
  xml = xml.slice(0, idx + bodyTag.length) + block + xml.slice(idx + bodyTag.length);

  zip.file("word/document.xml", xml);
  const out = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
  fs.writeFileSync(file, out);
}

module.exports = { addTitlePage };
