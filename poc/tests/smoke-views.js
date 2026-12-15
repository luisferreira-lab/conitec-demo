// Portão de verificação das visões do site local da CONITEC.
// Uso: com a aplicação aberta em http://127.0.0.1:8000/, rodar no console do navegador:
//   const m = await import("/poc/tests/smoke-views.js?" + Date.now()); await m.run();
// Para cada visão confere: título visível, links sem destino, arquivos locais que não abrem (até 15 por visão),
// rolagem horizontal e se a página mostrou algum conteúdo. Retorna a lista de problemas (vazia = passou).

const VIEWS = ["inicio", "andamento", "institucional", "mapa", "fluxo", "catalogo", "vigentes", "noticias", "consultas",
  "tecnologias", "ats", "protocolos", "monitoramento", "recomendacoes", "numeros", "documentos", "reunioes",
  "participacao", "conteudo", "glossario", "acesso", "submissao", "diretrizes", "legislacao"];

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function run({ views = VIEWS, settle = 1200 } = {}) {
  const problems = [];
  const errors = [];
  const onError = (event) => errors.push(String(event.message || event.reason || event));
  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onError);
  const report = [];
  for (const view of views) {
    location.hash = "secao=" + view;
    await wait(settle);
    const visible = [...document.querySelectorAll("main a, main button, main input, main select")].filter((el) => el.offsetParent);
    const noHref = visible.filter((el) => el.tagName === "A" && (!el.getAttribute("href") || el.getAttribute("href") === "#"));
    const unnamed = visible.filter((el) => !(el.labels?.length || el.textContent.trim() || el.getAttribute("aria-label") || el.getAttribute("title")));
    const locals = visible.filter((el) => el.tagName === "A" && el.href.startsWith(location.origin) && !el.getAttribute("href").startsWith("#")).slice(0, 15);
    let broken = 0;
    for (const link of locals) {
      try { if (!(await fetch(link.href, { method: "HEAD" })).ok) broken += 1; } catch { broken += 1; }
    }
    const overflow = document.documentElement.scrollWidth > document.documentElement.clientWidth;
    const row = { view, controls: visible.length, noHref: noHref.length, unnamed: unnamed.length, broken, overflow };
    report.push(row);
    if (noHref.length) problems.push(`${view}: ${noHref.length} link(s) sem destino`);
    if (unnamed.length) problems.push(`${view}: ${unnamed.length} controle(s) sem nome acessível`);
    if (broken) problems.push(`${view}: ${broken} arquivo(s) local(is) não abrem`);
    if (overflow) problems.push(`${view}: rolagem horizontal`);
    if (!visible.length) problems.push(`${view}: nenhum controle visível`);
  }
  window.removeEventListener("error", onError);
  window.removeEventListener("unhandledrejection", onError);
  for (const message of errors) problems.push("erro de JavaScript: " + message);
  console.table(report);
  return { passed: problems.length === 0, problems, report };
}
