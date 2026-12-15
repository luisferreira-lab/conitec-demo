// Auditoria de acessibilidade das visões (WCAG 2.2 AA / eMAG), escrita para este projeto, sem dependências externas.
// Uso: com a aplicação aberta em http://127.0.0.1:8000/, no console do navegador:
//   const a = await import("/poc/tests/a11y-audit.js?" + Date.now()); await a.run();
// Confere, em cada visão: contraste de texto (1.4.3), estrutura de títulos (1.3.1/2.4.6), imagens sem alt (1.1.1),
// campos sem rótulo (1.3.1/4.1.2), ids repetidos (4.1.1), tamanho mínimo de alvo (2.5.8), foco visível (2.4.7),
// idioma da página (3.1.1) e título da página (2.4.2). Para o foco, pressione Tab uma vez na página antes de rodar. Contraste sobre imagem ou gradiente usa a cor mais clara do gradiente.

const VIEWS = ["inicio", "andamento", "institucional", "mapa", "fluxo", "catalogo", "vigentes", "noticias", "consultas",
  "tecnologias", "ats", "protocolos", "monitoramento", "recomendacoes", "numeros", "documentos", "reunioes",
  "participacao", "conteudo", "glossario", "acesso", "submissao", "diretrizes", "legislacao"];
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function parseColor(value) {
  const m = String(value).match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
  return { r, g, b, a };
}
const channel = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const luminance = ({ r, g, b }) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
const ratio = (a, b) => { const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (l1 + 0.05) / (l2 + 0.05); };
const blend = (top, bottom) => ({ r: top.r * top.a + bottom.r * (1 - top.a), g: top.g * top.a + bottom.g * (1 - top.a), b: top.b * top.a + bottom.b * (1 - top.a), a: 1 });

// Fundo efetivo: sobe pelos ancestrais somando cores; num gradiente, usa a cor dele mais próxima do texto (pior caso).
function background(element, fg) {
  let color = { r: 255, g: 255, b: 255, a: 1 };
  const layers = [];
  for (let node = element; node && node.nodeType === 1; node = node.parentElement) {
    const style = getComputedStyle(node);
    const gradient = style.backgroundImage.includes("gradient") ? [...style.backgroundImage.matchAll(/rgba?\([^)]+\)/g)].map((m) => parseColor(m[0])) : [];
    if (gradient.length) {
      const worst = gradient.sort((a, b) => ratio(fg, a) - ratio(fg, b))[0];
      layers.push({ ...worst, a: 1 }); break;
    }
    const bg = parseColor(style.backgroundColor);
    if (bg && bg.a > 0) { layers.push(bg); if (bg.a >= 1) break; }
  }
  for (const layer of layers.reverse()) color = blend(layer, color);
  return color;
}

// Conteúdo de <details> fechado não aparece na tela, embora o navegador ainda lhe dê offsetParent.
const closedDetails = (el) => { const d = el.closest("details"); return Boolean(d && !d.open && !el.closest("summary")); };

function visibleText(root) {
  const out = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.textContent.trim()) continue;
    const el = node.parentElement;
    if (!el || !el.offsetParent || el.closest(".visually-hidden,[aria-hidden=true],svg") || closedDetails(el)) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) continue;
    out.push(el);
  }
  return [...new Set(out)];
}

