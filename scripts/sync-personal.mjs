import fs from "node:fs";

const officialPath = "index.html";
const personalPath = "pessoal/index.html";
const official = fs.readFileSync(officialPath, "utf8");
const personal = fs.readFileSync(personalPath, "utf8");

function findAccountsBlock(source, label) {
  const start = source.indexOf("const accounts = [");
  if (start < 0) throw new Error(`Não encontrei 'const accounts' em ${label}`);
  const marker = "\n    ];";
  const endMarker = source.indexOf(marker, start);
  if (endMarker < 0) throw new Error(`Não encontrei o fim da lista de contas em ${label}`);
  return { start, end: endMarker + marker.length, value: source.slice(start, endMarker + marker.length) };
}

const sourceBlock = findAccountsBlock(official, officialPath).value;
const destinationBlock = findAccountsBlock(personal, personalPath);

// No catálogo pessoal, imagens locais ficam um nível acima (../).
const personalBlock = sourceBlock.replace(
  /(imgUrl:\s*")([^"]+)(")/g,
  (_match, before, path, after) => before + (path.startsWith("../") || /^https?:\/\//.test(path) ? path : "../" + path) + after
);

if (!/ref:\s*"REF MIA 1218"[\s\S]{0,900}?vendida:\s*true/.test(personalBlock)) {
  throw new Error("Validação falhou: não encontrei o registro vendido de referência.");
}
if (!personalBlock.includes('ref: "REF FE IV 041"') || !personalBlock.includes('ref: "REF S 1077"')) {
  throw new Error("Validação falhou: anúncios recentes ausentes da origem.");
}
if ((personalBlock.match(/ref:\s*"/g) || []).length < 1) throw new Error("Lista de contas vazia.");

const updated = personal.slice(0, destinationBlock.start) + personalBlock + personal.slice(destinationBlock.end);
if (!updated.includes('nome: "Ribas"') || !updated.includes('nome: "Missinha"')) {
  throw new Error("Os contatos exclusivos do catálogo pessoal não foram preservados.");
}
if (!updated.includes("G-3MDCXHENS8")) throw new Error("O Analytics próprio do catálogo pessoal não foi preservado.");

fs.writeFileSync(personalPath, updated);
console.log("Catálogo pessoal sincronizado com os dados oficiais.");