function checkView(view) {
  const found = [];
  const add = (rule, detail) => found.push({ view, rule, detail });
  const scope = document.body;
  // Contraste.
  for (const el of visibleText(scope)) {
    const style = getComputedStyle(el);
    const fg = parseColor(style.color); if (!fg) continue;
    const bg = background(el, fg);
    const size = parseFloat(style.fontSize); const bold = Number(style.fontWeight) >= 700;
    const large = size >= 24 || (bold && size >= 18.66);
    const value = ratio(blend(fg, bg), bg);
    if (value < (large ? 3 : 4.5)) add("1.4.3 contraste", `${value.toFixed(2)}:1 "${el.textContent.trim().slice(0, 40)}" (${el.tagName.toLowerCase()}.${String(el.className).split(" ")[0]})`);
  }
  // Títulos.
  const headings = [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")].filter((h) => h.offsetParent || getComputedStyle(h).display !== "none" && h.closest("[hidden]") === null);
  // Conta títulos lidos pelo leitor de tela: visíveis ou só visualmente ocultos (.visually-hidden).
  const shown = headings.filter((h) => (h.offsetParent || h.closest(".visually-hidden")) && !closedDetails(h));
  const h1 = shown.filter((h) => h.tagName === "H1");
  if (h1.length !== 1) add("1.3.1 títulos", `${h1.length} h1 visíveis`);
  let last = 0;
  for (const h of shown) {
    const level = Number(h.tagName[1]);
    if (last && level > last + 1) add("1.3.1 títulos", `salto h${last} → h${level}: "${h.textContent.trim().slice(0, 40)}"`);
    last = level;
    if (!h.textContent.trim()) add("2.4.6 títulos", "título vazio");
  }
  // Imagens.
  for (const img of document.querySelectorAll("img")) if (img.offsetParent && !img.hasAttribute("alt")) add("1.1.1 imagem", img.src.split("/").pop());
  // Campos.
  for (const field of document.querySelectorAll("input:not([type=hidden]),select,textarea")) {
    if (!field.offsetParent || closedDetails(field)) continue;
    if (!(field.labels?.length || field.getAttribute("aria-label") || field.getAttribute("aria-labelledby") || field.title)) add("4.1.2 rótulo", field.id || field.name || field.type);
  }
  // Ids repetidos.
  const ids = new Map();
  for (const el of document.querySelectorAll("[id]")) ids.set(el.id, (ids.get(el.id) || 0) + 1);
  for (const [id, count] of ids) if (count > 1) add("4.1.1 id repetido", `${id} ×${count}`);
  // Alvo mínimo 24×24 (exceto links dentro de texto corrido).
  for (const el of document.querySelectorAll("button, a, input[type=checkbox], input[type=radio], select, summary")) {
    if (!el.offsetParent || closedDetails(el) || el.closest(".visually-hidden")) continue;
    const rect = el.getBoundingClientRect();
    const inline = el.tagName === "A" && getComputedStyle(el).display === "inline" && el.parentElement && /^(P|LI|DD|SPAN|TD|SMALL|FIGCAPTION)$/.test(el.parentElement.tagName);
    if (!inline && (rect.width < 24 || rect.height < 24)) add("2.5.8 alvo pequeno", `${Math.round(rect.width)}×${Math.round(rect.height)} "${(el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 30)}"`);
  }
  return found;
}

// Foco visível: foca cada controle e compara contorno e sombra com o estado sem foco.
function checkFocus(view, limit = 60) {
  const found = [];
  const controls = [...document.querySelectorAll("a[href], button, input, select, textarea, summary, [tabindex='0']")].filter((el) => el.offsetParent && !closedDetails(el)).slice(0, limit);
  for (const el of controls) {
    el.blur();
    const before = getComputedStyle(el); const b = [before.outlineStyle, before.outlineWidth, before.boxShadow, before.borderColor, before.backgroundColor].join("|");
    el.focus({ preventScroll: true });
    // Só avalia quando o navegador está no modo teclado (:focus-visible); pressione Tab uma vez antes de rodar.
    if (document.activeElement !== el || !el.matches(":focus-visible")) { el.blur(); continue; }
    const after = getComputedStyle(el); const a = [after.outlineStyle, after.outlineWidth, after.boxShadow, after.borderColor, after.backgroundColor].join("|");
    const visibleOutline = after.outlineStyle !== "none" && parseFloat(after.outlineWidth) >= 2;
    if (a === b && !visibleOutline) found.push({ view, rule: "2.4.7 foco visível", detail: `"${(el.textContent || el.getAttribute("aria-label") || el.id).trim().slice(0, 30)}" (${el.tagName.toLowerCase()})` });
    el.blur();
  }
  return found;
}

export async function run({ views = VIEWS, settle = 1300 } = {}) {
  const problems = [];
  if (!document.documentElement.lang) problems.push({ view: "*", rule: "3.1.1 idioma", detail: "html sem lang" });
  for (const view of views) {
    location.hash = "secao=" + view;
    await wait(settle);
    if (!document.title.trim()) problems.push({ view, rule: "2.4.2 título", detail: "página sem título" });
    problems.push(...checkView(view), ...checkFocus(view));
  }
  const summary = {};
  for (const p of problems) summary[p.rule] = (summary[p.rule] || 0) + 1;
  return { passed: problems.length === 0, summary, problems };
}
