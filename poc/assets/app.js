const DATA_REVISION = new URL(import.meta.url).searchParams.get("v") || "current";
const DATA_URL = new URL("../data/search-index.json", import.meta.url);
DATA_URL.searchParams.set("v", DATA_REVISION);
const DATA_GZIP_URL = new URL("../data/search-index.json.gz", import.meta.url);
DATA_GZIP_URL.searchParams.set("v", DATA_REVISION);
const FULLTEXT_URL = new URL("../data/text-fulltext/", import.meta.url).href;
const PROJECT_ROOT_URL = new URL("../../", import.meta.url);
const $ = (selector) => document.querySelector(selector);
const state = { data: null, view: "inicio", query: "", type: "", year: "", technologyStatus: "", technologyKind: "", technologyTopic: "", pcdtStatus: "", documentFormat: "", documentAvailability: "", recommendationDecision: "", recommendationMS: "", recommendationType: "", meetingMaterial: "", shown: 20, hits: [], searchCorrections: [], detailId: null, pageId: null, pageShown: 20, pageQuery: "", recordById: new Map(), searchRun: 0, fullTextCache: new Map(), sectionTitle: ["Busca integrada", "Explore os dados"] };
const baseDocumentTitle = document.title;
const normalize = (value) => String(value ?? "").toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\b(?:n(?:[º°]|umero)?|num(?:ero)?)\s*(?=\d)/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
const formatPtDate = (value) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value ?? ""));
  return match ? `${match[3]}/${match[2]}/${match[1]}` : String(value ?? "");
};
const viewTypes = {
  inicio: null,
  andamento: null,
  institucional: ["Página institucional", "Página do portal", "Área temática", "Legislação", "Fluxo institucional", "Etapa do fluxo de incorporação"],
  mapa: null,
  fluxo: ["Etapa do fluxo de incorporação"],
  catalogo: null,
  vigentes: ["Consulta vigente"],
  noticias: ["Notícia"],
  consultas: ["Consulta encerrada"],
  tecnologias: ["Tecnologia demandada"],
  ats: ["Área temática", "Página ATS", "Pergunta e resposta ATS", "Documento ATS", "Link relacionado à ATS"],
  protocolos: ["PCDT", "Documento PCDT", "Diretriz brasileira", "DDT", "Protocolo de uso", "Medicamento/CID", "PCDT em elaboração"],
  monitoramento: ["Monitoramento"],
  diretrizes: ["PCDT", "DDT", "Diretriz brasileira", "Protocolo de uso"],
  legislacao: ["Legislação"],
  recomendacoes: ["Recomendação"],
  numeros: ["Painel público", "Indicador do painel", "Consulta listada no painel"],
  documentos: ["Documento", "Documento PCDT", "Documento ATS", "Vídeo", "Imagem"],
  reunioes: ["Reunião"],
  participacao: ["Participação social"],
  conteudo: ["Central de conteúdo"],
  glossario: ["Imagem"],
  acesso: ["Acesso à informação"],
  submissao: ["Submissão"]
};
const yearFacetViews = new Set(["vigentes", "noticias", "consultas", "tecnologias", "recomendacoes", "reunioes"]);
const typeFacetViews = new Set(["institucional", "protocolos", "documentos", "diretrizes"]);
// Ordenação escolhida pela pessoa (sugestão: buscar relatórios por ano ou em ordem alfabética, como no site antigo).
const sortableViews = new Set(["recomendacoes", "documentos", "diretrizes", "legislacao", "tecnologias", "noticias", "reunioes", "protocolos", "ats", "monitoramento"]);
const defaultSort = { diretrizes: "az", legislacao: "recentes" };
const viewContent = {
  institucional: { eyebrow: "Guia institucional", title: "Entenda a atuação da Comissão", copy: "Encontre páginas institucionais, legislação, marcos do processo e links de áreas temáticas. Rotas restritas e capturas parciais aparecem identificadas na ficha.", searches: ["legislação", "Reuniões da Conitec", "Perguntas Frequentes"] },
  fluxo: { eyebrow: "Etapas de incorporação", title: "Como uma tecnologia é avaliada para o SUS", copy: "Acompanhe as dez etapas descritas no infográfico público da CONITEC, com os responsáveis e as ações indicadas em cada fase.", searches: ["consulta pública", "recomendação final", "decisão de incorporação"] },
  catalogo: { eyebrow: "Acervo integrado", title: "Um catálogo para explorar por tema", copy: "Os resultados combinam páginas, decisões e documentos coletados. Refine por ano ou tipo e abra a ficha para ver relações e fontes.", searches: ["Consulta Pública", "PCDT", "Recomendação"] },
  vigentes: { eyebrow: "Participação aberta", title: "Prazos, relatórios e canais de contribuição", copy: "Confira os registros de consultas vigentes nesta captura, seus prazos e documentos. Confirme sempre o prazo atual na fonte oficial.", searches: ["consulta pública", "relatório técnico", "contribuições"] },
  noticias: { eyebrow: "Atualizações", title: "Notícias da CONITEC e do SUS", copy: "Pesquise matérias completas por assunto, período ou expressão. As fichas incluem data, resumo, texto disponível e documentos associados.", searches: ["protocolos", "incorporação", "consulta pública"] },
  consultas: { eyebrow: "Arquivo público", title: "Histórico de consultas públicas", copy: "Consulte as fichas por número, ano ou tecnologia. As contribuições e documentos associados aparecem quando a fonte disponível permite relacioná-los.", searches: ["Consulta Pública nº 69", "Consulta Pública nº 93", "diabetes"] },
  tecnologias: { eyebrow: "Acompanhamento", title: "Tecnologias avaliadas e demandadas", copy: "Explore tecnologias, indicações e registros dos painéis. Métricas dinâmicas são identificadas como observações datadas.", searches: ["medicamento", "tecnologia demandada", "oncologia"] },
  ats: { eyebrow: "Avaliação de tecnologias", title: "Áreas, documentos e referências de ATS", copy: "Acesse os 15 destinos oficiais e pesquise relatórios, recomendações e documentos. Perguntas e respostas sobre tecnologias também podem ser pesquisadas por condição, medicamento ou tema; a ficha mantém o texto da captura e o link para conferência na fonte oficial.", searches: ["Perguntas e Respostas sobre Tecnologias em Saúde", "abemaciclibe câncer de mama", "avaliação de tecnologias", "recomendações", "diretrizes metodológicas"] },
  protocolos: { eyebrow: "Cuidado e diretrizes", title: "Protocolos, condições e medicamentos", copy: "Cruze PCDT, diretrizes, CID e medicamentos. As fichas relacionadas ajudam a navegar entre a condição clínica e os documentos oficiais.", searches: ["CID E10", "PCDT", "medicamento"] },
  diretrizes: { eyebrow: "Biblioteca", title: "Biblioteca de diretrizes", copy: "Todos os PCDT, Diretrizes Diagnósticas e Terapêuticas (DDT), Diretrizes Brasileiras e Protocolos de Uso em ordem alfabética, com índice por letra e filtro por tipo. Cada ficha leva ao documento.", searches: ["diabetes", "câncer", "hepatite"] },
  legislacao: { eyebrow: "Base legal", title: "Legislação da CONITEC", copy: "Leis, decretos e portarias que criam e regulam a CONITEC e a incorporação de tecnologias no SUS, do mais recente para o mais antigo. Cada item leva ao texto oficial.", searches: ["Lei 12.401", "decreto", "portaria"] },
  monitoramento: { eyebrow: "Evidências e segurança", title: "Alertas e monitoramento de tecnologias", copy: "Localize alertas, informes, materiais metodológicos e observações do monitoramento. Dados de painéis são fotografias datadas, não atualização em tempo real.", searches: ["alerta", "CEAF", "monitoramento"] },
  recomendacoes: { eyebrow: "Decisões públicas", title: "Recomendações, decisões e relatórios", copy: "Pesquise recomendações por tecnologia e navegue entre relatórios e decisões relacionadas. As planilhas e observações ao vivo permanecem identificadas por versão.", searches: ["recomendação", "incorporação", "relatório para a sociedade"] },
  numeros: { eyebrow: "Indicadores agregados", title: "Números e participação nas avaliações", copy: "Veja indicadores agregados e registros exportados dos painéis, com a data e os limites de cada observação explícitos.", searches: ["contribuições", "demandas", "participação"] },
  documentos: { eyebrow: "Biblioteca", title: "Documentos públicos em contexto", copy: "Explore arquivos e materiais por formato e disponibilidade de cópia local. PDFs e outros documentos locais compatíveis entram na busca por conteúdo e oferecem texto extraído na ficha.", searches: ["relatório técnico", "portaria", "PCDT"] },
  reunioes: { eyebrow: "Agenda e memória", title: "Reuniões, pautas, atas e gravações", copy: "Navegue por reuniões e materiais associados. Arquivos preservam o vínculo e a data observada; vídeos continuam na plataforma de origem.", searches: ["reunião", "ata", "pauta"] },
  participacao: { eyebrow: "Participação social", title: "Consultas, audiências e perspectiva do paciente", copy: "Acesse os espaços de contribuição social e os materiais públicos que explicam cada etapa de participação.", searches: ["audiência", "perspectiva do paciente", "consulta pública"] },
  conteudo: { eyebrow: "Materiais de referência", title: "Biblioteca virtual, vídeos e glossário", copy: "Explore materiais editoriais e institucionais por formato, assunto ou palavra-chave, com acesso à cópia local quando disponível.", searches: ["biblioteca", "vídeo", "glossário"] },
  glossario: { eyebrow: "Glossário visual", title: "Termos usados pela CONITEC", copy: "Os oito cartões originais do glossário, sem alteração, cada um com a transcrição literal do seu texto. A busca do site encontra os termos; para achar uma palavra da definição, use a busca do navegador (Ctrl + F) nesta página.", searches: ["tecnologias em saúde", "medicamento", "PCDT", "DDT"] },
  acesso: { eyebrow: "Transparência", title: "Acesso à informação e dados públicos", copy: "Localize dados abertos, canais de atendimento e informações institucionais. Páginas com acesso restrito aparecem claramente identificadas.", searches: ["dados abertos", "SIC", "transparência"] },
  submissao: { eyebrow: "Para proponentes", title: "Orientações para submissão de propostas", copy: "Consulte as etapas e os documentos descritos nas fontes públicas. Esta página não recebe nem envia propostas.", searches: ["e-GITS", "proposta", "documentação"] }
};

function setView(view, options = {}) {
  if (!Object.hasOwn(viewTypes, view)) view = "inicio";
  if (state.detailId) clearDetailRoute();
  if (state.pageId) clearPageRoute();
  if (view !== state.view) { state.recommendationDecision = ""; state.recommendationMS = ""; state.recommendationType = ""; state.meetingMaterial = ""; state.technologyStatus = ""; state.technologyKind = ""; state.technologyTopic = ""; state.pcdtStatus = ""; $("#technology-status-filter").value = ""; $("#technology-kind-filter").value = ""; $("#technology-topic-filter").value = ""; $("#ceaf-scenario").value = "padrao"; state.documentFormat = ""; state.documentAvailability = ""; $("#document-format-filter").value = ""; $("#document-availability-filter").value = ""; }
  // Filtros de tipo e ano pertencem à seção: ao trocar de seção, voltam a "Todos" (senão a nova seção abre vazia).
  if (view !== state.view) { state.sort = ""; $("#type-filter").value = ""; $("#year-filter").value = ""; }
  state.view = view;
  state.shown = 20;
  document.querySelectorAll("[data-view]:not(body)").forEach((button) => {
    if (button.matches(".primary-nav button")) {
      if (button.dataset.view === view) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    }
  });
  const titles = {
    inicio: ["Busca integrada", "Explore os dados"],
    andamento: ["Relatório de andamento", "Onde estamos e para onde vamos"],
    institucional: ["Visão institucional", "Áreas e informações da CONITEC"],
    mapa: ["Navegação completa", "Mapa do site"],
    fluxo: ["Processo de incorporação", "Etapas de incorporação de tecnologias"],
    catalogo: ["Busca integrada", "Catálogo completo"],
    vigentes: ["Prazos e participação", "Consultas públicas vigentes"],
    noticias: ["Atualizações da CONITEC", "Notícias"],
    consultas: ["Participação social", "Consultas públicas"],
    tecnologias: ["Acompanhamento de tecnologias", "Tecnologias demandadas"],
    ats: ["Avaliação de tecnologias", "Avaliação de Tecnologias em Saúde"],
    protocolos: ["Protocolos e CID", "Protocolos, diretrizes e medicamentos"],
    monitoramento: ["Horizonte tecnológico", "Monitoramento de tecnologias"],
    diretrizes: ["Biblioteca", "Biblioteca de diretrizes"],
    legislacao: ["Base legal", "Legislação da CONITEC"],
    recomendacoes: ["Decisões e recomendações", "Recomendações da CONITEC"],
    numeros: ["Indicadores agregados", "Conitec em Números"],
    documentos: ["Biblioteca documental", "Documentos e arquivos"],
    reunioes: ["Agenda e documentos", "Reuniões da CONITEC"],
    participacao: ["Espaços de participação", "Participação social"],
    conteudo: ["Biblioteca e materiais", "Centrais de conteúdo"],
    glossario: ["Glossário visual", "Glossário da CONITEC"],
    acesso: ["Transparência e dados públicos", "Acesso à informação"],
    submissao: ["Orientações para proponentes", "Submissão de propostas"]
  };
  state.sectionTitle = titles[view];
  document.title = `${titles[view][1]} — CONITEC`;
  if (options.recordHistory !== false && location.hash !== `#secao=${encodeURIComponent(view)}`) {
    history.pushState({ view }, "", `${location.pathname}${location.search}#secao=${encodeURIComponent(view)}`);
  }
  $("#view-label").textContent = titles[view][0];
  $("#results-title").textContent = titles[view][1];
  document.body.dataset.view = view;
  syncPageHero(view, titles[view]);
  syncHomeVisibility();
  runSearch(false);
  renderDashboard(state.data?.dashboard);
  if (options.focus !== false) $((view === "inicio" && !$("#home-content").hidden) || (view !== "inicio" && !state.query) ? "#page-title" : "#results-title").focus();
}

// O título da lista repete o do banner quando a página está sem busca e sem ficha aberta: some, mas a contagem fica.
function syncDuplicateHeading() {
  const heading = $(".results-section > .section-heading");
  if (!heading) return;
  const duplicate = state.view !== "inicio" && !state.query && !state.detailId && !state.pageId && $("#results-title").textContent.trim() === $("#page-title").textContent.trim();
  heading.classList.toggle("is-duplicate", duplicate);
}
new MutationObserver(syncDuplicateHeading).observe($("#results-title"), { childList: true, characterData: true, subtree: true });

// Nas páginas internas, o banner azul da inicial vira o cabeçalho da página: título, assunto e busca.
const homeHero = { eyebrow: null, title: null, copy: null };
function syncPageHero(view, title) {
  const eyebrow = $(".hero .hero-copy .eyebrow"), heading = $("#page-title"), copy = $(".hero .hero-copy > p:last-child");
  if (!eyebrow || !heading || !copy) return;
  if (homeHero.title === null) Object.assign(homeHero, { eyebrow: eyebrow.textContent, title: heading.textContent, copy: copy.textContent });
  if (view === "inicio") { eyebrow.textContent = homeHero.eyebrow; heading.textContent = homeHero.title; copy.textContent = homeHero.copy; return; }
  eyebrow.textContent = title[0]; heading.textContent = title[1];
  const extraCopy = {
    andamento: "O que já foi feito nesta versão, os números do acervo local e o que ainda falta conferir.",
    mapa: "Todas as páginas desta versão, os recursos de acessibilidade e o inventário das páginas oficiais capturadas."
  };
  copy.textContent = viewContent[view]?.copy || extraCopy[view] || homeHero.copy;
}

function syncHomeVisibility() {
  const visible = state.view === "inicio" && !$("#search-input").value.trim() && !state.detailId && !state.pageId;
  $("#home-content").hidden = !visible;
  $(".results-section").hidden = visible && Boolean(state.data) && $("#loading-state").hidden;
}

function renderHomeObservation(observation) {
  const root = $("#home-observation");
  if (!root || !observation) return;
  root.replaceChildren();
  const heading = document.createElement("div");
  heading.className = "home-observation-heading";
  const eyebrow = document.createElement("p");
  eyebrow.className = "eyebrow";
  eyebrow.textContent = "Destaques do portal";
  const title = document.createElement("h3");
  title.textContent = "Acompanhe e participe";
  const note = document.createElement("p");
  note.textContent = `Conteúdo observado em ${formatPtDate(observation.observed_on) || "data não informada"}. Indicadores, agenda e destaques são uma captura datada, não dados em tempo real.`;
  heading.append(eyebrow, title, note);
  root.append(heading);

  const makeLink = (item, className = "home-observation-link") => {
    const link = document.createElement("a");
    link.className = className;
    link.textContent = item.label || item.title || "Abrir conteúdo oficial";
    const url = safeLink(item.url);
    if (url) { link.href = url; link.target = "_blank"; link.rel = "noopener noreferrer"; }
    return link;
  };
  const addLinks = (label, items) => {
    if (!Array.isArray(items) || !items.length) return;
    const section = document.createElement("section");
    section.className = "home-observation-card";
    const h = document.createElement("h4"); h.textContent = label; section.append(h);
    const list = document.createElement("ul");
    for (const item of items) { const li = document.createElement("li"); li.append(makeLink(item)); list.append(li); }
    section.append(list); root.append(section);
  };

  const stories = observation.carousel?.stories || [];
  if (stories.length) {
    const section = document.createElement("section");
    section.className = "home-observation-card home-stories";
    const h = document.createElement("h4"); h.textContent = "Notícias em destaque"; section.append(h);
    const list = document.createElement("ul");
    for (const story of stories) { const li = document.createElement("li"); li.append(makeLink(story)); list.append(li); }
    section.append(list); root.append(section);
  }
  addLinks("Acesso rápido", observation.quick_access);
  addLinks("Reuniões da Comissão", observation.meeting_links);
  addLinks("Tecnologias e recomendações", observation.technology_links);
  addLinks("Participação social", observation.participation_links);
  addLinks("Centrais de conteúdo", observation.content_center_links);

  if (observation.metrics?.length) {
    const grid = $("#home-numbers");
    grid.replaceChildren();
    for (const metric of observation.metrics) {
      const card = document.createElement("div");
      const value = document.createElement("strong");
      const label = document.createElement("span");
      value.textContent = metric.value;
      label.textContent = metric.label;
      card.append(value, label);
      grid.append(card);
    }
    const note = $("#home-numbers-note");
    note.textContent = `Indicadores observados em ${formatPtDate(observation.observed_on)}. `;
    if (observation.metrics_source) note.append(makeLink({label: "Fonte dos indicadores", url: observation.metrics_source}));
  }
  if (observation.agenda) {
    const agenda = document.createElement("section"); agenda.className = "home-observation-card home-agenda";
    const h = document.createElement("h4"); h.textContent = "Agenda da CONITEC";
    const p = document.createElement("p"); p.textContent = `${formatPtDate(observation.agenda.date) || "Data não informada"}: ${observation.agenda.status || "Sem informação de agenda."}`;
    agenda.append(h, p, makeLink({label:"Informações institucionais", url:observation.agenda.url})); root.append(agenda);
  }
}

function consultationTopic(record) {
  return record.title.replace(/^Consulta Pública n[º°]?\s*[\d/]+\s*[-–—]\s*/i, "");
}

function renderHomeConsultations(records) {
  const list = $("#home-consult-cards");
  const words = normalize($("#home-consult-query").value).split(/\s+/).filter(Boolean);
  const filtered = records.filter((record) => {
    const title = normalize(record.title);
    return words.every((word) => title.includes(word));
  });
  list.replaceChildren();
  for (const record of filtered) {
    const card = document.createElement("article");
    card.className = "home-panel consult-preview";
    const badge = document.createElement("span");
    badge.className = "badge info";
    badge.textContent = record.consultationNumber ? "CP " + record.consultationNumber + "/" + record.year : "Consulta pública";
    const title = document.createElement("h3");
    title.textContent = consultationTopic(record);
    const due = document.createElement("p");
    due.className = "consult-due";
    due.textContent = record.date ? "Prazo informado até " + formatPtDate(record.date) : "Prazo a confirmar na fonte oficial";
    const link = document.createElement("a");
    link.href = "#registro=" + encodeURIComponent(record.id);
    link.className = "btn";
    link.textContent = "Ver proposta e documentos";
    const progress = document.createElement("button");
    progress.type = "button";
    progress.className = "btn primary";
    progress.textContent = "Ver andamento";
    progress.setAttribute("aria-label", "Ver andamento da " + badge.textContent);
    progress.onclick = () => trackConsultation(record, { scroll: true });
    const actions = document.createElement("div");
    actions.className = "actions";
    actions.append(progress, link);
    card.append(badge, title, due, actions);
    list.append(card);
  }
  const status = $("#home-consult-count");
  status.className = filtered.length ? "visually-hidden" : "home-empty";
  status.textContent = filtered.length ? filtered.length + (filtered.length === 1 ? " consulta encontrada." : " consultas encontradas.") : "Nenhuma consulta encontrada.";
}

function consultationLabel(record) {
  const number = record.consultationNumber || record.title.match(/n[º°]?\s*(\d+)/i)?.[1];
  return number ? "CP " + [number, record.year].filter(Boolean).join("/") : "Consulta pública";
}

function consultationMaterials(record) {
  return (record.documents || []).filter((doc) =>
    !doc.openInline && !/Brasil Participativo/i.test(doc.label) && safeLink(doc.localPath || doc.url));
}

function consultationStatus(record) {
  if (record.type === "Consulta vigente") {
    return "Consulta aberta na captura de " + formatPtDate(record.dataVintage || state.data.generatedAt) + ".";
  }
  const ended = "Consulta encerrada" + (record.date ? " em " + formatDateLabel(record.date) : "") + ". ";
  const demand = relatedDemand(record);
  if (demand && demandProgress(demand)) {
    return ended + "No painel de tecnologias demandadas, a demanda relacionada aparece como: " + demand.status + ".";
  }
  return ended + "A ficha registra o encerramento da participação. As etapas seguintes dependem de confirmação em outra fonte.";
}

function showConsultationDialog(record, mode) {
  const documents = consultationMaterials(record);
  const summary = mode === "summary";
  $("#consultation-dialog-title").textContent = summary ? "Entenda em 1 minuto" : "Documentos da consulta";
  $("#consultation-dialog-topic").textContent = consultationLabel(record) + " · " + consultationTopic(record);
  const body = $("#consultation-dialog-body");
  body.replaceChildren();
  if (summary) {
    const status = document.createElement("p");
    status.textContent = consultationStatus(record);
    const guidance = document.createElement("p");
    guidance.textContent = record.type === "Consulta vigente"
      ? "É a etapa em que pacientes, profissionais e outras pessoas podem comentar a proposta antes da recomendação final. Consulte o prazo e participe pelo canal oficial."
      : "Os materiais da consulta permitem conhecer a proposta apresentada à sociedade e, quando disponíveis, as contribuições recebidas.";
    body.append(status, guidance);
    const participation = (record.detail || "").match(/Participações[^:]*\(([^)]+)\):\s*([^·]+)/i);
    if (participation) {
      const metrics = document.createElement("p");
      metrics.textContent = "Contribuições registradas no painel Conitec em Números (" + participation[1] + "): " + participation[2].trim().replace(/\.$/, "") + ".";
      body.append(metrics);
    }
    const demand = relatedDemand(record);
    if (demand && !demandProgress(demand)) {
      const next = document.createElement("p");
      next.textContent = "Situação da demanda no painel de tecnologias demandadas: " + demand.status + ". O vínculo foi feito pelo nome da tecnologia; confira na ficha da demanda.";
      body.append(next);
    }
  }
  const list = document.createElement("ul");
  list.className = "detail-documents";
  for (const doc of documents.filter((item) => !summary || /sociedade/i.test(item.label))) {
    const li = document.createElement("li");
    const link = document.createElement("a");
    link.href = safeLink(doc.localPath || doc.url);
    link.textContent = documentLabel(doc);
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    li.append(link);
    list.append(li);
  }
  if (list.childElementCount) body.append(list);
  else if (!summary) {
    const empty = document.createElement("p");
    empty.textContent = "Não há cópia local de documentos desta consulta na captura. Os materiais podem ser consultados na fonte oficial.";
    body.append(empty);
  }
  const source = safeLink(record.sourceUrl);
  if (source) {
    const official = document.createElement("p");
    const link = document.createElement("a");
    link.href = source;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Abrir a página oficial da consulta (nova aba)";
    official.append(link);
    body.append(official);
  }
  $("#consultation-dialog").showModal();
}

const consultationStages = [
  ["Demanda", "recebida"], ["Análise", "técnica"], ["Reunião", "plenário"],
  ["Consulta", "pública"], ["Recomendação", "final"], ["Decisão", "MS"]
];

function consultationCard(record, headingText = consultationTopic(record)) {
  const card = $("#consultation-card-template").content.firstElementChild.cloneNode(true);
  const open = record.type === "Consulta vigente";
  const topic = consultationTopic(record);
  const demand = relatedDemand(record);
  const badges = [[open ? "Consulta pública aberta" : "Consulta pública encerrada", open ? "open" : "closed"]];
  if (/protocolo clínico/i.test(topic)) badges.push(["PCDT", "info"]);
  else if (/protocolo de uso/i.test(topic)) badges.push(["Protocolo de uso", "info"]);
  else if (demand?.technologyType) badges.push([demand.technologyType, "info"]);
  else if (/medicamento|trastuzumabe|cabotegravir/i.test(topic)) badges.push(["Medicamento", "info"]);
  if (/profilaxia.*HIV/i.test(topic)) badges.push(["HIV / Prevenção", "theme"]);
  else if (/câncer|leucemia|oncolog/i.test(topic)) badges.push(["Oncologia", "theme"]);
  else if (demand?.healthTopic) badges.push([demand.healthTopic, "theme"]);
  for (const [label, style] of badges) {
    const badge = document.createElement("span");
    badge.className = "badge " + style;
    badge.textContent = label;
    card.querySelector(".badges").append(badge);
  }
  card.querySelector(".consultation-topic").textContent = headingText;
  const dates = Array.from((record.detail || "").matchAll(/(Início|Término):\s*(\d{2}\/\d{2}\/\d{4})/gi),
    (match) => match[1].toLocaleLowerCase("pt-BR") + " " + match[2]);
  card.querySelector(".meta").textContent = [consultationLabel(record).replace(/^CP /, "Consulta Pública nº "), ...dates].join(" · ");
  const journey = card.querySelector(".journey");
  // Etapas: até a consulta, pela própria ficha; depois dela, só com a situação da demanda relacionada.
  const progress = demandProgress(demand);
  let doneUntil = open ? 2 : 3;
  let currentIndex = open ? 3 : -1;
  if (!open && progress) {
    doneUntil = Math.max(doneUntil, progress.doneUntil);
    currentIndex = progress.current;
  }
  consultationStages.forEach(([name, qualifier], index) => {
    const item = document.createElement("li");
    item.className = "step";
    const label = document.createElement("b");
    label.textContent = name;
    const stateLabel = document.createElement("span");
    stateLabel.className = "visually-hidden";
    stateLabel.textContent = " — sem confirmação nesta ficha";
    if (index <= doneUntil) {
      item.classList.add("done");
      stateLabel.textContent = index > 3 ? " — concluída segundo o painel de demandas" : " — concluída";
    } else if (index === currentIndex) {
      item.classList.add("current");
      item.setAttribute("aria-current", "step");
      stateLabel.textContent = index > 3 ? " — em andamento segundo o painel de demandas" : " — etapa atual na captura";
    }
    if (index > 3 && (index <= doneUntil || index === currentIndex)) item.classList.add("inferred");
    item.append(label, " " + qualifier, stateLabel);
    journey.append(item);
  });
  if (!open && progress) {
    const caption = document.createElement("p");
    caption.className = "journey-source";
    caption.textContent = "Recomendação e decisão (contorno tracejado): situação no painel de tecnologias demandadas, ligada pelo nome da tecnologia. Confira na ficha da demanda.";
    journey.after(caption);
  }
  const official = card.querySelector(".consultation-official");
  const form = open && (record.documents || []).find((doc) => /Brasil Participativo/i.test(doc.label) && safeLink(doc.url));
  const url = safeLink(form?.url || record.sourceUrl);
  if (url) {
    official.href = url;
    official.textContent = form ? "Participar da consulta" : "Consultar fonte oficial";
    official.setAttribute("aria-label", official.textContent + " (abre em nova aba)");
  } else official.hidden = true;
  card.querySelector(".consultation-summary").onclick = () => showConsultationDialog(record, "summary");
  const docs = card.querySelector(".consultation-documents");
  const docCount = consultationMaterials(record).length;
  docs.textContent = docCount ? "Documentos (" + docCount + ")" : "Documentos";
  docs.onclick = () => showConsultationDialog(record, "documents");
  const facts = [];
  const participation = (record.detail || "").match(/total\s+(\d[\d.]*\d|\d)/i);
  if (participation) facts.push(["Contribuições (painel Conitec em Números)", participation[1]]);
  const requester = (record.detail || "").match(/Demandante:\s*([^·]+)/i)?.[1]?.trim() || demand?.area?.trim();
  if (requester) facts.push(["Demandante", requester]);
  if (demand?.indication) facts.push(["Indicação", demand.indication.replace(/\s*\.\s*\.?$/, "")]);
  if (facts.length) {
    const list = document.createElement("dl");
    list.className = "consultation-facts";
    for (const [term, value] of facts) {
      const dt = document.createElement("dt"); dt.textContent = term;
      const dd = document.createElement("dd"); dd.textContent = value;
      list.append(dt, dd);
    }
    card.append(list);
  }
  return card;
}

function documentLabel(doc) {
  const label = String(doc.label || "").trim();
  if (!label) return "Abrir documento";
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(label)) return "Publicação da consulta (" + label + ")";
  return label;
}

const consultationEndTime = (record) => {
  const match = String(record.detail || "").match(/T[eé]rmino:\s*(\d{2})\/(\d{2})\/(\d{4})/i) ||
    String(record.date || "").match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  return match ? new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1])).getTime() : 0;
};

const demandCache = new Map();
let demandIndex = null;

// Liga a consulta à "Tecnologia demandada" cujo nome abre o tema da consulta e cujo protocolo é anterior ao fim da consulta.
function relatedDemand(record) {
  if (!record || !state.data) return null;
  if (demandCache.has(record.id)) return demandCache.get(record.id);
  if (!demandIndex) {
    demandIndex = state.data.records.filter((item) => item.type === "Tecnologia demandada" && item.title && item.status)
      .map((item) => ({ item, name: normalize(item.title), time: Date.parse(String(item.protocolDate || item.date || "").slice(0, 10)) || 0 }))
      .filter((entry) => entry.name.length >= 5);
  }
  const topic = normalize(consultationTopic(record));
  // Mesmo texto, mas com vírgulas preservadas, para detectar listas de tecnologias logo após o nome.
  const rawTopic = consultationTopic(record).toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9,]+/g, " ").replace(/\s*,\s*/g, ", ").trim();
  const end = consultationEndTime(record);
  const topicWords = new Set(topic.split(" "));
  let best = null;
  for (const entry of demandIndex) {
    if (topic !== entry.name && !topic.startsWith(entry.name + " ")) continue;
    // Consulta com várias tecnologias ("tacrolimo, micofenolato ... e everolimo") não herda a decisão de uma só.
    const head = rawTopic.match(new RegExp("^" + entry.name.split(" ").join("[\\s,]+")));
    if (head && /^\s*(,|e\s|ou\s)/.test(rawTopic.slice(head[0].length)) && !/\b(e|ou)\b/.test(entry.name)) continue;
    // Protocolo depois do fim da consulta, ou mais de 3 anos antes, indica outra demanda.
    if (end && entry.time && (entry.time > end || end - entry.time > 3 * 365 * 864e5)) continue;
    // Mesmo nome: vence a demanda cuja indicação mais se parece com o tema da consulta; depois, a mais recente.
    const overlap = new Set(normalize(entry.item.indication).split(" ").filter((word) => word.length >= 4 && topicWords.has(word))).size;
    if (!best || entry.name.length > best.name.length || (entry.name.length === best.name.length &&
      (overlap > best.overlap || (overlap === best.overlap && entry.time > best.time)))) best = { ...entry, overlap };
  }
  const result = best ? best.item : null;
  demandCache.set(record.id, result);
  return result;
}

function demandProgress(demand) {
  const status = demand?.status || "";
  if (/^Processo encerrado: decis[aã]o d[eo] /i.test(status)) return { doneUntil: 5, current: -1 };
  if (/^Em an[aá]lise ap[oó]s consulta/i.test(status)) return { doneUntil: 3, current: 4 };
  return null;
}

let journeyChoices = [];

function journeySearchKey(record) {
  return normalize([consultationLabel(record), record.year, consultationTopic(record),
    record.type === "Consulta vigente" ? "aberta vigente" : "encerrada"].join(" "));
}

function initHomeJourney(openConsultations) {
  const closed = state.data.records.filter((record) => record.type === "Consulta encerrada")
    .sort((a, b) => consultationEndTime(b) - consultationEndTime(a) ||
      Number(consultationLabel(b).match(/\d+/)?.[0] || 0) - Number(consultationLabel(a).match(/\d+/)?.[0] || 0));
  journeyChoices = [...openConsultations, ...closed].map((record) => ({ record, key: journeySearchKey(record) }));
  if (!journeyChoices.length) {
    $("#home-feature-note").textContent = "Nenhuma consulta disponível para acompanhamento nesta captura.";
    return;
  }
  const select = $("#journey-consultation");
  select.onchange = () => {
    const record = state.recordById.get(select.value);
    if (record) trackConsultation(record, { updateHash: true });
  };
  $("#journey-search").value = "";
  $("#journey-search").addEventListener("input", () => fillJourneySelect());
  $(".consultation-picker").hidden = false;
  $(".home-feature-grid").hidden = false;
  const hashId = decodeURIComponent(location.hash.match(/^#acompanhar=([^&]+)/)?.[1] || "");
  const fromHash = hashId && state.recordById.get(hashId);
  const cabotegravir = closed.find((record) => consultationLabel(record) === "CP 76/2026" && /cabotegravir/i.test(record.title));
  const initial = (fromHash && /^Consulta (vigente|encerrada)$/.test(fromHash.type) && fromHash) || openConsultations[0] || cabotegravir || closed[0];
  trackConsultation(initial);
}

function fillJourneySelect() {
  const select = $("#journey-consultation");
  const words = normalize($("#journey-search").value).split(" ").filter(Boolean);
  const matches = journeyChoices.filter(({ key }) => words.every((word) => key.includes(word)));
  const limit = 60;
  const shown = matches.slice(0, limit);
  const current = state.journeyId;
  if (current && !shown.some(({ record }) => record.id === current) && (!words.length || matches.some(({ record }) => record.id === current))) {
    const entry = journeyChoices.find(({ record }) => record.id === current);
    if (entry) shown.unshift(entry);
  }
  select.replaceChildren();
  if (!shown.some(({ record }) => record.id === current)) {
    const prompt = new Option(!matches.length ? "Nenhuma consulta encontrada"
      : matches.length === 1 ? "Escolha a consulta encontrada"
      : "Escolha uma das " + matches.length.toLocaleString("pt-BR") + " consultas encontradas", "");
    prompt.disabled = true;
    select.add(prompt);
  }
  let group = null;
  let groupName = "";
  for (const { record } of shown) {
    const open = record.type === "Consulta vigente";
    const name = open ? "Consultas abertas" : "Encerradas em " + (record.year || "ano não informado");
    if (name !== groupName) {
      group = document.createElement("optgroup");
      group.label = groupName = name;
      select.append(group);
    }
    group.append(new Option(consultationLabel(record) + " · " + consultationTopic(record), record.id));
  }
  select.value = shown.some(({ record }) => record.id === current) ? current : "";
  const total = journeyChoices.length.toLocaleString("pt-BR");
  $("#journey-count").textContent = words.length && !matches.length
    ? "Nenhuma consulta encontrada. Tente o número (ex.: 76/2026), o nome da tecnologia ou o ano."
    : words.length
    ? matches.length.toLocaleString("pt-BR") + (matches.length === 1 ? " consulta encontrada" : " consultas encontradas") +
      (matches.length > limit ? "; mostrando as " + limit + " mais recentes. Refine a busca para ver outras." : ".")
    : total + " consultas disponíveis. Mostrando as " + Math.min(limit, journeyChoices.length) + " mais recentes; busque por número, tecnologia ou ano.";
}

function trackConsultation(record, options = {}) {
  if (!record) return;
  state.journeyId = record.id;
  showHomeJourney(record);
  // Recriar as opções a cada seta do teclado faria o leitor de tela repetir a contagem.
  const select = $("#journey-consultation");
  if ([...select.options].some((option) => option.value === record.id)) select.value = record.id;
  else fillJourneySelect();
  if (options.updateHash || options.scroll) {
    const hash = "#acompanhar=" + encodeURIComponent(record.id);
    if (location.hash !== hash) history.replaceState(null, "", location.pathname + location.search + hash);
  }
  if (options.scroll) {
    $("#home-featured-technology").scrollIntoView({ block: "start" });
    $("#home-journey-card .consultation-topic").focus({ preventScroll: true });
  }
}

// Resultado da rotina diária (atualizacao/atualizar_conitec.py): quando o portal foi conferido e o que ainda falta incorporar.
async function showUpdateStatus() {
  try {
    const response = await fetch(new URL("../data/atualizacao.json", import.meta.url), { cache: "no-store" });
    if (!response.ok) return;
    const info = await response.json();
    if (!info.verificadoEm) return;
    const help = $("#search-help");
    const when = formatPtDate(info.verificadoEm.slice(0, 10)) + " às " + info.verificadoEm.slice(11, 16);
    const pending = Number(info.pendentes || 0);
    help.append(" Novidades do portal conferidas em " + when + (pending ? `: ${pending} ${pending === 1 ? "mudança ainda não entrou" : "mudanças ainda não entraram"} aqui. ` : ": nada pendente."));
    if (pending && info.relatorio) {
      const link = document.createElement("a"); link.href = new URL(info.relatorio, PROJECT_ROOT_URL).href; link.target = "_blank"; link.rel = "noopener noreferrer";
      link.textContent = "Ver o relatório"; const note = document.createElement("span"); note.className = "visually-hidden"; note.textContent = " de novidades (abre em nova aba)"; link.append(note);
      help.append(link, ".");
    }
  } catch { /* sem rotina de atualização: mantém só a data do acervo */ }
}

function showHomeJourney(record) {
  $("#home-journey-card").replaceChildren(consultationCard(record));
  $("#home-feature-note").textContent = "Busca montada em " + formatPtDate(state.data.generatedAt) + ".";
  $("#home-feature-summary").textContent = consultationStatus(record);
  $("#home-feature-help").textContent = record.type === "Consulta vigente"
    ? "Leia os documentos e acesse o canal oficial para contribuir." : "Consulte os documentos e o histórico de participação.";
  const source = $("#home-feature-source");
  const url = safeLink(record.sourceUrl);
  source.hidden = !url;
  if (url) source.href = url;
  const ficha = $("#home-feature-record");
  ficha.href = "#registro=" + encodeURIComponent(record.id);
  const demand = relatedDemand(record);
  $("#home-feature-demand-item").hidden = !demand;
  if (demand) {
    const link = $("#home-feature-demand");
    link.href = "#registro=" + encodeURIComponent(demand.id);
    link.textContent = demand.title + " · " + demand.status;
    const progress = demandProgress(demand);
    $("#home-feature-next").textContent = record.type === "Consulta vigente"
      ? "Análise das contribuições e recomendação final."
      : progress?.current === 4 ? "Recomendação final após a análise das contribuições."
      : progress ? "Processo concluído no painel de demandas. Confira a decisão na ficha da demanda."
      : "Sem etapa seguinte confirmada no painel de demandas.";
  } else {
    $("#home-feature-next").textContent = record.type === "Consulta vigente"
      ? "Análise das contribuições e recomendação final."
      : "Sem demanda relacionada encontrada nesta captura; confira recomendações e decisões na fonte oficial.";
  }
}

function renderDashboard(dashboard) {
  const panel = $("#project-dashboard");
  if (!panel || !dashboard) return;
  const visible = state.view === "andamento" && !$("#search-input").value.trim();
  panel.hidden = !visible;
  if (!visible) return;
  const inventory = dashboard.inventory || {};
  $("#dashboard-updated").textContent = `Dados do projeto atualizados em ${dashboard.updatedOn || "data não informada"}.`;
  $("#dashboard-policy").textContent = dashboard.dataPolicy || "";
  const metricRows = [
    ["Páginas inventariadas", inventory.pages],
    ["URLs do inventário com ficha", inventory.representedPages],
    ["Páginas sem ficha local", inventory.unrepresentedPages],
    ["Arquivos catalogados", inventory.files],
    ["Registros pesquisáveis", inventory.records],
    ["Termos no índice", inventory.searchTerms],
    ["Documentos canônicos", inventory.canonicalDocuments],
    ["URLs de recursos ATS mapeadas", inventory.atsFiles?.uniqueLinkedUrls],
    ["Arquivos ATS com cópia local", inventory.atsFiles?.availableDownloadRows],
    ["Arquivos ATS obtidos nesta rodada", inventory.atsFiles?.downloaded],
    ["Links ATS que não são arquivos", inventory.atsFiles?.nonDownloadableRows],
    ["URLs de arquivo sem cópia local", inventory.atsFiles?.pendingDownloadUrls],
    ["PDFs com texto pesquisável", inventory.pdfText?.documents],
    ["Outros arquivos com texto pesquisável", inventory.otherText?.documents]
  ];
  const metricGrid = $("#dashboard-metrics");
  metricGrid.replaceChildren();
  for (const [label, value] of metricRows) {
    const card = document.createElement("div"); card.className = "dashboard-metric";
    const strong = document.createElement("strong"); strong.textContent = Number(value || 0).toLocaleString("pt-BR");
    const caption = document.createElement("span"); caption.textContent = label;
    card.append(strong, caption); metricGrid.append(card);
  }
  const statusList = document.createElement("dl"); statusList.className = "dashboard-statuses";
  for (const [key, value] of Object.entries(inventory.pageStatus || {})) {
    const statusLabels = { capturado: "Página capturada", extraido: "Conteúdo extraído", extraido_parcial: "Captura parcial", restrito: "Acesso restrito", visitado_com_extracao: "Visitado com extração" };
    const term = document.createElement("dt"); term.textContent = statusLabels[normalize(key).replaceAll(" ", "_")] || key.replaceAll("_", " ");
    const count = document.createElement("dd"); count.textContent = Number(value).toLocaleString("pt-BR");
    statusList.append(term, count);
  }
  // Páginas revistas uma a uma nesta rodada (dezembro de 2026), com link para cada uma.
  if (!$("#dashboard-pages")) {
    const box = document.createElement("section"); box.id = "dashboard-pages"; box.className = "dashboard-pages"; box.setAttribute("aria-labelledby", "dashboard-pages-title");
    const heading = document.createElement("h4"); heading.id = "dashboard-pages-title"; heading.textContent = "Páginas revistas nesta versão";
    const intro = document.createElement("p");
    intro.textContent = "Cada página foi refeita a partir do mock de referência e conferida com cliques reais, no computador e em tela de celular (375 px), pela verificação automática de links, nomes de botões e rolagem lateral.";
    const ul = document.createElement("ul"); ul.className = "dashboard-pages-list";
    for (const [, items] of localSiteMap) for (const [view, label] of items) {
      if (view === "andamento") continue;
      const li = document.createElement("li");
      const link = document.createElement("a"); link.href = "#secao=" + view; link.textContent = label;
      link.addEventListener("click", (event) => { event.preventDefault(); setView(view); });
      li.append(link); ul.append(li);
    }
    const pending = document.createElement("p"); pending.className = "dashboard-pages-pending";
    pending.textContent = "Pendente: testes com leitores de tela e aparelhos físicos.";
    box.append(heading, intro, ul, pending);
    $("#dashboard-metrics").before(box);
  }
  const statusHeading = document.createElement("h4"); statusHeading.textContent = "Situação das páginas inventariadas";
  const milestoneBox = $("#dashboard-milestones"); milestoneBox.replaceChildren(statusHeading, statusList);
  for (const milestone of dashboard.milestones || []) {
    const card = document.createElement("article"); card.className = "milestone-card";
    const heading = document.createElement("h5"); heading.textContent = milestone.label;
    const status = document.createElement("span"); status.className = "milestone-status"; status.textContent = milestone.status;
    const detail = document.createElement("p"); detail.textContent = milestone.detail;
    card.append(heading, status, detail); milestoneBox.append(card);
  }
  const types = $("#dashboard-top-types"); types.replaceChildren();
  for (const item of dashboard.topContentTypes || []) {
    const button = document.createElement("button"); button.type = "button"; button.className = "dashboard-type-button";
    button.dataset.typeFilter = item.label;
    const label = document.createElement("span"); label.textContent = item.label;
    const count = document.createElement("strong"); count.textContent = Number(item.count).toLocaleString("pt-BR");
    const countSuffix = document.createElement("span"); countSuffix.className = "visually-hidden"; countSuffix.textContent = " registros";
    button.append(label, document.createTextNode(" "), count, countSuffix); types.append(button);
  }
  const taskBox = $("#dashboard-tasks"); taskBox.replaceChildren();
  const taskGroups = [["completed", "Concluídas"], ["inProgress", "Em andamento"], ["pending", "Pendentes"]];
  for (const [key, label] of taskGroups) {
    const group = document.createElement("section"); group.className = "dashboard-task-group";
    const heading = document.createElement("h5"); heading.textContent = `${label} (${dashboard.tasks?.[key]?.length || 0})`;
    const list = document.createElement("ul");
    for (const task of dashboard.tasks?.[key] || []) { const item = document.createElement("li"); item.textContent = task; list.append(item); }
    group.append(heading, list); taskBox.append(group);
  }
  const next = $("#dashboard-next"); next.replaceChildren();
  for (const step of dashboard.nextSteps || []) { const item = document.createElement("li"); item.textContent = step; next.append(item); }
  const plan = $("#dashboard-plan"); plan.replaceChildren();
  for (const phase of dashboard.plan || []) {
    const item = document.createElement("li");
    const heading = document.createElement("h5"); heading.textContent = `Etapa ${phase.step}: ${phase.label}`;
    const status = document.createElement("span"); status.className = "milestone-status"; status.textContent = phase.status;
    const detail = document.createElement("p"); detail.textContent = phase.detail;
    item.append(heading, status, detail); plan.append(item);
  }
}

function renderSectionOverview() {
  const panel = $("#section-overview");
  const content = viewContent[state.view];
  const visible = Boolean(content) && !state.query && !state.detailId && !consultationBrowserActive();
  panel.hidden = !visible;
  if (!visible) return;
  $("#section-overview-eyebrow").textContent = content.eyebrow;
  $("#section-overview-title").textContent = content.title;
  $("#section-overview-copy").textContent = content.copy;
  $("#section-overview-count").textContent = state.hits.length.toLocaleString("pt-BR");
  $("#section-overview-count-label").textContent = state.hits.length === 1 ? "registro nesta seção" : "registros nesta seção";
  const shortcuts = $("#section-shortcuts"); shortcuts.replaceChildren();
  for (const query of content.searches || []) {
    const button = document.createElement("button"); button.type = "button"; button.className = "quick-search";
    button.dataset.quickQuery = query; button.textContent = `Buscar: ${query}`;
    shortcuts.append(button);
  }
}

function populateSiteMapAreas() {
  const select = $("#site-map-area");
  const areas = [...new Set((state.data?.siteMap || []).map((page) => page.area).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "pt-BR"));
  for (const area of areas) {
    const option = document.createElement("option");
    option.value = area; option.textContent = area; select.append(option);
  }
}

// Mapa do site: primeiro as páginas desta versão, depois o inventário do portal oficial.
const localSiteMap = [
  ["Acompanhar tecnologias", [["inicio", "Início", "Busca e acompanhamento de uma consulta do início à decisão."], ["tecnologias", "Tecnologias demandadas", "Pedidos de avaliação e sua situação."], ["vigentes", "Consultas abertas", "Consultas com prazo em andamento."], ["consultas", "Consultas públicas", "Histórico de consultas encerradas."], ["recomendacoes", "Recomendações", "Relatórios e decisões do Ministério."], ["monitoramento", "Monitoramento", "Alertas e informes sobre tecnologias novas."]]],
  ["Protocolos e estudos", [["protocolos", "PCDT e diretrizes", "Protocolos clínicos, diretrizes e medicamentos por CID."], ["diretrizes", "Biblioteca de diretrizes", "PCDT, DDT, diretrizes brasileiras e protocolos de uso de A a Z."], ["ats", "Avaliação de tecnologias", "Estudos e perguntas e respostas da área de ATS."], ["documentos", "Documentos", "Relatórios, PDFs, vídeos e imagens."], ["conteudo", "Centrais de conteúdo", "Diretrizes metodológicas, artigos e vídeos."], ["glossario", "Glossário", "Termos usados pela Conitec."]]],
  ["Participar e propor", [["participacao", "Participação social", "Formas de participar e relatórios para a sociedade."], ["submissao", "Submeter proposta", "Lista de conferência para proponentes."], ["fluxo", "Fluxo de incorporação", "As dez etapas, da proposta à decisão."], ["reunioes", "Reuniões", "Pautas, atas e gravações."]]],
  ["Sobre a Conitec", [["institucional", "Institucional", "O que é a Conitec, canais e legislação."], ["legislacao", "Legislação", "Leis, decretos e portarias que regem a Conitec."], ["numeros", "Conitec em números", "Indicadores e tabelas para baixar."], ["noticias", "Notícias", "Publicações do portal."], ["acesso", "Acesso à informação", "Transparência e como pedir informação."], ["catalogo", "Catálogo completo", "Todo o acervo local em uma lista."], ["andamento", "Andamento do projeto", "O que já foi feito nesta versão."]]]
];

function renderLocalSiteMap() {
  const container = $("#site-map-local-groups");
  if (!container || container.dataset.ready === "1") return;
  for (const [groupLabel, items] of localSiteMap) {
    const group = document.createElement("section"); group.className = "site-map-local-group";
    const heading = document.createElement("h5"); heading.textContent = groupLabel;
    const ul = document.createElement("ul");
    for (const [view, label, text] of items) {
      const li = document.createElement("li");
      const link = document.createElement("a"); link.href = "#secao=" + view; link.textContent = label;
      link.addEventListener("click", (event) => { event.preventDefault(); setView(view); });
      const desc = document.createElement("span"); desc.textContent = text;
      li.append(link, desc); ul.append(li);
    }
    group.append(heading, ul); container.append(group);
  }
  container.dataset.ready = "1";
}

function renderSiteMap() {
  const section = $("#site-map");
  const visible = state.view === "mapa" && !state.query && !state.detailId;
  section.hidden = !visible;
  if (!visible) return 0;
  const query = normalize($("#site-map-filter").value);
  const areaFilter = $("#site-map-area").value;
  const statusFilter = $("#site-map-status-filter").value;
  const pages = (state.data?.siteMap || []).filter((page) => {
    if (areaFilter && page.area !== areaFilter) return false;
    if (statusFilter && page.status !== statusFilter) return false;
    if (!query) return true;
    return normalize(`${page.title} ${page.url} ${page.area}`).includes(query);
  });
  const groups = new Map();
  for (const page of pages) {
    if (!groups.has(page.area)) groups.set(page.area, []);
    groups.get(page.area).push(page);
  }
  const root = $("#site-map-groups"); root.replaceChildren();
  const statusLabels = {
    extraido: "Conteúdo extraído",
    extraido_parcial: "Captura parcial",
    capturado: "Página capturada",
    visitado_com_extracao: "Conteúdo observado",
    restrito: "Acesso restrito",
    identificado: "Endereço identificado",
  };
  for (const [area, items] of groups) {
    const group = document.createElement("details"); group.className = "site-map-group"; group.open = Boolean(query || areaFilter);
    const summary = document.createElement("summary");
    const label = document.createElement("span"); label.textContent = area;
    const count = document.createElement("span"); count.className = "site-map-group-count"; count.textContent = `${items.length.toLocaleString("pt-BR")} páginas`;
    summary.append(label, count); group.append(summary);
    const list = document.createElement("ul"); list.className = "site-map-list";
    for (const page of items) {
      const item = document.createElement("li"); item.className = "site-map-item";
      const link = document.createElement("a"); link.href = `#pagina=${encodeURIComponent(page.id)}`; link.textContent = page.title;
      link.className = "site-map-local-link";
      const meta = document.createElement("span"); meta.className = "site-map-meta";
      const status = page.status || "não informado";
      meta.textContent = `${statusLabels[status] || status.replaceAll("_", " ")}${page.observedOn ? ` · captura ${formatPtDate(page.observedOn)}` : ""} · ${Number(page.localRecordCount || 0).toLocaleString("pt-BR")} registros associados`;
      const official = document.createElement("a"); official.href = safeLink(page.url); official.textContent = "Fonte oficial"; official.target = "_blank"; official.rel = "noopener noreferrer";
      const announcement = document.createElement("span"); announcement.className = "visually-hidden"; announcement.textContent = " (abre em nova aba)"; official.append(announcement);
      item.append(link, meta, official); list.append(item);
    }
    group.append(list); root.append(group);
  }
  $("#site-map-status").textContent = `${pages.length.toLocaleString("pt-BR")} de ${(state.data?.siteMap || []).length.toLocaleString("pt-BR")} páginas no inventário${query || areaFilter || statusFilter ? " correspondem aos filtros" : ""}.`;
  if (!pages.length) {
    const empty = document.createElement("p"); empty.className = "empty-state"; empty.textContent = "Nenhuma página corresponde a esses filtros."; root.append(empty);
  }
  return pages.length;
}

function renderSectionFacets() {
  const panel = $("#section-facets");
  const options = $("#section-facet-options");
  options.replaceChildren();
  const mode = yearFacetViews.has(state.view) ? "year" : typeFacetViews.has(state.view) ? "type" : "";
  const visible = Boolean(mode) && !state.detailId && !consultationBrowserActive();
  panel.hidden = !visible;
  if (!visible) { const pcdt = $("#pcdt-status-facets"); if (pcdt) pcdt.hidden = true; return; }

  const allowed = viewTypes[state.view];
  const sectionRecords = state.data.records.filter((record) => !allowed || allowed.includes(record.type));
  const makeButton = (label, count, selected, dataset) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "section-facet";
    button.setAttribute("aria-pressed", String(selected));
    Object.assign(button.dataset, dataset);
    const name = document.createElement("span"); name.textContent = label;
    const value = document.createElement("strong"); value.textContent = Number(count).toLocaleString("pt-BR");
    button.append(name, value); options.append(button);
  };

  if (mode === "year") {
    $("#section-facets-title").textContent = state.view === "reunioes" ? "Reuniões por ano" : state.view === "consultas" || state.view === "vigentes" ? "Consultas por ano" : state.view === "noticias" ? "Notícias por ano" : state.view === "recomendacoes" ? "Recomendações por ano" : "Tecnologias por ano";
    $("#section-facets-help").textContent = "Escolha um ano para filtrar os resultados. A contagem considera todo o acervo desta seção.";
    const counts = new Map();
    for (const record of sectionRecords) if (record.year) counts.set(record.year, (counts.get(record.year) || 0) + 1);
    makeButton("Todos os anos", sectionRecords.length, !state.year, { facetYear: "" });
    for (const [year, count] of [...counts].sort((a, b) => b[0].localeCompare(a[0]))) {
      makeButton(year, count, state.year === year, { facetYear: year });
    }
  } else {
    $("#section-facets-title").textContent = state.view === "protocolos" || state.view === "diretrizes" ? "Navegue por tipo de diretriz" : state.view === "institucional" ? "Explore as áreas e recursos" : "Filtre os documentos por formato";
    $("#section-facets-help").textContent = "Selecione um tipo de conteúdo. As contagens representam os registros disponíveis nesta seção.";
    const counts = new Map();
    for (const record of sectionRecords) counts.set(record.type, (counts.get(record.type) || 0) + 1);
    makeButton("Todos os tipos", sectionRecords.length, !state.type, { facetType: "" });
    for (const [type, count] of [...counts].sort((a, b) => a[0].localeCompare(b[0], "pt-BR"))) {
      makeButton(type, count, state.type === type, { facetType: type });
    }
  }
  const pcdtPanel = $("#pcdt-status-facets");
  if (pcdtPanel) {
    const pcdtRecords = state.view === "protocolos" ? state.data.records.filter((record) => record.type === "PCDT em elaboração") : [];
    pcdtPanel.hidden = !pcdtRecords.length;
    const pcdtOptions = $("#pcdt-status-options");
    pcdtOptions.replaceChildren();
    if (pcdtRecords.length) {
      $("#pcdt-status-help").textContent = `Fotografia de ${formatPtDate(pcdtRecords[0].observedOn || "2026-12-11")}; o painel oficial informa atualização diária. Filtre estes ${pcdtRecords.length.toLocaleString("pt-BR")} itens pela situação observada.`;
      const statuses = new Map();
      for (const record of pcdtRecords) if (record.status) statuses.set(record.status, (statuses.get(record.status) || 0) + 1);
      makeButtonForPcdtStatus("Todas as situações", pcdtRecords.length, !state.pcdtStatus, "");
      for (const [status, count] of [...statuses].sort((a, b) => a[0].localeCompare(b[0], "pt-BR"))) {
        makeButtonForPcdtStatus(status, count, state.pcdtStatus === status, status);
      }
    }
  }

  function makeButtonForPcdtStatus(label, count, selected, status) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "section-facet";
    button.setAttribute("aria-pressed", String(selected));
    button.dataset.facetPcdtStatus = status;
    const name = document.createElement("span"); name.textContent = label;
    const value = document.createElement("strong"); value.textContent = Number(count).toLocaleString("pt-BR");
    button.append(name, value); $("#pcdt-status-options").append(button);
  }
}

// Página de consultas públicas: filtros e cartões no padrão do mock, usada por "vigentes" e "consultas".
const consultationBrowser = { view: "", shown: 24, entries: null };

function consultationBrowserActive() {
  return (state.view === "vigentes" || state.view === "consultas") && !state.query && !state.type && !state.year && !state.detailId && !state.pageId;
}

function consultationEntries() {
  if (consultationBrowser.entries) return consultationBrowser.entries;
  consultationBrowser.entries = state.data.records
    .filter((record) => record.type === "Consulta vigente" || record.type === "Consulta encerrada")
    .map((record) => {
      const demand = relatedDemand(record);
      const total = Number(((record.detail || "").match(/total\s+(\d[\d.]*\d|\d)/i)?.[1] || "").replace(/\./g, ""));
      return {
        record, demand, open: record.type === "Consulta vigente", end: consultationEndTime(record),
        number: Number(consultationLabel(record).match(/\d+/)?.[0] || 0),
        topic: demand?.healthTopic?.trim() || "",
        contributions: Number.isFinite(total) && (record.detail || "").match(/total\s+\d/i) ? total : null,
        key: normalize([consultationLabel(record), record.year, consultationTopic(record), demand?.healthTopic, demand?.title].join(" "))
      };
    });
  return consultationBrowser.entries;
}

function initConsultationBrowser() {
  const entries = consultationEntries();
  const years = [...new Set(entries.map((entry) => entry.record.year).filter(Boolean))].sort((a, b) => b.localeCompare(a));
  for (const year of years) $("#cb-year").add(new Option(year, year));
  const topics = new Map();
  for (const entry of entries) if (entry.topic) topics.set(entry.topic, (topics.get(entry.topic) || 0) + 1);
  for (const [topic, count] of [...topics].sort((a, b) => a[0].localeCompare(b[0], "pt-BR"))) {
    $("#cb-topic").add(new Option(topic + " (" + count + ")", topic));
  }
  const rerender = () => { consultationBrowser.shown = 24; renderConsultationBrowser(); };
  $("#cb-query").addEventListener("input", rerender);
  for (const id of ["#cb-status", "#cb-year", "#cb-topic", "#cb-sort"]) $(id).addEventListener("change", rerender);
  $("#consultation-browser-form").addEventListener("submit", (event) => event.preventDefault());
  $("#cb-clear").onclick = () => {
    $("#cb-query").value = ""; $("#cb-year").value = ""; $("#cb-topic").value = "";
    $("#cb-status").value = state.view === "vigentes" ? "abertas" : "";
    $("#cb-sort").value = state.view === "vigentes" ? "prazo" : "recentes";
    rerender();
    $("#cb-query").focus();
  };
  $("#cb-more").onclick = () => {
    const before = consultationBrowser.shown;
    consultationBrowser.shown += 24;
    renderConsultationBrowser();
    $("#cb-list").children[before]?.querySelector("h4 a")?.focus();
  };
}

function consultationBrowserCard(entry) {
  const { record, demand, open } = entry;
  const item = document.createElement("li");
  item.className = "consultation-tile";
  const badges = document.createElement("div");
  badges.className = "badges";
  const addBadge = (text, style) => { const span = document.createElement("span"); span.className = "badge " + style; span.textContent = text; badges.append(span); };
  addBadge(open ? "Aberta" : "Encerrada", open ? "open" : "closed");
  addBadge(consultationLabel(record), "info");
  if (entry.topic) addBadge(entry.topic, "theme");
  const heading = document.createElement("h4");
  const link = document.createElement("a");
  link.href = "#registro=" + encodeURIComponent(record.id);
  link.textContent = consultationTopic(record);
  heading.append(link);
  const deadline = document.createElement("p");
  deadline.className = "consultation-deadline";
  const endText = (record.detail || "").match(/T[eé]rmino:\s*(\d{2}\/\d{2}\/\d{4})/i)?.[1] || (/^\d{2}\/\d{2}\/\d{4}$/.test(record.date || "") ? record.date : "");
  deadline.textContent = endText ? (open ? "Contribuições até " + endText : "Encerrada em " + endText) : "Prazo a confirmar na fonte oficial";
  item.append(badges, heading, deadline);
  const facts = [];
  if (entry.contributions !== null) facts.push(entry.contributions.toLocaleString("pt-BR") + (entry.contributions === 1 ? " contribuição" : " contribuições") + " no painel Conitec em Números");
  if (!open && demand && demandProgress(demand)) facts.push("Demanda: " + demand.status.replace(/^Processo encerrado:\s*/i, "") + " (vínculo pelo nome)");
  if (facts.length) {
    const p = document.createElement("p");
    p.className = "consultation-tile-facts";
    p.textContent = facts.join(" · ");
    item.append(p);
  }
  const actions = document.createElement("div");
  actions.className = "actions";
  const form = open && (record.documents || []).find((doc) => /Brasil Participativo/i.test(doc.label) && safeLink(doc.url));
  if (form) {
    const participate = document.createElement("a");
    participate.className = "btn primary";
    participate.href = safeLink(form.url);
    participate.target = "_blank";
    participate.rel = "noopener noreferrer";
    participate.textContent = "Participar";
    participate.setAttribute("aria-label", "Participar da " + consultationLabel(record) + " (abre em nova aba)");
    actions.append(participate);
  }
  const follow = document.createElement("a");
  follow.className = form ? "btn" : "btn primary";
  follow.href = "#acompanhar=" + encodeURIComponent(record.id);
  follow.textContent = "Ver andamento";
  follow.setAttribute("aria-label", "Ver andamento da " + consultationLabel(record));
  const docs = document.createElement("button");
  docs.type = "button";
  docs.className = "btn";
  const docCount = consultationMaterials(record).length;
  docs.textContent = docCount ? "Documentos (" + docCount + ")" : "Documentos";
  docs.setAttribute("aria-label", "Documentos da " + consultationLabel(record));
  docs.onclick = () => showConsultationDialog(record, "documents");
  actions.append(follow, docs);
  item.append(actions);
  return item;
}

// Conitec em números: tabelas exportadas do painel público (fontes/navegacao-principal/exports).
const numbersDashboard = { data: null, loading: null, error: "" };
const NUMBERS_EXPORT_DIR = "fontes/navegacao-principal/exports/";

function parseCsv(text) {
  const rows = []; let row = []; let field = ""; let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { field += '"'; i += 1; }
      else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") { row.push(field); field = ""; }
    else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i += 1;
      row.push(field); field = ""; if (row.some((value) => value !== "")) rows.push(row); row = [];
    } else field += char;
  }
  row.push(field); if (row.some((value) => value !== "")) rows.push(row);
  const [header = [], ...body] = rows;
  return body.map((values) => Object.fromEntries(header.map((name, index) => [name.replace(/^\uFEFF/, "").trim(), (values[index] || "").trim()])));
}

async function loadNumbersDashboard() {
  if (numbersDashboard.data || numbersDashboard.loading) return numbersDashboard.loading;
  const files = ["consultas_publicas_por_ano", "consultas_publicas_por_tecnologia", "decisoes_por_status", "demandas_por_origem_por_ano",
    "demandas_por_tipo", "perspectiva_do_paciente_por_ano", "recomendacoes_por_ano_e_status", "recomendacoes_por_tipo"];
  numbersDashboard.loading = Promise.all(files.map(async (name) => {
    const response = await fetch(new URL(NUMBERS_EXPORT_DIR + name + ".csv", PROJECT_ROOT_URL));
    if (!response.ok) throw new Error(name);
    return [name, parseCsv(await response.text())];
  })).then((entries) => { numbersDashboard.data = Object.fromEntries(entries); })
    .catch((error) => { numbersDashboard.error = "Não foi possível abrir a tabela " + error.message + ".csv desta captura."; })
    .finally(() => { numbersDashboard.loading = null; renderNumbersDashboard(); });
  return numbersDashboard.loading;
}

const numberFormat = new Intl.NumberFormat("pt-BR");
const toNumber = (value) => Number(String(value || "0").replace(/\D/g, "")) || 0;

function numbersTable(caption, columns, rows, barColumn) {
  const wrap = document.createElement("div"); wrap.className = "numbers-table-wrap";
  wrap.tabIndex = 0; wrap.setAttribute("role", "region"); wrap.setAttribute("aria-label", caption + " (tabela; role para os lados se precisar)");
  const table = document.createElement("table"); table.className = "numbers-table";
  const cap = document.createElement("caption"); cap.textContent = caption; table.append(cap);
  const head = document.createElement("thead"); const headRow = document.createElement("tr");
  for (const column of columns) { const th = document.createElement("th"); th.scope = "col"; th.textContent = column.label; if (column.numeric) th.className = "num"; if (column.optional) th.classList.add("optional"); headRow.append(th); }
  head.append(headRow); table.append(head);
  const max = barColumn ? Math.max(1, ...rows.map((row) => toNumber(row[barColumn]))) : 1;
  const body = document.createElement("tbody");
  for (const row of rows) {
    const tr = document.createElement("tr");
    columns.forEach((column, index) => {
      const cell = document.createElement(index === 0 ? "th" : "td");
      if (index === 0) cell.scope = "row";
      if (column.render) cell.append(column.render(row));
      else if (column.numeric) {
        cell.className = "num"; cell.textContent = numberFormat.format(toNumber(row[column.key]));
        if (column.key === barColumn) {
          const bar = document.createElement("span"); bar.className = "numbers-bar"; bar.setAttribute("aria-hidden", "true");
          bar.style.setProperty("--share", (toNumber(row[column.key]) / max).toFixed(3));
          cell.classList.add("with-bar"); cell.prepend(bar);
        }
      } else cell.textContent = row[column.key] || "";
      if (column.optional) cell.classList.add("optional");
      tr.append(cell);
    });
    body.append(tr);
  }
  table.append(body); wrap.append(table);
  // A legenda visível fica fora da área rolável para quebrar linha no celular; a <caption> continua para leitores de tela.
  cap.className = "visually-hidden-caption";
  const block = document.createElement("div"); block.className = "numbers-table-block";
  const note = document.createElement("p"); note.className = "numbers-caption"; note.textContent = caption.replace(/\.?$/, "."); note.setAttribute("aria-hidden", "true");
  block.append(note, wrap);
  return block;
}

function numbersCard(title, ...children) {
  const card = document.createElement("article"); card.className = "numbers-card";
  const heading = document.createElement("h4"); heading.textContent = title;
  card.append(heading, ...children);
  return card;
}

function renderNumbersDashboard() {
  const panel = $("#numbers-dashboard");
  if (!panel) return false;
  const visible = state.view === "numeros" && !state.query && !state.detailId && !state.pageId;
  panel.hidden = !visible;
  if (!visible) return false;
  const body = $("#numbers-dashboard-body");
  if (!numbersDashboard.data) {
    if (numbersDashboard.error) { body.removeAttribute("aria-busy"); body.replaceChildren(Object.assign(document.createElement("p"), { textContent: numbersDashboard.error })); }
    else loadNumbersDashboard();
    return true;
  }
  if (body.dataset.rendered) return true;
  const data = numbersDashboard.data;
  const sum = (rows, key) => rows.reduce((total, row) => total + toNumber(row[key]), 0);
  const decisions = sum(data.decisoes_por_status, "Total");
  const kpis = [
    [sum(data.demandas_por_tipo, "Record Count"), "demandas recebidas", "medicamentos, procedimentos e produtos"],
    [sum(data.consultas_publicas_por_ano, "Realizadas"), "consultas públicas", "realizadas desde " + data.consultas_publicas_por_ano.map((row) => row.Ano).sort()[0]],
    [sum(data.consultas_publicas_por_ano, "Total"), "contribuições", "técnicas e de opinião, somadas"],
    [decisions, "processos com decisão", numberFormat.format(toNumber(data.decisoes_por_status.find((row) => /de incorpora/.test(row.Status))?.Total)) + " de incorporação ao SUS"],
    [sum(data.perspectiva_do_paciente_por_ano, "Chamadas Públicas"), "chamadas da Perspectiva do Paciente", numberFormat.format(sum(data.perspectiva_do_paciente_por_ano, "Participações")) + " participações"],
  ];
  const kpiList = document.createElement("ul"); kpiList.className = "numbers-kpis";
  for (const [value, label, note] of kpis) {
    const li = document.createElement("li");
    li.innerHTML = '<strong></strong><span></span><small></small>';
    li.querySelector("strong").textContent = numberFormat.format(value);
    li.querySelector("span").textContent = label;
    li.querySelector("small").textContent = note;
    kpiList.append(li);
  }
  // O painel exporta "null" quando o processo não tem ano; mostramos isso por extenso, no fim da tabela.
  const byYear = (rows) => rows.map((row) => (/^\d{4}$/.test(row.Ano) ? row : { ...row, Ano: "Sem ano informado" }))
    .sort((a, b) => (/^\d/.test(b.Ano) - /^\d/.test(a.Ano)) || String(b.Ano).localeCompare(String(a.Ano)));
  // Recomendações por ano: uma coluna por decisão (sem cor para não depender dela).
  const statusShort = [["de incorporação", "Incorporação"], ["de não incorporação", "Não incorporação"], ["de exclusão", "Exclusão"], ["de não exclusão", "Não exclusão"]];
  const recYears = new Map();
  for (const row of data.recomendacoes_por_ano_e_status) {
    const entry = recYears.get(row.Ano) || { Ano: row.Ano, Total: 0 };
    const short = statusShort.find(([needle]) => row.Status.includes("decisão " + needle))?.[1] || "Outra";
    entry[short] = toNumber(entry[short]) + toNumber(row.Total); entry.Total += toNumber(row.Total);
    recYears.set(row.Ano, entry);
  }
  const originYears = new Map();
  for (const row of data.demandas_por_origem_por_ano) {
    const entry = originYears.get(row.Ano) || { Ano: row.Ano, Externa: 0, Interna: 0, Total: 0 };
    entry[row.Origem] = toNumber(entry[row.Origem]) + toNumber(row["Record Count"]); entry.Total += toNumber(row["Record Count"]);
    originYears.set(row.Ano, entry);
  }
  const entries = consultationEntries();
  const topConsultations = [...data.consultas_publicas_por_tecnologia].sort((a, b) => toNumber(b.Total) - toNumber(a.Total)).slice(0, 10);
  const consultationLink = (row) => {
    const [number, year] = String(row["Nº"] || "").split("/").map((part) => Number(part));
    const entry = entries.find((item) => item.number === number && Number(item.record.year) === year);
    const fragment = document.createDocumentFragment();
    fragment.append(row.Tecnologia + " ");
    if (entry) {
      const a = document.createElement("a"); a.href = "#acompanhar=" + encodeURIComponent(entry.record.id);
      a.textContent = "Ver andamento"; a.setAttribute("aria-label", "Ver andamento da consulta " + row["Nº"]);
      fragment.append(a);
    }
    return fragment;
  };
  const grid = document.createElement("div"); grid.className = "numbers-grid";
  grid.append(
    numbersCard("Consultas públicas por ano", numbersTable("Consultas públicas realizadas e contribuições por ano (a divisão entre técnicas e de opinião aparece em telas maiores e no CSV)", [
      { label: "Ano", key: "Ano" }, { label: "Realizadas", key: "Realizadas", numeric: true },
      { label: "Técnicas", key: "Técnico", numeric: true, optional: true }, { label: "Opinião", key: "Opinião", numeric: true, optional: true }, { label: "Contribuições", key: "Total", numeric: true },
    ], byYear(data.consultas_publicas_por_ano), "Total")),
    Object.assign(numbersCard("Recomendações por ano e decisão", numbersTable("Processos encerrados por ano e tipo de decisão", [
      { label: "Ano", key: "Ano" }, ...statusShort.map(([, label]) => ({ label, key: label, numeric: true })), { label: "Total", key: "Total", numeric: true },
    ], byYear([...recYears.values()]), "Total")), { className: "numbers-card wide" }),
    numbersCard("Demandas por origem e ano", numbersTable("Demandas recebidas por ano, externas (sociedade, empresas) e internas (Ministério da Saúde). O painel exportou " + [...originYears.keys()].sort()[0] + " a " + [...originYears.keys()].sort().pop() + ".", [
      { label: "Ano", key: "Ano" }, { label: "Externas", key: "Externa", numeric: true }, { label: "Internas", key: "Interna", numeric: true }, { label: "Total", key: "Total", numeric: true },
    ], byYear([...originYears.values()]), "Total")),
    numbersCard("Perspectiva do Paciente por ano", numbersTable("Chamadas, inscrições e participações da Perspectiva do Paciente por ano", [
      { label: "Ano", key: "Ano" }, { label: "Chamadas", key: "Chamadas Públicas", numeric: true }, { label: "Inscrições", key: "Inscrições", numeric: true }, { label: "Participações", key: "Participações", numeric: true },
    ], byYear(data.perspectiva_do_paciente_por_ano), "Inscrições")),
    numbersCard("Por tipo de tecnologia", numbersTable("Demandas recebidas por tipo de tecnologia", [
      { label: "Tipo", key: "Tipo de Tecnologia" }, { label: "Demandas", key: "Record Count", numeric: true },
    ], [...data.demandas_por_tipo].sort((a, b) => toNumber(b["Record Count"]) - toNumber(a["Record Count"])), "Record Count"),
    numbersTable("Recomendações por tipo de tecnologia", [
      { label: "Tipo", key: "Tipo de Tecnologia" }, { label: "Recomendações", key: "Total", numeric: true },
    ], [...data.recomendacoes_por_tipo].sort((a, b) => toNumber(b.Total) - toNumber(a.Total)), "Total")),
    numbersCard("Consultas com mais contribuições", numbersTable("As 10 consultas públicas com mais contribuições", [
      { label: "Nº", key: "Nº" }, { label: "Tecnologia", render: consultationLink }, { label: "Contribuições", key: "Total", numeric: true },
    ], topConsultations, "Total")),
  );
  // Tabelas largas ocupam a linha toda: recomendações no topo, ranking de consultas no fim.
  grid.prepend(grid.querySelector(".numbers-card.wide"));
  grid.lastElementChild.classList.add("wide");
  const downloads = document.createElement("p"); downloads.className = "numbers-downloads";
  downloads.append("Baixar as tabelas (CSV): ");
  Object.keys(data).forEach((name, index) => {
    const a = document.createElement("a"); a.href = new URL(NUMBERS_EXPORT_DIR + name + ".csv", PROJECT_ROOT_URL).href; a.download = name + ".csv";
    a.textContent = name.replace(/_/g, " "); if (index) downloads.append(" · "); downloads.append(a);
  });
  const official = document.createElement("a"); official.className = "btn"; official.href = "https://www.gov.br/conitec/pt-br/assuntos/conitec-em-numeros";
  official.target = "_blank"; official.rel = "noopener noreferrer"; official.textContent = "Abrir o painel oficial";
  official.setAttribute("aria-label", "Abrir o painel oficial Conitec em Números (abre em nova aba)");
  body.replaceChildren(kpiList, grid, downloads, official);
  body.removeAttribute("aria-busy");
  body.dataset.rendered = "1";
  return true;
}

function renderConsultationBrowser() {
  const panel = $("#consultation-browser");
  const visible = consultationBrowserActive();
  panel.hidden = !visible;
  if (!visible) return null;
  if (consultationBrowser.view !== state.view) {
    consultationBrowser.view = state.view;
    consultationBrowser.shown = 24;
    $("#cb-status").value = state.view === "vigentes" ? "abertas" : "";
    $("#cb-sort").value = state.view === "vigentes" ? "prazo" : "recentes";
  }
  const words = normalize($("#cb-query").value).split(" ").filter(Boolean);
  const status = $("#cb-status").value;
  const year = $("#cb-year").value;
  const topic = $("#cb-topic").value;
  const sort = $("#cb-sort").value;
  const matches = consultationEntries().filter((entry) =>
    (!status || (status === "abertas") === entry.open)
    && (!year || entry.record.year === year)
    && (!topic || entry.topic === topic)
    && words.every((word) => entry.key.includes(word)));
  const byRecent = (a, b) => b.end - a.end || b.number - a.number;
  matches.sort(sort === "prazo"
    ? (a, b) => (b.open - a.open) || (a.open ? (a.end || Infinity) - (b.end || Infinity) : byRecent(a, b))
    : sort === "contribuicoes" ? (a, b) => (b.contributions ?? -1) - (a.contributions ?? -1) || byRecent(a, b)
    : (a, b) => (b.open - a.open) || byRecent(a, b));
  const list = $("#cb-list");
  list.replaceChildren(...matches.slice(0, consultationBrowser.shown).map(consultationBrowserCard));
  const shown = Math.min(consultationBrowser.shown, matches.length);
  $("#cb-count").textContent = matches.length
    ? matches.length.toLocaleString("pt-BR") + (matches.length === 1 ? " consulta encontrada" : " consultas encontradas") + (shown < matches.length ? " · exibindo " + shown : "")
    : "Nenhuma consulta encontrada com esses filtros. Tente outro termo ou limpe os filtros.";
  const more = $("#cb-more");
  more.hidden = shown >= matches.length;
  more.textContent = "Mostrar mais " + Math.min(24, matches.length - shown) + " consultas";
  const vintage = state.data.records.find((record) => record.type === "Consulta vigente")?.dataVintage;
  $("#consultation-browser-note").textContent = "Captura de " + formatPtDate(vintage || state.data.generatedAt) + ". Confirme prazos e situação na fonte oficial antes de participar.";
  return matches.length;
}

function renderConsultationDeadlines() {
  const panel = $("#consultation-deadlines");
  const visible = state.view === "vigentes" && !state.query && !state.type && !state.year && !state.detailId && !consultationBrowserActive();
  panel.hidden = !visible;
  if (!visible) return null;
  const records = state.data.records.filter((record) => record.type === "Consulta vigente");
  const getEndDate = (record) => record.detail?.match(/T[eé]rmino:\s*(\d{2}\/\d{2}\/\d{4})/i)?.[1] || "";
  const parseDate = (value) => {
    const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    return match ? new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1])).getTime() : Number.MAX_SAFE_INTEGER;
  };
  records.sort((a, b) => parseDate(getEndDate(a)) - parseDate(getEndDate(b)) || String(a.title).localeCompare(String(b.title), "pt-BR"));
  $("#consultation-deadlines-note").textContent = "Datas conforme a captura de " + state.data.generatedAt + "; confirme prazos e situação na fonte oficial.";
  const list = $("#consultation-deadline-list"); list.replaceChildren();
  for (const record of records) {
    const card = document.createElement("article"); card.className = "consultation-deadline-card";
    const heading = document.createElement("h4");
    const link = document.createElement("a"); link.href = "#registro=" + encodeURIComponent(record.id); link.textContent = record.title || "Consulta sem título";
    heading.append(link);
    const deadline = document.createElement("p"); deadline.className = "deadline-date";
    const date = getEndDate(record); deadline.textContent = date ? "Término informado: " + date : "Data de término não estruturada";
    const meta = document.createElement("p"); meta.className = "deadline-meta";
    meta.textContent = (record.documents?.length || 0) + " materiais associados" + (record.area ? " · " + record.area : "");
    const progress = document.createElement("a");
    progress.className = "btn";
    progress.href = link.href;
    progress.textContent = "Ver andamento";
    progress.setAttribute("aria-label", "Ver andamento da " + consultationLabel(record));
    card.append(heading, deadline, meta, progress);
    list.append(card);
  }
  return records.length;
}

const protocolDirectory = { shown: 12, entries: null };

function protocolEntries() {
  if (protocolDirectory.entries) return protocolDirectory.entries;
  protocolDirectory.entries = state.data.records.filter((record) => record.type === "PCDT").map((record) => {
    const related = (record.related || []).filter((item) => item.type === "Medicamento/CID");
    // Um medicamento aparece uma vez por CID na fonte: agrupa para mostrar medicamentos distintos com seus códigos.
    const medicines = new Map();
    for (const item of related) {
      const name = (item.title || "Medicamento sem título").trim();
      if (!medicines.has(name)) medicines.set(name, { id: item.id, name, codes: [] });
      const code = item.detail?.match(/Código da CID-10:\s*([^·]+)/i)?.[1]?.trim();
      if (code && !medicines.get(name).codes.includes(code)) medicines.get(name).codes.push(code);
    }
    const codes = new Set([...medicines.values()].flatMap((medicine) => medicine.codes));
    const ordinance = record.detail?.match(/portaria_e_data:\s*([^|]+)/i)?.[1]?.trim() || "";
    return {
      record, medicines: [...medicines.values()], codes, ordinance,
      key: normalize([record.title, ordinance, ...medicines.keys(), ...codes, ...related.map((item) => item.detail)].join(" "))
    };
  });
  return protocolDirectory.entries;
}

function renderProtocolDirectory() {
  const panel = $("#protocol-directory");
  const visible = state.view === "protocolos" && !state.query && !state.type && !state.year && !state.detailId;
  panel.hidden = !visible;
  if (!visible) return;

  const query = normalize($("#protocol-directory-search").value);
  const words = query.split(/\s+/).filter(Boolean);
  const entries = protocolEntries();
  const sort = $("#protocol-directory-sort").value;
  const matches = entries.filter(({ key }) => words.every((word) => key.includes(word)))
    .sort(sort === "medicamentos"
      ? (a, b) => b.medicines.length - a.medicines.length || a.record.title.localeCompare(b.record.title, "pt-BR")
      : (a, b) => a.record.title.localeCompare(b.record.title, "pt-BR"));
  const shown = matches.slice(0, protocolDirectory.shown);
  const list = $("#protocol-directory-results");
  list.replaceChildren();
  for (const entry of shown) list.append(protocolCard(entry, words));
  $("#protocol-directory-status").textContent = matches.length
    ? (query ? matches.length + (matches.length === 1 ? " PCDT encontrado" : " PCDT encontrados") : entries.length + " PCDT no catálogo local")
      + (shown.length < matches.length ? " · exibindo " + shown.length : "") + "."
    : "Nenhum PCDT encontrado. Tente o nome da doença, de um medicamento ou um código CID-10 (ex.: E10).";
  const more = $("#protocol-directory-more");
  more.hidden = shown.length >= matches.length;
  more.textContent = "Mostrar mais " + Math.min(12, matches.length - shown.length) + " protocolos";
}

function protocolCard({ record, medicines, codes, ordinance }, words) {
  const card = document.createElement("article");
  card.className = "protocol-directory-card";
  const heading = document.createElement("h4");
  const protocolLink = document.createElement("a");
  protocolLink.href = "#registro=" + encodeURIComponent(record.id);
  protocolLink.textContent = record.title || "PCDT sem título";
  heading.append(protocolLink);
  const summary = document.createElement("p");
  summary.className = "protocol-directory-summary";
  summary.textContent = medicines.length
    ? medicines.length + (medicines.length === 1 ? " medicamento" : " medicamentos") + " · " + codes.size + (codes.size === 1 ? " código CID-10" : " códigos CID-10")
    : "Sem medicamentos por CID associados no catálogo";
  card.append(heading, summary);
  if (ordinance) {
    const p = document.createElement("p");
    p.className = "protocol-ordinance";
    p.textContent = ordinance;
    card.append(p);
  }
  if (medicines.length) {
    // Com busca, os medicamentos que correspondem ao termo (nome ou CID) vêm primeiro.
    const matchesWords = (medicine) => words.length && words.every((word) => normalize(medicine.name + " " + medicine.codes.join(" ")).includes(word));
    const ordered = [...medicines].sort((a, b) => Number(matchesWords(b)) - Number(matchesWords(a)));
    const headingRelated = document.createElement("h5");
    headingRelated.textContent = ordered.some(matchesWords) ? "Medicamentos que correspondem à busca" : "Alguns medicamentos";
    const relatedList = document.createElement("ul");
    relatedList.className = "protocol-related-preview";
    for (const medicine of ordered.slice(0, 3)) {
      const listItem = document.createElement("li");
      const medicationLink = document.createElement("a");
      medicationLink.href = "#registro=" + encodeURIComponent(medicine.id);
      medicationLink.textContent = medicine.name;
      listItem.append(medicationLink);
      if (medicine.codes.length) {
        const badge = document.createElement("span");
        badge.className = "cid-badge";
        badge.textContent = "CID-10 " + medicine.codes.slice(0, 3).join(", ") + (medicine.codes.length > 3 ? " +" + (medicine.codes.length - 3) : "");
        listItem.append(badge);
      }
      relatedList.append(listItem);
    }
    card.append(headingRelated, relatedList);
  }
  const actions = document.createElement("div");
  actions.className = "actions";
  const open = document.createElement("a");
  open.className = "btn primary";
  open.href = protocolLink.href;
  open.textContent = "Ver protocolo e documentos";
  open.setAttribute("aria-label", "Ver protocolo e documentos: " + (record.title || "PCDT"));
  actions.append(open);
  card.append(actions);
  return card;
}

function recommendationField(record, field) {
  const patterns = {
    "RECOMENDAÇÃO DA CONITEC FINAL": /(?:^|[·|])\s*RECOMENDAÇÃO DA CONITEC FINAL:\s*([^·|]+)/i,
    "DECISÃO DO MS": /(?:^|[·|])\s*DECISÃO DO MS:\s*([^·|]+)/i,
    "TIPO": /(?:^|[·|])\s*TIPO:\s*([^·|]+)/i
  };
  return record.detail?.match(patterns[field])?.[1]?.trim() || "";
}

function renderRecommendationFilters() {
  const panel = $("#recommendation-filters");
  const visible = state.view === "recomendacoes" && !state.detailId;
  panel.hidden = !visible;
  if (!visible) return;
  const records = state.data.records.filter((record) => record.type === "Recomendação");
  const groups = [
    ["RECOMENDAÇÃO DA CONITEC FINAL", "#recommendation-final-options", state.recommendationDecision, "recommendationDecision"],
    ["DECISÃO DO MS", "#recommendation-ms-options", state.recommendationMS, "recommendationMs"],
    ["TIPO", "#recommendation-type-options", state.recommendationType, "recommendationType"]
  ];
  for (const [field, selector, selected, dataKey] of groups) {
    const container = $(selector); container.replaceChildren();
    const counts = new Map();
    for (const record of records) {
      const value = recommendationField(record, field);
      if (!value) continue;
      const key = normalize(value);
      const current = counts.get(key) || { label: value, count: 0 };
      current.count += 1;
      counts.set(key, current);
    }
    const total = [...counts.values()].reduce((sum, item) => sum + item.count, 0);
    const addButton = (label, count, value) => {
      const button = document.createElement("button");
      button.type = "button"; button.className = "recommendation-filter";
      button.dataset[dataKey] = value;
      button.setAttribute("aria-pressed", String(normalize(selected) === normalize(value)));
      const text = document.createElement("span"); text.textContent = label;
      const amount = document.createElement("strong"); amount.textContent = Number(count).toLocaleString("pt-BR");
      button.append(text, amount); container.append(button);
    };
    addButton("Todas", total, "");
    for (const item of [...counts.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "pt-BR"))) {
      addButton(item.label, item.count, item.label);
    }
  }
}

function brDateValue(value) {
  const match = String(value || "").match(/(\d{2})\/(\d{2})\/(\d{4})/);
  return match ? match[3] + match[2] + match[1] : "";
}

function newsExcerpt(record) {
  const text = String(record.detail || record.searchText || "").replace(/\s+/g, " ").trim();
  if (text.length <= 220) return text;
  return text.slice(0, 220).replace(/\s+\S*$/, "") + "…";
}

function newsTile(record) {
  const item = document.createElement("li");
  item.className = "technology-tile news-tile";
  const imageUrl = safeLink(record.imagePath);
  if (imageUrl) {
    const figure = document.createElement("figure"); figure.className = "news-image";
    const image = document.createElement("img"); image.src = imageUrl; image.alt = record.imageAlt || ""; image.loading = "lazy"; image.decoding = "async";
    figure.append(image); item.append(figure);
  }
  const meta = document.createElement("p");
  meta.className = "news-date";
  if (record.date) {
    const time = document.createElement("time");
    const iso = brDateValue(record.date);
    if (iso) time.dateTime = iso.slice(0, 4) + "-" + iso.slice(4, 6) + "-" + iso.slice(6, 8);
    time.textContent = record.date;
    meta.append(time);
  } else meta.textContent = record.year || "";
  const heading = document.createElement("h3");
  const link = document.createElement("a");
  link.href = "#registro=" + encodeURIComponent(record.id);
  link.textContent = record.title || "Notícia sem título";
  heading.append(link);
  item.append(meta, heading);
  const excerpt = newsExcerpt(record);
  if (excerpt) { const p = document.createElement("p"); p.className = "technology-indication"; p.textContent = excerpt; item.append(p); }
  const actions = document.createElement("div"); actions.className = "actions";
  const read = document.createElement("a"); read.className = "btn primary"; read.href = link.href; read.textContent = "Ler notícia";
  read.setAttribute("aria-label", "Ler notícia: " + link.textContent);
  actions.append(read);
  const source = safeLink(record.sourceUrl);
  if (source) {
    const a = document.createElement("a"); a.className = "btn"; a.href = source; a.target = "_blank"; a.rel = "noopener noreferrer";
    a.textContent = "Fonte oficial"; a.setAttribute("aria-label", "Fonte oficial de " + link.textContent + " (abre em nova aba)");
    actions.append(a);
  }
  item.append(actions);
  return item;
}

// Seção do portal de onde o arquivo foi capturado, deduzida da pasta da cópia local ou do endereço oficial.
const documentOriginFolders = {
  "consultas-encerradas": "Consultas públicas", "consultas-vigentes": "Consultas públicas", pcdt: "Protocolos (PCDT)",
  "participacao-social": "Participação social", "centrais-de-conteudo": "Centrais de conteúdo", monitoramento: "Monitoramento", noticias: "Notícias",
};
function documentOrigin(record) {
  for (const path of [record.localPath, ...(record.documents || []).map((doc) => doc.localPath)]) {
    const folder = String(path || "").match(/fontes\/([^/]+)\//)?.[1];
    if (folder && documentOriginFolders[folder]) return documentOriginFolders[folder];
  }
  return /\/midias\/consultas\//.test(record.sourceUrl || "") ? "Consultas públicas" : "";
}

function documentTile(record) {
  const item = document.createElement("li");
  item.className = "technology-tile document-tile";
  const rawTitle = String(record.title || "").trim();
  const titleIsDate = /^\d{2}\/\d{2}\/\d{4}$/.test(rawTitle);
  const title = (titleIsDate && record.detail) ? record.detail : (rawTitle || "Documento sem título");
  const shortTitle = title.length > 90 ? title.slice(0, 90).replace(/\s+\S*$/, "") + "…" : title;
  const badges = document.createElement("div"); badges.className = "badges";
  const typeLabel = { "Documento PCDT": "PCDT", "Documento ATS": "ATS" }[record.type] || record.type;
  const local = hasLocalDocument(record);
  const formats = documentFormats(record).filter((format) => format !== "Texto" && format !== "Formato não identificado");
  for (const [text, style] of [[typeLabel, "info"], [formats[0] && formats[0] !== typeLabel ? formats[0] : "", "theme-soft"], [record.date || record.year || "", "theme-soft"], [local ? "Cópia local" : "Só na fonte oficial", local ? "open" : "theme"]]) {
    if (!text) continue;
    const span = document.createElement("span"); span.className = "badge " + style; span.textContent = text; badges.append(span);
  }
  const heading = document.createElement("h3");
  const link = document.createElement("a");
  link.href = "#registro=" + encodeURIComponent(record.id);
  link.textContent = title;
  heading.append(link);
  item.append(badges, heading);
  const detail = titleIsDate ? "" : String(record.detail || "").replace(/^Área:\s*\S+$/i, "");
  if (detail && detail !== title) { const p = document.createElement("p"); p.className = "technology-indication"; p.textContent = detail; item.append(p); }
  const origin = record.area || documentOrigin(record);
  if (origin) { const p = document.createElement("p"); p.className = "technology-link-note"; p.textContent = "Encontrado em: " + origin; item.append(p); }
  const actions = document.createElement("div"); actions.className = "actions";
  const seen = new Set();
  const files = [...(record.documents || []), record.localPath ? { localPath: record.localPath, label: "" } : null].filter(Boolean);
  // Os rótulos da captura nem sempre batem com o arquivo: o rótulo vem da extensão do arquivo local.
  for (const doc of files) {
    if (!doc.localPath || seen.has(doc.localPath) || actions.children.length >= 2) continue;
    const href = safeLink(doc.localPath);
    if (!href) continue;
    seen.add(doc.localPath);
    const isText = /\.txt$/i.test(doc.localPath);
    const label = isText ? (/OCR/i.test(doc.label || "") ? "Texto (OCR)" : "Ler texto") : "Abrir " + (formats[0] && formats[0] !== "Página HTML" ? formats[0] : "arquivo");
    const a = document.createElement("a"); a.className = "btn"; a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer";
    a.textContent = label; a.setAttribute("aria-label", label + ": " + shortTitle + " (cópia local, abre em nova aba)");
    actions.append(a);
  }
  const source = safeLink(record.sourceUrl);
  if (source) {
    const a = document.createElement("a"); a.className = "btn"; a.href = source; a.target = "_blank"; a.rel = "noopener noreferrer";
    a.textContent = record.type === "Vídeo" ? "Assistir" : "Fonte oficial";
    a.setAttribute("aria-label", a.textContent + ": " + shortTitle + " (abre em nova aba)");
    actions.append(a);
  }
  const ficha = document.createElement("a"); ficha.className = actions.children.length ? "btn" : "btn primary"; ficha.href = link.href;
  ficha.textContent = "Ficha"; ficha.setAttribute("aria-label", "Ficha: " + shortTitle);
  actions.append(ficha);
  item.append(actions);
  return item;
}

function meetingTile(record) {
  const item = document.createElement("li");
  item.className = "technology-tile meeting-tile";
  const badges = document.createElement("div");
  badges.className = "badges";
  const yearPage = /^\d{4}$/.test(String(record.title || "").trim());
  const live = /conitec-em-tempo-real/i.test(record.sourceUrl || "");
  const kind = yearPage ? ["Pautas e atas do ano", "theme-soft"] : live ? ["Conitec em tempo real", "theme"]
    : /extraordin/i.test(record.title) ? ["Extraordinária", "theme"] : /ordin/i.test(record.title) ? ["Ordinária", "info"] : ["Reunião", "info"];
  for (const [text, style] of [kind, [yearPage ? "" : record.year, "theme-soft"]]) {
    if (!text) continue;
    const span = document.createElement("span"); span.className = "badge " + style; span.textContent = text; badges.append(span);
  }
  const heading = document.createElement("h3");
  const link = document.createElement("a");
  link.href = "#registro=" + encodeURIComponent(record.id);
  link.textContent = yearPage ? "Pautas e atas de " + record.title.trim() : String(record.title || "Reunião").replace(/REUNIÃO DA CONITEC/, "Reunião da Conitec");
  heading.append(link);
  item.append(badges, heading);
  const agenda = String(record.detail || "").replace(/^Agenda:\s*/i, "");
  if (/^Agenda:/i.test(record.detail || "")) {
    const list = document.createElement("ul");
    list.className = "meeting-agenda";
    for (const session of agenda.split(/;\s*/).filter(Boolean).slice(0, 4)) {
      const li = document.createElement("li"); li.textContent = session.replace(/\s·\s/g, " · ").replace(/([a-zà-ú])(?=[A-Z])/g, "$1, ").replace(/([A-Z]{2,})(?=[A-Z][a-zà-ú])/g, "$1, "); list.append(li);
    }
    item.append(list);
  } else if (record.detail) {
    const p = document.createElement("p"); p.className = "technology-indication"; p.textContent = record.detail; item.append(p);
  }
  const materials = (record.documents || []).filter((doc) => /^(Pauta|Ata|Grava)/i.test(doc.label || "") && safeLink(doc.localPath || doc.url));
  const actions = document.createElement("div");
  actions.className = "actions";
  // Um botão por tipo de material; com mais de um arquivo, abre a lista num diálogo.
  for (const [kindName, plural, pattern] of [["Pauta", "Pautas", /^Pauta/i], ["Ata", "Atas", /^Ata/i], ["Gravação", "Gravações", /^Grava/i]]) {
    const docs = materials.filter((doc) => pattern.test(doc.label));
    if (!docs.length) continue;
    if (docs.length === 1) {
      const a = document.createElement("a");
      a.className = "btn";
      a.href = safeLink(docs[0].localPath || docs[0].url);
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = kindName;
      a.setAttribute("aria-label", docs[0].label + " da " + link.textContent + " (abre em nova aba)");
      actions.append(a);
    } else {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "btn";
      button.textContent = plural + " (" + docs.length + ")";
      button.setAttribute("aria-label", plural + " da " + link.textContent + ": " + docs.length + " arquivos");
      button.onclick = () => showMaterialsDialog(plural + " da " + link.textContent, docs);
      actions.append(button);
    }
  }
  const detail = document.createElement("a"); detail.className = materials.length ? "btn" : "btn primary"; detail.href = link.href;
  detail.textContent = "Ver ficha"; detail.setAttribute("aria-label", "Ver ficha da " + link.textContent);
  actions.append(detail);
  item.append(actions);
  // Pessoas surdas: diz onde estão as legendas e que a ata é a alternativa escrita da gravação.
  if (materials.some((doc) => /^Grava/i.test(doc.label))) {
    const note = document.createElement("p"); note.className = "media-access-note";
    const hasAta = materials.some((doc) => /^Ata/i.test(doc.label));
    note.textContent = "Gravação no YouTube: ligue as legendas no botão CC, quando o vídeo oferecer. " + (hasAta ? "A ata traz por escrito o que foi discutido e decidido." : "Esta reunião não tem ata nesta captura.");
    item.append(note);
  }
  return item;
}

function showMaterialsDialog(title, docs) {
  $("#consultation-dialog-title").textContent = title;
  $("#consultation-dialog-topic").textContent = docs.length + " arquivos. Cópias locais abrem nesta versão; os demais, na fonte oficial.";
  const body = $("#consultation-dialog-body");
  const list = document.createElement("ul");
  list.className = "detail-documents";
  for (const doc of docs) {
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = safeLink(doc.localPath || doc.url);
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = doc.label + (doc.localPath ? "" : " (fonte oficial)");
    li.append(a);
    list.append(li);
  }
  body.replaceChildren(list);
  $("#consultation-dialog").showModal();
}

function recordHasMeetingMaterial(record, material) {
  if (!material) return true;
  return (record.documents || []).some((document) => normalize(document.label).includes(material));
}

function renderMeetingMaterialFilters() {
  const panel = $("#meeting-material-filters");
  const visible = state.view === "reunioes" && !state.detailId;
  panel.hidden = !visible;
  if (!visible) return;
  const meetings = state.data.records.filter((record) => record.type === "Reunião");
  const options = $("#meeting-material-options");
  options.replaceChildren();
  const categories = [
    ["Todas as reuniões", ""],
    ["Com pauta", "pauta"],
    ["Com ata", "ata"],
    ["Com gravação", "gravacao"]
  ];
  for (const [label, value] of categories) {
    const count = value ? meetings.filter((record) => recordHasMeetingMaterial(record, value)).length : meetings.length;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "meeting-material-filter";
    button.dataset.meetingMaterial = value;
    button.setAttribute("aria-pressed", String(state.meetingMaterial === value));
    const name = document.createElement("span"); name.textContent = label;
    const amount = document.createElement("strong"); amount.textContent = count.toLocaleString("pt-BR");
    button.append(name, amount); options.append(button);
  }
}

// Catálogo: porta de entrada que leva cada parte do acervo à página feita para ela.
const catalogGuideEntries = [
  ["tecnologias", "Tecnologias demandadas", "Pedidos de avaliação, com situação e decisão."],
  ["consultas", "Consultas públicas", "Consultas encerradas, com relatório e contribuições."],
  ["recomendacoes", "Recomendações", "Relatórios de recomendação e decisão do Ministério."],
  ["protocolos", "Protocolos e diretrizes", "PCDT, diretrizes, protocolos de uso e medicamentos por CID."],
  ["documentos", "Documentos", "Relatórios, PDFs, vídeos e imagens coletados."],
  ["ats", "Avaliação de tecnologias (ATS)", "Estudos, perguntas e respostas e links da área."],
  ["noticias", "Notícias", "Notícias publicadas no portal, da mais recente à mais antiga."],
  ["reunioes", "Reuniões", "Pautas, atas e gravações por reunião."],
  ["institucional", "Institucional", "O que é a Conitec, canais e legislação."]
];

function renderCatalogGuide() {
  const panel = $("#catalog-guide");
  const visible = state.view === "catalogo" && !state.query && !state.detailId;
  panel.hidden = !visible;
  if (!visible || panel.dataset.ready === "1") return;
  const counts = new Map();
  for (const record of state.data.records) counts.set(record.type, (counts.get(record.type) || 0) + 1);
  const list = $("#catalog-guide-list"); list.replaceChildren();
  for (const [view, label, text] of catalogGuideEntries) {
    const total = (viewTypes[view] || []).reduce((sum, type) => sum + (counts.get(type) || 0), 0);
    const li = document.createElement("li");
    const button = document.createElement("button"); button.type = "button"; button.className = "catalog-guide-item";
    const name = document.createElement("strong"); name.textContent = label;
    const count = document.createElement("span"); count.className = "catalog-guide-count"; count.textContent = total.toLocaleString("pt-BR") + " registros";
    const desc = document.createElement("span"); desc.className = "catalog-guide-text"; desc.textContent = text;
    button.append(name, count, desc);
    button.onclick = () => setView(view);
    li.append(button); list.append(li);
  }
  $("#catalog-guide-note").textContent = `${state.data.records.length.toLocaleString("pt-BR")} registros no acervo local. Escolha uma parte do acervo ou use a busca para encontrar algo específico na lista completa abaixo.`;
  panel.dataset.ready = "1";
}

// Página Institucional: o que a Conitec faz, canais e legislação, a partir das páginas oficiais capturadas.
const LEGISLATION_GROUPS = [["Lei", "Leis"], ["Decreto", "Decretos"], ["Portaria", "Portarias"], ["Portaria antiga CITEC", "Portarias da antiga CITEC (2006 a 2008)"]];

function institutionalExternal(url, label) {
  const link = document.createElement("a");
  link.href = url; link.target = "_blank"; link.rel = "noopener noreferrer"; link.textContent = label;
  const note = document.createElement("span"); note.className = "visually-hidden"; note.textContent = " (abre em nova aba)";
  link.append(note); return link;
}

function institutionalButton(label, view) {
  const button = document.createElement("button"); button.type = "button"; button.className = "btn"; button.textContent = label;
  button.onclick = () => setView(view); return button;
}

function renderInstitutionalDirectory() {
  const panel = $("#institutional-directory");
  const visible = state.view === "institucional" && !state.query && !state.detailId;
  panel.hidden = !visible;
  if (!visible || panel.dataset.ready === "1") return;
  const byTitle = (title) => state.data.records.find((record) => record.title === title);
  const recordLink = (record, label) => {
    const link = document.createElement("a"); link.href = "#registro=" + encodeURIComponent(record.id); link.textContent = label; return link;
  };

  // Canais e temas: cada cartão diz o que existe na página oficial capturada.
  const cards = $("#institutional-cards"); cards.replaceChildren();
  const cardData = [
    { title: "Fale com a Conitec", record: "Fale Conosco",
      text: "O Fale Conosco da Conitec funciona pelo Fala.BR, a plataforma de ouvidoria e acesso à informação do governo federal. É preciso fazer cadastro para enviar dúvidas.",
      extra: () => institutionalExternal("https://falabr.cgu.gov.br/", "Abrir o Fala.BR") },
    { title: "Judicialização", record: "Judicialização",
      text: "Reúne, para o sistema de justiça, os critérios do STF para fornecimento de medicamento fora das listas do SUS e as condições para a Conitec avaliar uma tecnologia (pedido, registro na Anvisa, preço na CMED e evidência).",
      extra: () => institutionalButton("Ver tecnologias demandadas", "tecnologias") },
    { title: "Sociedade civil na Conitec", record: "Organização da Sociedade Civil",
      text: "Seleção de organizações da sociedade civil para cadeiras na Conitec, prevista na Lei nº 15.120/2025, com orientações, resultados e encontros.",
      extra: () => institutionalButton("Ver formas de participar", "participacao") },
    { title: "Reuniões dos comitês", record: "Reuniões da Conitec",
      text: "As reuniões são gravadas e publicadas em até cinco dias úteis. Pautas, atas e gravações estão organizadas por reunião nesta versão.",
      extra: () => institutionalButton("Ver reuniões", "reunioes") },
    { title: "Agenda da Conitec", record: "Agenda da Conitec",
      text: "Na captura de 11/12/2026 a agenda oficial não mostrava eventos para dezembro de 2026. Confira a versão atual na fonte oficial." }
  ];
  for (const item of cardData) {
    const record = byTitle(item.record);
    const card = document.createElement("article"); card.className = "transparency-card";
    const heading = document.createElement("h4"); heading.textContent = item.title;
    const text = document.createElement("p"); text.textContent = item.text;
    const actions = document.createElement("div"); actions.className = "transparency-card-actions";
    if (item.extra) actions.append(item.extra());
    const source = safeLink(record?.sourceUrl || "");
    if (source) actions.append(institutionalExternal(source, "Fonte oficial"));
    if (record) actions.append(recordLink(record, "Ver ficha"));
    card.append(heading, text, actions); cards.append(card);
  }
  const about = byTitle("Conheça a Conitec");
  const aboutActions = $("#institutional-about-actions"); aboutActions.replaceChildren();
  aboutActions.append(institutionalButton("Ver as etapas do fluxo", "fluxo"));
  if (about) {
    aboutActions.append(recordLink(about, "Ler o texto completo da página"));
    const source = safeLink(about.sourceUrl || "");
    if (source) aboutActions.append(institutionalExternal(source, "Fonte oficial"));
  }

  // Legislação: agrupada por tipo de ato, do mais recente ao mais antigo.
  const acts = state.data.records.filter((record) => record.type === "Legislação");
  const kindOf = (record) => (record.detail || "").split(" · ")[0].trim();
  const list = $("#institutional-law-groups"); list.replaceChildren();
  for (const [kind, label] of LEGISLATION_GROUPS) {
    const items = acts.filter((record) => kindOf(record) === kind).sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    if (!items.length) continue;
    const group = document.createElement(kind === "Portaria antiga CITEC" ? "details" : "section");
    group.className = "law-group";
    const heading = document.createElement(kind === "Portaria antiga CITEC" ? "summary" : "h4");
    heading.textContent = `${label} (${items.length})`;
    const ul = document.createElement("ul"); ul.className = "law-list";
    for (const record of items) {
      const li = document.createElement("li");
      const title = document.createElement("p"); title.className = "law-title"; title.textContent = record.title;
      const desc = document.createElement("p"); desc.className = "law-desc";
      desc.textContent = (record.detail || "").split(" · ").slice(1).join(" · ").split(/(?<=\.)\s/)[0] || "Sem descrição na página oficial.";
      const actions = document.createElement("div"); actions.className = "law-actions";
      const local = (record.documents || []).find((doc) => doc.localPath);
      if (local) {
        const link = document.createElement("a"); link.href = safeLink(local.localPath); link.target = "_blank"; link.rel = "noopener";
        link.textContent = "Ler texto"; link.setAttribute("aria-label", "Ler texto de " + record.title + " (cópia local, abre em nova aba)");
        actions.append(link);
      }
      const official = (record.documents || []).find((doc) => /texto oficial/i.test(doc.label || "") && safeLink(doc.url || ""));
      if (official) {
        const link = institutionalExternal(safeLink(official.url), "Texto oficial");
        link.setAttribute("aria-label", "Texto oficial de " + record.title + " (abre em nova aba)"); actions.append(link);
      }
      li.append(title, desc, actions); ul.append(li);
    }
    group.append(heading, ul); list.append(group);
  }
  $("#institutional-law-note").textContent = `${acts.length} atos listados na página oficial de Legislação, capturada em 11/12/2026.`;
  panel.dataset.ready = "1";
}

// Resumo de cada página de Acesso à informação, a partir do que a captura de 11/12/2026 mostrou (fontes/acesso-a-informacao).
const transparencyInfo = {
  "acesso a informacao": { text: "Página de entrada da transparência da Conitec, com links para as seções abaixo." },
  "dados abertos": { text: "Na captura, a página oficial mostrava apenas o título. Nesta versão, as tabelas do painel Conitec em Números podem ser baixadas em CSV.", view: "numeros", label: "Baixar tabelas em CSV" },
  "institucional": { text: "Na captura, a página oficial mostrava apenas o título. A apresentação da Conitec está na página Institucional desta versão.", view: "institucional", label: "Conhecer a Conitec" },
  "auditorias": { text: "Resultado da auditoria da CGU sobre o processo de incorporação de tecnologias no SUS, com foco em medicamentos protocolados entre 2017 e 2019." },
  "participacao social": { text: "Formas de participar das decisões da Conitec: consultas públicas, Perspectiva do Paciente, audiências e enquetes.", view: "participacao", label: "Ver formas de participar" },
};

function renderTransparencyDirectory() {
  const panel = $("#transparency-directory");
  const visible = state.view === "acesso" && !state.query && !state.detailId;
  panel.hidden = !visible;
  if (!visible) return;
  const records = state.data.records.filter((record) => record.type === "Acesso à informação");
  const groups = [
    ["Visão geral e dados abertos", ["acesso a informacao", "dados abertos"]],
    ["Gestão e recursos públicos", ["institucional", "acoes e programas", "auditorias", "convenios e transferencias", "receitas e despesas", "licitacoes e contratos", "servidores"]],
    ["Participação e controle", ["participacao social", "informacoes classificadas", "servico de informacao ao cidadao sic"]]
  ];
  const container = $("#transparency-directory-groups"); container.replaceChildren();
  const recordForTitle = new Map(records.map((record) => [normalize(record.title), record]));
  const makeExternalLink = (url, label) => {
    const link = document.createElement("a");
    link.href = url; link.target = "_blank"; link.rel = "noopener noreferrer";
    link.append(document.createTextNode(label));
    const note = document.createElement("span"); note.className = "visually-hidden"; note.textContent = " (abre em nova aba)";
    link.append(note); return link;
  };
  for (const [headingText, titles] of groups) {
    const section = document.createElement("section"); section.className = "transparency-group";
    const heading = document.createElement("h4"); heading.textContent = headingText;
    const cards = document.createElement("div"); cards.className = "transparency-cards";
    for (const title of titles) {
      const record = recordForTitle.get(title);
      if (!record) continue;
      const card = document.createElement("article"); card.className = "transparency-card";
      const titleLink = document.createElement("a"); titleLink.className = "transparency-card-title";
      titleLink.href = "#registro=" + encodeURIComponent(record.id); titleLink.textContent = record.title;
      const info = transparencyInfo[title] || {};
      const summary = document.createElement("p");
      summary.textContent = info.text || "Na captura de 11/12/2026, a página oficial mostrava apenas o título, sem conteúdo próprio. Confira a versão atual na fonte oficial.";
      const source = safeLink(record.sourceUrl);
      const actions = document.createElement("div"); actions.className = "transparency-card-actions";
      if (info.view) {
        const button = document.createElement("button"); button.type = "button"; button.className = "btn"; button.textContent = info.label;
        button.onclick = () => setView(info.view); actions.append(button);
      }
      if (source) actions.append(makeExternalLink(source, "Fonte oficial"));
      const detail = document.createElement("a"); detail.href = "#registro=" + encodeURIComponent(record.id); detail.textContent = "Ver ficha local"; actions.append(detail);
      card.append(titleLink, summary, actions); cards.append(card);
    }
    section.append(heading, cards); container.append(section);
  }
  const restricted = document.createElement("article"); restricted.className = "transparency-card transparency-card-restricted";
  const restrictedTitle = document.createElement("h5"); restrictedTitle.textContent = "Perguntas Frequentes";
  const status = document.createElement("span"); status.className = "transparency-status"; status.textContent = "Conteúdo restrito na captura";
  const summary = document.createElement("p"); summary.textContent = "A rota oficial apresentou aviso de conteúdo restrito. Nenhum conteúdo foi reproduzido localmente.";
  const sourceActions = document.createElement("div"); sourceActions.className = "transparency-card-actions";
  sourceActions.append(makeExternalLink("https://www.gov.br/conitec/pt-br/acesso-a-informacao/perguntas-frequentes", "Conferir a fonte oficial"));
  restricted.append(restrictedTitle, status, summary, sourceActions); container.append(restricted);
  $("#transparency-directory-note").textContent = `O catálogo local reúne ${records.length} registros nesta seção. Estas fichas são pontos de acesso; consulte a fonte oficial para o conteúdo vigente.`;
}

// Formas de participar: descrição curta, situação observada na captura e ações locais quando existem.
const participationRoutes = [
  { title: "Consultas públicas", local: [["Ver consultas abertas", "vigentes"], ["Todas as consultas", "consultas"]],
    text: "Envie contribuições técnicas ou de opinião sobre tecnologias e protocolos que a Conitec está avaliando.",
    status: (data) => { const open = data.records.filter((record) => record.type === "Consulta vigente").length; return open === 1 ? "1 consulta aberta na captura de 11/12/2026." : open + " consultas abertas na captura de 11/12/2026."; } },
  { title: "Perspectiva do Paciente", record: "perspectiva do paciente", local: [["Ver números da participação", "numeros"]], extra: ["orientacoes perspectiva do paciente", "chamadas publicas encerradas"],
    text: "Pessoas que vivem com a condição de saúde, ou seus cuidadores, se inscrevem nas chamadas públicas e relatam sua experiência na reunião da Conitec.",
    status: () => "Nenhuma chamada aberta na captura de 11/12/2026." },
  { title: "Audiências públicas", record: "audiencias publicas", extra: ["encerradas"],
    text: "Debates abertos sobre temas específicos em avaliação, com participação da sociedade.",
    status: () => "Nenhuma audiência vigente na captura de 11/12/2026. Há 6 documentos de audiências encerradas." },
  { title: "Enquetes", record: "enquetes",
    text: "Coletas de opinião da Conitec sobre propostas específicas.",
    status: () => "Nenhuma enquete vigente na captura de 11/12/2026. Há 49 documentos de enquetes anteriores." },
  { title: "Relatório para a Sociedade", record: "relatorio para a sociedade", reports: true,
    text: "Versões em linguagem simples das avaliações, para quem não é da área técnica.",
    status: () => "515 relatórios listados na página oficial, todos com cópia local." },
  { title: "Direito e Saúde", record: "direito e saude",
    text: "Fichas de perguntas e respostas para apoiar gestores, profissionais de saúde e operadores do direito.",
    status: () => "" },
  { title: "Cadastro para participação social", record: "cadastro para participacao social",
    text: "Página oficial de cadastro para participar das ações da Conitec.",
    status: () => "Na captura, a página mostrava apenas o título; confira na fonte oficial." },
];

function renderParticipationDirectory() {
  const panel = $("#participation-directory");
  const visible = state.view === "participacao" && !state.query && !state.detailId;
  panel.hidden = !visible;
  if (!visible) return;
  const records = state.data.records.filter((record) => record.type === "Participação social");
  const recordForTitle = new Map(records.map((record) => [normalize(record.title), record]));
  const container = $("#participation-directory-groups");
  if (!container.dataset.rendered) {
    container.replaceChildren();
    const list = document.createElement("ul"); list.className = "participation-routes";
    for (const route of participationRoutes) {
      const record = route.record ? recordForTitle.get(route.record) : null;
      const item = document.createElement("li"); item.className = "technology-tile participation-route";
      const heading = document.createElement("h4"); heading.textContent = route.title;
      const text = document.createElement("p"); text.textContent = route.text;
      item.append(heading, text);
      const statusText = route.status(state.data);
      if (statusText) { const status = document.createElement("p"); status.className = "participation-status"; status.textContent = statusText; item.append(status); }
      const actions = document.createElement("div"); actions.className = "actions";
      for (const [label, view] of route.local || []) {
        const button = document.createElement("button"); button.type = "button"; button.className = actions.children.length ? "btn" : "btn primary";
        button.textContent = label; button.onclick = () => setView(view); actions.append(button);
      }
      if (route.reports) {
        const button = document.createElement("button"); button.type = "button"; button.className = "btn primary"; button.textContent = "Buscar relatórios";
        button.onclick = () => { const input = $("#society-reports-search"); input.scrollIntoView({ block: "center" }); input.focus(); };
        actions.append(button);
      }
      for (const key of [route.record, ...(route.extra || [])].filter(Boolean)) {
        const target = recordForTitle.get(key);
        const source = target && safeLink(target.sourceUrl);
        if (!source) continue;
        const label = key === route.record ? "Página oficial" : target.title === "Encerradas" ? "Encerradas" : target.title.replace(/ Perspectiva do Paciente$/, "");
        const a = document.createElement("a"); a.className = "btn"; a.href = source; a.target = "_blank"; a.rel = "noopener noreferrer";
        a.textContent = label; a.setAttribute("aria-label", label + ": " + route.title + " (abre o portal oficial em nova aba)");
        actions.append(a);
      }
      if (record) {
        const ficha = document.createElement("a"); ficha.className = "btn"; ficha.href = "#registro=" + encodeURIComponent(record.id);
        ficha.textContent = "Ficha"; ficha.setAttribute("aria-label", "Ficha local: " + route.title); actions.append(ficha);
      }
      item.append(actions); list.append(item);
    }
    container.append(list);
    container.dataset.rendered = "1";
  }
  $("#participation-directory-note").textContent = "Escolha uma forma de participar. A situação de cada uma é a observada na captura de 11/12/2026; confirme prazos na fonte oficial.";
  renderSocietyReports();
}

// Relatórios para a Sociedade: lista oficial preservada em fontes/participacao-social/documentos-participacao-social.csv.
const societyReports = { entries: null, loading: null, error: "", shown: 10 };

async function loadSocietyReports() {
  if (societyReports.entries || societyReports.loading) return;
  societyReports.loading = fetch(new URL("fontes/participacao-social/documentos-participacao-social.csv", PROJECT_ROOT_URL))
    .then((response) => { if (!response.ok) throw new Error(); return response.text(); })
    .then((text) => {
      const seen = new Set();
      societyReports.entries = parseCsv(text).filter((row) => row.pagina === "relatorio-sociedade" && row.arquivo_local).map((row) => {
        const file = row.arquivo_local.split("/").pop();
        const number = (row.numero || row.titulo).match(/(\d+)\s*$/)?.[1] || row.titulo.match(/n[ºo°]\s*(\d+)/i)?.[1]
          || file.match(/resoc[_-]?(\d+)/i)?.[1] || file.match(/ndeg-(\d+)/i)?.[1] || row.titulo.match(/^\d{8}\s+(\d+)\s/)?.[1] || "";
        let name = row.tecnologia.replace(/\.$/, "").trim();
        let fromFile = false;
        if (!name) {
          name = file.replace(/-[0-9a-f]{12}(\.pdf)?$/i, "").replace(/\.pdf.*$/i, "").replace(/^cp-\d+_/, "").replace(/^\d{8}[_-]?/, "")
            .replace(/relatorio-para-a-sociedade(-com-decisao-final)?/i, "").replace(/resoc[_-]?\d*/ig, "").replace(/ndeg-\d+/i, "")
            .replace(/^[_-]*\d+[_-]+/, "").replace(/[_-]+/g, " ").trim();
          fromFile = Boolean(name);
        }
        const dateMatch = file.match(/(?:^|_)(20\d{2})(\d{2})(\d{2})/) || row.titulo.match(/^(20\d{2})(\d{2})(\d{2})/);
        return { number, name, fromFile, indication: row.indicacao, date: dateMatch ? dateMatch[3] + "/" + dateMatch[2] + "/" + dateMatch[1] : "",
          href: new URL("fontes/participacao-social/" + row.arquivo_local, PROJECT_ROOT_URL).href, source: safeLink(row.url_origem),
          key: normalize([number, name, row.indicacao, row.titulo].join(" ")) };
      }).filter((entry) => { const id = entry.href; if (seen.has(id)) return false; seen.add(id); return true; })
        .sort((a, b) => Number(b.number || 0) - Number(a.number || 0));
    })
    .catch(() => { societyReports.error = "Não foi possível abrir a lista de relatórios desta captura."; })
    .finally(() => { societyReports.loading = null; renderSocietyReports(); });
}

function renderSocietyReports() {
  const list = $("#society-reports-list"); const status = $("#society-reports-status"); const more = $("#society-reports-more");
  if (!list) return;
  if (!societyReports.entries) {
    status.textContent = societyReports.error || "Carregando relatórios…";
    if (!societyReports.error) loadSocietyReports();
    return;
  }
  const words = normalize($("#society-reports-search").value).split(/\s+/).filter(Boolean);
  const matches = societyReports.entries.filter((entry) => words.every((word) => entry.key.includes(word)));
  list.replaceChildren();
  for (const entry of matches.slice(0, societyReports.shown)) {
    const li = document.createElement("li");
    const title = document.createElement("p"); title.className = "society-report-title";
    title.textContent = (entry.number ? "Nº " + entry.number + " · " : "") + (entry.name || "Relatório sem nome na lista oficial");
    li.append(title);
    const meta = [entry.date, entry.fromFile ? "nome tirado do arquivo; confira no PDF" : ""].filter(Boolean).join(" · ");
    if (meta) { const p = document.createElement("p"); p.className = "society-report-meta"; p.textContent = meta; li.append(p); }
    if (entry.indication) { const p = document.createElement("p"); p.className = "society-report-indication"; p.textContent = entry.indication; li.append(p); }
    const actions = document.createElement("div"); actions.className = "actions";
    const label = "Relatório" + (entry.number ? " nº " + entry.number : "") + (entry.name ? ", " + entry.name : "");
    const open = document.createElement("a"); open.className = "btn"; open.href = entry.href; open.target = "_blank"; open.rel = "noopener noreferrer";
    open.textContent = "Abrir PDF"; open.setAttribute("aria-label", "Abrir PDF do " + label + " (cópia local, nova aba)"); actions.append(open);
    if (entry.source) {
      const src = document.createElement("a"); src.className = "btn"; src.href = entry.source; src.target = "_blank"; src.rel = "noopener noreferrer";
      src.textContent = "Fonte oficial"; src.setAttribute("aria-label", "Fonte oficial do " + label + " (nova aba)"); actions.append(src);
    }
    li.append(actions); list.append(li);
  }
  status.textContent = matches.length ? (words.length ? (matches.length === 1 ? "1 relatório encontrado." : matches.length + " relatórios encontrados.") : matches.length + " relatórios, do mais recente para o mais antigo.") + " Mostrando " + Math.min(matches.length, societyReports.shown) + "."
    : "Nenhum relatório encontrado. Tente o nome do medicamento ou o número do relatório.";
  more.hidden = matches.length <= societyReports.shown;
}

// Destinos do hub de ATS agrupados por finalidade, com descrição curta e a visão local correspondente.
const atsGroups = [
  ["Decisões e recomendações", [
    [/^Recomendações da Conitec$/i, "recomendacoes", "Todas as recomendações finais da Conitec e as decisões do Ministério da Saúde."],
    [/por ano/i, "recomendacoes", "Recomendações organizadas pelo ano da decisão."],
    [/ordem alfab/i, "recomendacoes", "Recomendações listadas de A a Z pelo nome da tecnologia."],
    [/Recomendation Reports/i, "recomendacoes", "Relatórios de recomendação publicados em inglês."],
    [/Relatório para a Sociedade/i, "documentos", "Versões em linguagem simples dos relatórios de avaliação."],
    [/Tecnologias demandadas/i, "tecnologias", "Pedidos de incorporação, exclusão ou ampliação e sua situação."]]],
  ["Protocolos clínicos", [
    [/^Protocolos Cl/i, "protocolos", "PCDT vigentes, com medicamentos e códigos CID-10."],
    [/PCDT em elabora/i, "protocolos", "Protocolos em construção ou atualização."],
    [/Rename/i, "protocolos", "Relação Nacional de Medicamentos Essenciais."]]],
  ["Monitoramento", [
    [/Monitoramento de Tecnologias/i, "monitoramento", "Horizonte tecnológico: alertas e informes sobre tecnologias novas."],
    [/CEAF/i, "monitoramento", "Uso de medicamentos do Componente Especializado da Assistência Farmacêutica."]]],
  ["Métodos e orientações", [
    [/Diretrizes Metodol/i, "documentos", "Guias de método para estudos de avaliação de tecnologias."],
    [/Tipos de estudos/i, "submissao", "Que estudos a Conitec aceita em cada tipo de pedido."],
    [/Perguntas e Respostas/i, "ats", "Respostas curtas sobre tecnologias avaliadas. Pesquise acima."],
    [/Direito e Sa/i, "institucional", "Informações para o sistema de Justiça sobre tecnologias avaliadas."]]]
];

function renderAtsDirectory() {
  const panel = $("#ats-directory");
  const visible = state.view === "ats" && !state.query && !state.detailId;
  panel.hidden = !visible;
  if (!visible) return;
  renderAtsFaq();
  const hub = state.data.records.find((record) => record.type === "Área temática" && normalize(record.title) === "avaliacao de tecnologias em saude");
  const cards = $("#ats-directory-cards"); cards.replaceChildren();
  if (!hub) {
    $("#ats-directory-note").textContent = "O hub não foi encontrado no índice local. Consulte o catálogo integrado ou a fonte oficial.";
    return;
  }
  const localPages = new Map(state.data.records
    .filter((record) => record.type === "Página ATS" && record.sourceUrl)
    .map((record) => [record.sourceUrl, record]));
  const destinations = (hub.documents || []).filter((item) =>
    localPages.has(item.url) && !/^Ler texto extraído\b/i.test(item.label || ""));
  const used = new Set();
  const makeCard = (item, view, description) => {
    const label = item.label || "Conteúdo de avaliação";
    const card = document.createElement("article"); card.className = "ats-card";
    const heading = document.createElement("h5"); heading.textContent = label;
    card.append(heading);
    if (description) { const p = document.createElement("p"); p.textContent = description; card.append(p); }
    const actions = document.createElement("div"); actions.className = "actions";
    if (view && view !== "ats") {
      const local = document.createElement("button"); local.type = "button"; local.className = "btn primary ats-local-search";
      local.dataset.atsView = view;
      local.textContent = "Abrir no site";
      local.setAttribute("aria-label", "Abrir " + label + " no site");
      actions.append(local);
    }
    const localRecord = localPages.get(item.url);
    if (localRecord) {
      const localDetail = document.createElement("a"); localDetail.className = "btn";
      localDetail.href = "#registro=" + encodeURIComponent(localRecord.id);
      localDetail.textContent = "Ficha";
      localDetail.setAttribute("aria-label", "Ficha local de " + label);
      actions.append(localDetail);
    }
    const source = safeLink(item.url);
    if (source) {
      const official = document.createElement("a"); official.className = "btn"; official.href = source; official.target = "_blank"; official.rel = "noopener noreferrer";
      official.textContent = "Fonte oficial";
      official.setAttribute("aria-label", "Fonte oficial de " + label + " (abre em nova aba)");
      actions.append(official);
    }
    card.append(actions);
    return card;
  };
  for (const [groupName, rules] of atsGroups) {
    const items = [];
    for (const [pattern, view, description] of rules) {
      const item = destinations.find((candidate) => !used.has(candidate) && pattern.test(candidate.label || ""));
      if (item) { used.add(item); items.push(makeCard(item, view, description)); }
    }
    if (!items.length) continue;
    const group = document.createElement("section"); group.className = "ats-group";
    const title = document.createElement("h4"); title.textContent = groupName;
    const grid = document.createElement("div"); grid.className = "ats-directory-cards";
    grid.append(...items); group.append(title, grid); cards.append(group);
  }
  const rest = destinations.filter((item) => !used.has(item));
  if (rest.length) {
    const group = document.createElement("section"); group.className = "ats-group";
    const title = document.createElement("h4"); title.textContent = "Outros conteúdos";
    const grid = document.createElement("div"); grid.className = "ats-directory-cards";
    grid.append(...rest.map((item) => makeCard(item, "catalogo", ""))); group.append(title, grid); cards.append(group);
  }
  $("#ats-directory-note").textContent = `${destinations.length} áreas observadas em ${hub.dataVintage || "2026"}. Os botões "Abrir no site" levam à área correspondente desta versão; "Fonte oficial" abre o portal em nova aba.`;
}

function renderAtsFaq() {
  const all = state.data.records.filter((record) => record.type === "Pergunta e resposta ATS");
  const words = normalize($("#ats-faq-search").value).split(" ").filter(Boolean);
  const matches = words.length ? all.filter((record) => words.every((word) => normalize(record.title).includes(word))) : [];
  const list = $("#ats-faq-results"); list.replaceChildren();
  for (const record of matches.slice(0, 8)) {
    const li = document.createElement("li");
    const link = document.createElement("a");
    link.href = "#registro=" + encodeURIComponent(record.id);
    const [name, when] = String(record.title || "").split("::").map((part) => part.trim());
    link.textContent = name || "Pergunta e resposta";
    li.append(link);
    if (when) { const span = document.createElement("span"); span.className = "ats-faq-date"; span.textContent = when; li.append(span); }
    list.append(li);
  }
  $("#ats-faq-status").textContent = !words.length
    ? all.length.toLocaleString("pt-BR") + " tecnologias com perguntas e respostas. Digite o nome de um medicamento ou de uma doença."
    : matches.length ? matches.length + (matches.length === 1 ? " resultado" : " resultados") + (matches.length > 8 ? "; mostrando 8. Refine a busca." : ".")
    : "Nenhuma pergunta e resposta encontrada para esse termo.";
}

// Transcrição literal do texto de cada cartão oficial do glossário (lida das imagens em 13/12/2026, com o aval do Luis).
// A imagem continua sem alteração; a transcrição existe para leitor de tela, ampliação e busca no navegador.
const GLOSSARY_TRANSCRIPTS = {
  1: { term: "Tecnologias em saúde", parts: [["p", "Medicamentos, produtos e procedimentos utilizados para atenção e os cuidados com a saúde da população."], ["p", "A Conitec é uma instituição que avalia tecnologias em saúde para que sejam disponibilizadas no SUS."]] },
  2: { term: "Medicamento", parts: [["p", "Produto farmacêutico ou biológico, tecnicamente obtido ou elaborado, para uso com finalidade diagnóstica, preventiva, curativa ou paliativa."], ["p", "O tratamento medicamentoso é fundamental em algumas condições de saúde, aliado a outras modalidades terapêuticas."], ["p", "A Conitec também realiza a avaliação de medicamentos e recomenda a incorporação ou exclusão dessas tecnologias no SUS."]] },
  3: { term: "Produto", parts: [["p", "Equipamento, dispositivo médico, aparelho, material, artigo ou sistema de uso ou aplicação médica, odontológica ou laboratorial, destinado a prevenção, diagnóstico, tratamento, reabilitação ou anticoncepção e que não utiliza meio farmacológico, imunológico ou metabólico para realizar sua principal função em seres humanos, mas que pode ser auxiliado por esses meios em suas funções."]] },
  4: { term: "Procedimento", parts: [["p", "Detalhamento do método, do processo, da intervenção ou do ato clínico que será realizado no paciente por um profissional de saúde, com a finalidade de prevenção, diagnóstico, tratamento ou reabilitação na linha de cuidado do paciente."], ["p", "A Conitec avalia procedimentos para serem incorporados no SUS."], ["p", "Alguns não contam com a Perspectiva do Paciente, como testes diagnósticos, outros, o paciente é consultado, como em técnicas de fisioterapia."]] },
  5: { term: "Protocolo Clínico e Diretrizes Terapêuticas", parts: [["ul", ["Documento que estabelece critérios para o diagnóstico da doença ou do agravo à saúde;", "O tratamento preconizado, com os medicamentos e demais produtos apropriados, quando couber;", "As posologias recomendadas;", "Os mecanismos de controle clínico;", "O acompanhamento e a verificação dos resultados terapêuticos, a serem seguidos pelos gestores do SUS;"]], ["p", "PCDTs precisam ser atualizados à medida que são incorporadas, excluídas ou alteradas tecnologias para uma determinada indicação. A Conitec realiza essas atualizações seguindo o processo de avaliação de tecnologias em saúde, com participação."]] },
  6: { term: "Diretrizes Diagnósticas e Terapêuticas em Oncologia", parts: [["p", "Documentos baseados em evidência científica que visam nortear as melhores condutas na área da oncologia, não se restringindo às tecnologias incorporadas no SUS, mas, sim, ao que pode ser oferecido ao paciente, considerando o sistema diferenciado de financiamento dos procedimentos e tratamentos aos centros de atenção e a sua autonomia na escolha da melhor opção para cada situação clínica."], ["p", "Conitec produz essas diretrizes em um processo complexo que envolve áreas internas e externas do Ministério da Saúde e que pode requisitar a avaliação de tecnologias em saúde."]] },
  7: { term: "Protocolo de Uso", parts: [["p", "Documento normativo de escopo mais estrito, que estabelece critérios, parâmetros e padrões para a utilização de uma tecnologia em saúde específica em determinada doença ou condição."], ["p", "Difere do Protocolo Clínico e Diretrizes Terapêuticas (PCDT), que se refere à condição de saúde, métodos de diagnósticos, as possibilidades terapêuticas e respectivos critérios de inclusão e exclusão."], ["p", "A Conitec elabora esse protocolo para estabelecer o uso de uma tecnologia para a indicação específica. É utilizado pelos profissionais de saúde como guia para o acesso e tratamento dos pacientes."]] },
  8: { term: "Diretrizes Nacionais ou Brasileiras", parts: [["p", "Documentos norteadores das melhores práticas a serem seguidas por profissionais de saúde e gestores, sejam eles do setor público ou privado da saúde."], ["p", "Você sabia? As Diretrizes Nacionais de Assistência ao Parto Normal foi o primeiro documento a ser desenvolvido por meio da ferramenta metodológica GRADE, estabelecendo uma nova maneira de elaborar as recomendações que nortearão o cuidado."], ["p", "As Diretrizes Brasileiras para os Cuidados de Pacientes com Epidermólise Bolhosa incluem orientações sobre diagnóstico, tratamento medicamentoso e quais coberturas são utilizadas na prevenção de feridas."]] }
};

function glossaryTranscript(number) {
  const data = GLOSSARY_TRANSCRIPTS[number];
  if (!data) return null;
  const box = document.createElement("section"); box.className = "glossary-transcript";
  const heading = document.createElement("h4"); heading.textContent = "Transcrição do cartão oficial";
  const term = document.createElement("p"); term.className = "glossary-term"; term.textContent = data.term;
  box.append(heading, term);
  for (const [kind, content] of data.parts) {
    if (kind === "ul") {
      const list = document.createElement("ul");
      for (const text of content) { const li = document.createElement("li"); li.textContent = text; list.append(li); }
      box.append(list);
    } else { const p = document.createElement("p"); p.textContent = content; box.append(p); }
  }
  return box;
}

function renderGlossaryDirectory() {
  const panel = $("#glossary-directory");
  const visible = state.view === "glossario" && !state.query && !state.detailId;
  panel.hidden = !visible;
  if (!visible) return 0;
  const records = state.data.records
    .filter((record) => record.type === "Imagem" && record.area === "Glossário CONITEC")
    .sort((a, b) => Number(a.glossaryNumber || 0) - Number(b.glossaryNumber || 0));
  const grid = $("#glossary-cards"); grid.replaceChildren();
  for (const record of records) {
    const card = document.createElement("article"); card.className = "glossary-card";
    const figure = document.createElement("figure");
    const image = document.createElement("img");
    image.src = safeLink(record.localPath || record.imagePath);
    const glossaryNumber = Number(record.glossaryNumber || String(record.title).match(/#(\d+)/)?.[1]);
    const transcript = glossaryTranscript(glossaryNumber);
    image.alt = transcript ? `Cartão oficial do glossário: ${GLOSSARY_TRANSCRIPTS[glossaryNumber].term}. O texto do cartão está transcrito logo abaixo.` : (record.imageAlt || `Imagem original do verbete ${record.title}.`);
    image.loading = "lazy"; image.decoding = "async";
    const caption = document.createElement("figcaption"); caption.textContent = record.title;
    figure.append(image, caption);
    const actions = document.createElement("div"); actions.className = "glossary-card-actions";
    const localLink = document.createElement("a"); localLink.href = safeLink(record.localPath); localLink.target = "_blank"; localLink.rel = "noopener noreferrer";
    localLink.textContent = "Baixar imagem original (PNG)"; localLink.setAttribute("download", "");
    const localLinkNote = document.createElement("span"); localLinkNote.className = "visually-hidden"; localLinkNote.textContent = ` do verbete ${record.title}`; localLink.append(localLinkNote);
    actions.append(localLink);
    const sourceLink = document.createElement("a"); sourceLink.href = safeLink(record.officialPageUrl || record.sourceUrl); sourceLink.target = "_blank"; sourceLink.rel = "noopener noreferrer";
    sourceLink.textContent = "Conferir origem oficial";
    const newTabNote = document.createElement("span"); newTabNote.className = "visually-hidden"; newTabNote.textContent = " (abre em nova aba)"; sourceLink.append(newTabNote);
    actions.append(sourceLink);
    // Liga o termo à parte do site onde ele aparece na prática.
    const related = { 1: ["Ver tecnologias avaliadas", "tecnologias"], 2: ["Ver tecnologias avaliadas", "tecnologias"], 3: ["Ver tecnologias avaliadas", "tecnologias"],
      4: ["Ver tecnologias avaliadas", "tecnologias"], 5: ["Ver protocolos (PCDT)", "protocolos"], 6: ["Ver protocolos e diretrizes", "protocolos"],
      7: ["Ver protocolos de uso", "protocolos"], 8: ["Ver protocolos e diretrizes", "protocolos"] }[Number(record.glossaryNumber || String(record.title).match(/#(\d+)/)?.[1])];
    if (related) {
      const button = document.createElement("button"); button.type = "button"; button.className = "btn"; button.textContent = related[0];
      button.setAttribute("aria-label", related[0] + " (relacionado ao verbete " + record.title + ")");
      button.onclick = () => setView(related[1]);
      actions.append(button);
    }
    card.append(figure);
    if (transcript) card.append(transcript);
    card.append(actions); grid.append(card);
  }
  $("#glossary-directory-note").textContent = `${records.length} cartões copiados do glossário oficial em 12/12/2026, sem alteração nas imagens. Abaixo de cada cartão está a transcrição literal do texto dele, para quem usa leitor de tela ou ampliação.`;
  return records.length;
}

function renderFlowDirectory() {
  const panel = $("#flow-directory");
  if (!panel) return;
  const visible = state.view === "fluxo" && !state.query && !state.type && !state.year && !state.detailId;
  panel.hidden = !visible;
  if (!visible) return;

  const records = state.data.records.filter((record) => record.type === "Etapa do fluxo de incorporação");
  const steps = records.sort((a, b) => {
    const number = (record) => Number(record.title.match(/Etapa\s+(\d+)/i)?.[1] || 0);
    return number(a) - number(b);
  });
  const list = $("#flow-step-list");
  list.replaceChildren();
  for (const record of steps) {
    const item = document.createElement("li");
    item.className = "flow-step-card";
    const number = Number(record.title.match(/Etapa\s+(\d+)/i)?.[1] || 0);
    const marker = document.createElement("span"); marker.className = "flow-step-number";
    marker.setAttribute("aria-hidden", "true"); marker.textContent = String(number).padStart(2, "0");
    const body = document.createElement("div");
    const heading = document.createElement("h4"); heading.textContent = `Etapa ${number}`;
    const responsible = document.createElement("p"); responsible.className = "flow-step-responsible";
    responsible.textContent = record.title.replace(/^Etapa\s+\d+\s*[—–-]\s*/i, "");
    const action = document.createElement("p"); action.textContent = record.detail || "Ação não descrita na captura.";
    body.append(heading, responsible, action);
    // Onde ver, nesta versão, os casos que estão nesta etapa.
    const related = { 1: ["Ver demandas recebidas", "tecnologias"], 4: ["Ver consultas abertas", "vigentes"], 5: ["Ver consultas públicas", "consultas"],
      6: ["Ver recomendações", "recomendacoes"], 8: ["Ver audiências públicas", "participacao"], 10: ["Ver decisões publicadas", "recomendacoes"] }[number];
    if (related) {
      const button = document.createElement("button"); button.type = "button"; button.className = "btn flow-step-link"; button.textContent = related[0];
      button.setAttribute("aria-label", related[0] + " (etapa " + number + ")");
      button.onclick = () => setView(related[1]);
      body.append(button);
    }
    item.append(marker, body); list.append(item);
  }

  const summary = state.data.records.find((record) => record.type === "Fluxo institucional");
  const sourceLink = $("#flow-source-link");
  const source = safeLink(summary?.sourceUrl || "");
  sourceLink.hidden = !source;
  if (source) sourceLink.href = source;
  const image = summary?.documents?.find((document) => /infográfico/i.test(document.label || ""));
  const localImage = safeLink(image?.localPath || "");
  const imageLink = $("#flow-image-link");
  imageLink.hidden = !localImage;
  if (localImage) imageLink.href = localImage;
  $("#flow-observation-note").textContent = `Transcrição de ${steps.length} etapas conferida com o infográfico oficial, modificado em ${formatDateLabel(summary?.date || "2023-01-03")}. Esta fotografia do material não substitui a legislação ou a regulamentação vigente.`;
}

function updateSubmissionChecklist() {
  const boxes = [...document.querySelectorAll("[data-submission-check]")];
  const checked = boxes.filter((box) => box.checked).length;
  $("#submission-checklist-status").textContent = `${checked} de ${boxes.length} itens conferidos nesta sessão.`;
}

function renderSubmissionGuide() {
  const panel = $("#submission-guide");
  if (!panel) return;
  const visible = state.view === "submissao" && !state.query && !state.type && !state.year && !state.detailId;
  panel.hidden = !visible;
  if (!visible) return;
  const record = state.data.records.find((item) => item.type === "Submissão");
  const source = safeLink(record?.sourceUrl || "");
  const service = safeLink(record?.documents?.[0]?.url || "");
  const sourceLink = $("#submission-source-link");
  const serviceLink = $("#submission-service-link");
  sourceLink.hidden = !source;
  serviceLink.hidden = !service;
  if (source) sourceLink.href = source;
  if (service) serviceLink.href = service;
  $("#submission-observation-note").textContent = `Orientações observadas em 11/12/2026; a página oficial indicava modificação em ${formatDateLabel(record?.date || "2026-09-14")}. Requisitos de submissão podem mudar.`;
  updateSubmissionChecklist();
}

function buildFilters() {
  const types = [...new Set(state.data.records.map((record) => record.type))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  for (const type of types) {
    const option = document.createElement("option"); option.value = type; option.textContent = type; $("#type-filter").append(option);
  }
  const years = [...new Set(state.data.records.map((record) => record.year).filter(Boolean))].sort((a, b) => b.localeCompare(a));
  for (const year of years) {
    const option = document.createElement("option"); option.value = year; option.textContent = year; $("#year-filter").append(option);
  }
}

function explicitConsultationNumberSearch(query) {
  const match = String(query).trim().match(/(?:\bcp\s*|\bconsulta\s+(?:p[uú]blica\s*)?(?:(?:n[º°o]?|n[uú]mero)\s*)?)(0*\d+)(?:\s*\/\s*(\d{4}))?/i);
  if (!match) return null;
  const rest = String(query).replace(match[0], " ");
  const standaloneYear = rest.match(/\b(20\d{2})\b/);
  const year = match[2] || standaloneYear?.[1] || "";
  const extraWords = normalize(rest.replace(standaloneYear?.[0] || "", " ")).split(/\s+/).filter(Boolean);
  const number = String(Number(match[1]));
  const acceptedTypes = ["Consulta encerrada", "Consulta vigente", "Consulta listada no painel"];
  return state.data.records.filter((record) => {
    if (!acceptedTypes.includes(record.type) || (state.type && record.type !== state.type)) return false;
    const acceptedViews = viewTypes[state.view];
    if (acceptedViews && !acceptedViews.includes(record.type)) return false;
    const id = normalize(record.title).match(/\bconsulta\s+publica\s+0*(\d+)\b/);
    if (!id || String(Number(id[1])) !== number) return false;
    const recordYear = id[2] || record.year || "";
    if ((year && recordYear !== year) || (state.year && recordYear !== state.year)) return false;
    const searchable = normalize([record.title, record.detail, record.searchText].filter(Boolean).join(" "));
    return extraWords.every((word) => searchable.includes(word));
  }).sort((a, b) => String(b.year || "").localeCompare(String(a.year || ""), "pt-BR")
    || String(a.title || "").localeCompare(String(b.title || ""), "pt-BR"));
}

async function loadFullTextBucket(prefix) {
  if (!state.data?.fullTextIndex?.buckets?.some((bucket) => bucket.prefix === prefix)) return {};
  if (!state.fullTextCache.has(prefix)) {
    const revision = encodeURIComponent(state.data.fullTextIndex.revision || "current");
    const pending = (async () => {
      if ("DecompressionStream" in window) {
        try {
          const compressed = await fetch(new URL(`${prefix}.json.gz?v=${revision}`, FULLTEXT_URL));
          if (compressed.ok) return new Response(compressed.body.pipeThrough(new DecompressionStream("gzip"))).json();
        } catch {}
      }
      const response = await fetch(new URL(`${prefix}.json?v=${revision}`, FULLTEXT_URL));
      return response.ok ? response.json() : {};
    })()
      .catch(() => ({}));
    state.fullTextCache.set(prefix, pending);
  }
  return state.fullTextCache.get(prefix);
}

function differsByOneEdit(first, second) {
  if (first === second || Math.abs(first.length - second.length) > 1) return false;
  let left = 0;
  let right = 0;
  let edits = 0;
  while (left < first.length && right < second.length) {
    if (first[left] === second[right]) { left += 1; right += 1; continue; }
    edits += 1;
    if (edits > 1) return false;
    if (first.length === second.length) {
      if (first[left] === second[right + 1] && first[left + 1] === second[right]) { left += 2; right += 2; }
      else { left += 1; right += 1; }
    } else if (first.length > second.length) left += 1;
    else right += 1;
  }
  edits += (first.length - left) + (second.length - right);
  return edits === 1;
}

function uniqueNearbyIndexTerm(word, vocabulary) {
  if (word.length < 5) return "";
  let match = "";
  for (const term of vocabulary) {
    if (Math.abs(term.length - word.length) > 1 || !differsByOneEdit(word, term)) continue;
    if (match) return "";
    match = term;
  }
  return match;
}

async function searchRecords(query, allowCorrection = true) {
  const consultationMatches = explicitConsultationNumberSearch(query);
  if (consultationMatches) return consultationMatches;
  const normalizedQuery = normalize(query).replace(/\bcp\s*(?=\d)/g, "consulta publica ");
  const words = [...new Set(normalizedQuery.split(/\s+/).filter(Boolean))];
  const postings = state.data.postings;
  if (!words.length) return [];
  const candidates = new Map();
  const vocabulary = Object.keys(postings);
  const fullTextBuckets = new Map();
  const queryWordsWithMatches = new Set();
  await Promise.all(words.filter((word) => word.length >= 2).map(async (word) => {
    const prefix = word.slice(0, 2);
    if (!fullTextBuckets.has(prefix)) fullTextBuckets.set(prefix, await loadFullTextBucket(prefix));
  }));

  words.forEach((word, wordIndex) => {
    const coreTerms = postings[word]
      ? [{ term: word, exact: true }]
      : (word.length >= 3
          ? vocabulary.filter((term) => term.startsWith(word)).slice(0, 30).map((term) => ({ term, exact: false }))
          : []);
    const fullTextBucket = fullTextBuckets.get(word.slice(0, 2)) || {};
    const fullTextTerms = Object.keys(fullTextBucket)
      .filter((term) => term === word || (word.length >= 3 && term.startsWith(word)))
      .slice(0, 30)
      .map((term) => ({ term, exact: term === word, fromFullText: true, ids: fullTextBucket[term] }));
    const matchedTerms = [
      ...coreTerms.map((entry) => ({ ...entry, ids: postings[entry.term] })),
      ...fullTextTerms,
    ];
    if (matchedTerms.some(({ ids }) => ids?.length)) queryWordsWithMatches.add(wordIndex);
    for (const { term, exact, fromFullText, ids } of matchedTerms) {
      for (const id of ids || []) {
        let candidate = candidates.get(id);
        if (!candidate) {
          candidate = { matchedWords: new Set(), exactWords: new Set(), fullTextWords: new Set() };
          candidates.set(id, candidate);
        }
        candidate.matchedWords.add(wordIndex);
        if (exact) candidate.exactWords.add(wordIndex);
        if (fromFullText) candidate.fullTextWords.add(wordIndex);
      }
    }
  });

  const acceptedTypes = viewTypes[state.view];
  const ranked = [];
  for (const [id, candidate] of candidates) {
    if (candidate.matchedWords.size !== words.length) continue;
    const record = state.data.records[id];
    if (acceptedTypes && !acceptedTypes.includes(record.type)) continue;
    if (state.type && record.type !== state.type) continue;
    if (state.year && record.year !== state.year) continue;

    const title = normalize(record.title);
    const detail = normalize(record.detail);
    const area = normalize(record.area);
    const searchText = normalize(record.searchText);
    const titleTokens = new Set(title.split(/\s+/));
    const titleHits = words.filter((word) => titleTokens.has(word)).length;
    const detailHits = words.filter((word) => detail.includes(word)).length;
    const bodyHits = words.filter((word) => searchText.includes(word)).length;
    const score = candidate.exactWords.size * 3
      + titleHits * 8
      + detailHits * 2
      + bodyHits
      + candidate.fullTextWords.size
      + (area && words.every((word) => area.includes(word)) ? 2 : 0)
      + (normalizedQuery && title.includes(normalizedQuery) ? 40 : 0);
    ranked.push({ record, score, fullTextMatch: candidate.fullTextWords.size > 0 });
  }
  ranked.sort((a, b) => b.score - a.score || String(b.record.year || "").localeCompare(String(a.record.year || "")) || String(a.record.title || "").localeCompare(String(b.record.title || ""), "pt-BR"));
  if (!ranked.length && allowCorrection) {
    const corrections = words.map((word, index) => ({ from: word, to: queryWordsWithMatches.has(index) ? "" : uniqueNearbyIndexTerm(word, vocabulary) }))
      .filter((item) => item.to);
    if (corrections.length) {
      const byWord = new Map(corrections.map((item) => [item.from, item.to]));
      const correctedQuery = words.map((word) => byWord.get(word) || word).join(" ");
      const correctedResults = await searchRecords(correctedQuery, false);
      if (correctedResults.length) {
        state.searchCorrections = corrections;
        return correctedResults;
      }
    }
  }
  return ranked.map(({ record, fullTextMatch }) => ({ ...record, _fullTextMatch: fullTextMatch }));
}

function safeLink(url) {
  if (typeof url !== "string" || !url.trim()) return "";
  try {
    const value = url.trim();
    const base = /^https?:\/\//i.test(value) ? location.href : PROJECT_ROOT_URL;
    const relative = /^https?:\/\//i.test(value) ? value : value.replace(/^(?:\.\.\/)+/, "");
    const parsed = new URL(relative, base);
    return ["https:", "http:"].includes(parsed.protocol) ? parsed.href : "";
  }
  catch { return ""; }
}

function formatDateLabel(value) {
  const match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : String(value || "");
}

function technologySubject(record) {
  if (!["Tecnologia demandada", "Recomendação", "Consulta encerrada", "Consulta vigente", "Consulta listada no painel"].includes(record.type)) return "";
  if (record.type.startsWith("Consulta")) {
    const match = String(record.title || "").match(/[—–-]\s*(.+)$/);
    return match?.[1]?.trim() || "";
  }
  return String(record.title || "").trim();
}

function renderTechnologyJourney(record, article) {
  const subject = technologySubject(record);
  if (!subject || !state.data?.records) return;
  const stopWords = new Set(["sobre", "para", "com", "como", "tratamento", "individuos", "adultos", "pacientes", "pessoas", "sistema", "sus", "saude", "tecnologia", "consulta", "publica", "recomendacao", "final"]);
  const anchors = normalize(subject).split(/\s+/).filter((token) => token.length >= 6 && !stopWords.has(token)).slice(0, 2);
  if (!anchors.length) return;
  const candidateTypes = new Set(["Tecnologia demandada", "Recomendação", "Consulta encerrada", "Consulta vigente", "Consulta listada no painel", "Documento", "Documento ATS", "Documento PCDT", "PCDT", "Diretriz brasileira", "DDT", "Protocolo de uso"]);
  const compact = (value) => normalize(value).replace(/\s+/g, "");
  const anchorKey = anchors.map(compact);
  const matches = state.data.records.filter((candidate) => {
    if (candidate.id === record.id || !candidateTypes.has(candidate.type)) return false;
    const searchable = compact([candidate.title, candidate.detail, candidate.indication].filter(Boolean).join(" "));
    return anchorKey.every((token) => searchable.includes(token));
  });
  if (!matches.length) return;

  const section = document.createElement("section");
  section.className = "technology-journey";
  const heading = document.createElement("h3");
  heading.textContent = `Percurso de ${subject}`;
  const explanation = document.createElement("p");
  explanation.textContent = `Esta linha do tempo reúne registros que mencionam “${anchors.join(" ")}” no título ou no texto catalogado. A menção ajuda a explorar o acervo, mas não confirma por si só uma relação administrativa entre registros. Consulte cada ficha e a fonte oficial.`;
  const list = document.createElement("ol");
  list.className = "technology-journey-list";
  const dated = (item) => {
    if (item.type.startsWith("Consulta")) {
      const start = String(item.detail || "").match(/In[ií]cio:\s*(\d{2}\/\d{2}\/\d{4})/i)?.[1];
      if (start) return start;
    }
    return item.protocolDate || item.date || item.decisionDate || "";
  };
  const dateSummary = (item) => {
    const values = [];
    if (item.protocolDate) values.push(`Protocolo: ${formatDateLabel(item.protocolDate)}`);
    if (item.decisionDate) values.push(`Decisão: ${formatDateLabel(item.decisionDate)}`);
    if (item.type.startsWith("Consulta")) {
      const start = String(item.detail || "").match(/In[ií]cio:\s*(\d{2}\/\d{2}\/\d{4})/i)?.[1];
      const end = String(item.detail || "").match(/T[eé]rmino:\s*(\d{2}\/\d{2}\/\d{4})/i)?.[1];
      if (start) values.push(`Início: ${start}`);
      if (end) values.push(`Término: ${end}`);
    }
    if (!values.length && (item.date || item.protocolDate || item.decisionDate)) values.push(formatDateLabel(item.date || item.protocolDate || item.decisionDate));
    return values;
  };
  const dateValue = (value) => {
    const br = String(value).match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    return br ? Date.UTC(Number(br[3]), Number(br[2]) - 1, Number(br[1])) : Date.parse(value) || Number.MAX_SAFE_INTEGER;
  };
  const journeyRecords = [...matches, record];
  journeyRecords.sort((a, b) => dateValue(dated(a)) - dateValue(dated(b)) || String(a.type).localeCompare(String(b.type), "pt-BR") || String(a.title).localeCompare(String(b.title), "pt-BR"));
  for (const item of journeyRecords) {
    const entry = document.createElement("li");
    if (item.id === record.id) {
      entry.className = "is-current";
      entry.setAttribute("aria-current", "location");
    }
    const meta = document.createElement("p");
    meta.className = "technology-journey-meta";
    meta.textContent = [item.type, ...dateSummary(item)].filter(Boolean).join(" · ");
    if (item.id === record.id) {
      const currentLabel = document.createElement("span");
      currentLabel.className = "technology-journey-current";
      currentLabel.textContent = "Registro atual";
      meta.append(" · ", currentLabel);
    }
    const titleLink = item.id === record.id ? document.createElement("strong") : document.createElement("a");
    if (titleLink instanceof HTMLAnchorElement) titleLink.href = `#registro=${encodeURIComponent(item.id)}`;
    titleLink.textContent = item.title || "Abrir ficha do registro";
    const detail = document.createElement("p");
    detail.className = "technology-journey-detail";
    detail.textContent = item.status || item.detail || "Abra a ficha para consultar os metadados e documentos disponíveis.";
    entry.append(meta, titleLink, detail);
    if (item.localPath) {
      const local = safeLink(item.localPath);
      if (local) {
        const file = document.createElement("a");
        file.className = "technology-journey-file";
        file.href = local;
        file.textContent = "Abrir cópia local";
        entry.append(file);
      }
    }
    list.append(entry);
  }
  section.append(heading, explanation, list);
  article.append(section);
}

function documentFormats(record) {
  const sources = [record.sourceUrl, record.localPath, ...(record.documents || []).flatMap((item) => [item.url, item.localPath])].filter(Boolean).join(" ");
  const rules = [
    ["PDF", /\.pdf(?:[_./?#]|$)/i], ["Planilha", /\.(?:xlsx?|xlsm|csv|trex)(?:[_./?#]|$)/i],
    ["Word", /\.(?:docx?|rtf)(?:[_./?#]|$)/i], ["Apresentação", /\.(?:pptx?|odp)(?:[_./?#]|$)/i],
    ["Imagem", /\.(?:png|jpe?g|gif|webp|svg)(?:[_./?#]|$)/i], ["Vídeo", /\.(?:mp4|webm|mov)(?:[_./?#]|$)/i],
    ["Áudio", /\.(?:mp3|wav|ogg|m4a)(?:[_./?#]|$)/i], ["Página HTML", /\.html?(?:[_./?#]|$)/i],
    ["Texto", /\.txt(?:[_./?#]|$)/i]
  ];
  const found = rules.filter(([, pattern]) => pattern.test(sources)).map(([label]) => label);
  if (!found.length && record.type === "Vídeo") found.push("Vídeo");
  return found.length ? found : ["Formato não identificado"];
}

function hasLocalDocument(record) {
  if (record.localPath) return true;
  return (record.documents || []).some((item) => item.localPath && !/\.txt(?:[_./?#]|$)/i.test(item.localPath));
}

function renderDocumentLibrary() {
  const panel = $("#document-library");
  if (!panel) return;
  const visible = state.view === "documentos" && !state.detailId;
  panel.hidden = !visible;
  if (!visible) return;
  const allowed = viewTypes.documentos;
  const records = state.data.records.filter((record) => allowed.includes(record.type));
  const localCount = records.filter(hasLocalDocument).length;
  $("#document-library-total").textContent = records.length.toLocaleString("pt-BR");
  $("#document-library-local").textContent = localCount.toLocaleString("pt-BR");
  $("#document-library-external").textContent = (records.length - localCount).toLocaleString("pt-BR");
  const formatSelect = $("#document-format-filter");
  if (formatSelect.options.length === 1) {
    const formats = new Set(records.flatMap(documentFormats));
    for (const format of [...formats].sort((a, b) => a.localeCompare(b, "pt-BR"))) {
      const option = document.createElement("option"); option.value = format; option.textContent = format; formatSelect.append(option);
    }
  }
  formatSelect.value = state.documentFormat;
  $("#document-availability-filter").value = state.documentAvailability;
  $("#document-library-status").textContent = `${state.hits.length.toLocaleString("pt-BR")} registros correspondem aos filtros atuais${state.query ? " e à busca informada" : ""}. As cópias locais são desta captura; confirme sempre a versão na fonte oficial.`;
}

function explainMatch(record, query) {
  if (!query) return "";
  const rawQuery = String(query).trim();
  const consultationMatch = rawQuery.match(/(?:\bcp\s*|\bconsulta\s+(?:p[uú]blica\s*)?(?:(?:n[º°o]?|n[uú]mero)\s*)?)(0*\d+)(?:\s*\/\s*(\d{4}))?/i);
  let remainingQuery = rawQuery;
  const reasons = [];
  if (consultationMatch) {
    const number = String(Number(consultationMatch[1]));
    remainingQuery = remainingQuery.replace(consultationMatch[0], " ");
    const title = normalize(record.title);
    if (["Consulta encerrada", "Consulta vigente", "Consulta listada no painel"].includes(record.type)
      && title.includes(`consulta publica ${number}`)) {
      reasons.push(`número da consulta (${number})`);
    }
  }
  const words = [...new Set(normalize(remainingQuery).split(/\s+/).filter(Boolean))];
  const fields = [
    ["título", record.title],
    ["resumo", record.detail],
    ["conteúdo indexado", record.searchText],
    ["área", record.area],
    ["documentos", (record.documents || []).map((doc) => doc.label).join(" ")]
  ];
  for (const [label, value] of fields) {
    const text = normalize(value);
    const matchedWords = words.filter((word) => text.includes(word));
    if (matchedWords.length) reasons.push(`${label} (${matchedWords.join(", ")})`);
  }
  if (record._fullTextMatch) reasons.push("conteúdo de arquivo local");
  return reasons.length ? `Correspondência: ${reasons.join("; ")}` : "Correspondência nos registros desta seção";
}

let consultationsByDemand = null;

// Consultas públicas ligadas a cada demanda (mesma regra de nome usada no acompanhamento).
function demandConsultations(demand) {
  if (!consultationsByDemand) {
    consultationsByDemand = new Map();
    for (const record of state.data.records) {
      if (record.type !== "Consulta vigente" && record.type !== "Consulta encerrada") continue;
      const linked = relatedDemand(record);
      if (!linked) continue;
      if (!consultationsByDemand.has(linked.id)) consultationsByDemand.set(linked.id, []);
      consultationsByDemand.get(linked.id).push(record);
    }
  }
  return consultationsByDemand.get(demand.id) || [];
}

function demandStatusStyle(status) {
  const value = normalize(status);
  if (/nao incorporacao|nao exclusao/.test(value)) return "negative";
  if (/exclusao/.test(value)) return "negative";
  if (/incorporacao|ja incorporado/.test(value)) return "open";
  if (/em analise|em consulta/.test(value)) return "theme";
  return "closed";
}

function technologyTile(record) {
  const item = document.createElement("li");
  item.className = "technology-tile";
  const badges = document.createElement("div");
  badges.className = "badges";
  const addBadge = (text, style) => { if (!text) return; const span = document.createElement("span"); span.className = "badge " + style; span.textContent = text; badges.append(span); };
  addBadge(String(record.status || "Status não informado").replace(/^Processo encerrado:\s*/i, "Encerrado: "), demandStatusStyle(record.status));
  addBadge(record.technologyType, "info");
  addBadge(record.healthTopic?.trim(), "theme-soft");
  const heading = document.createElement("h3");
  const link = document.createElement("a");
  link.href = "#registro=" + encodeURIComponent(record.id);
  link.textContent = record.title || "Tecnologia sem nome";
  heading.append(link);
  item.append(badges, heading);
  if (record.indication) {
    const indication = document.createElement("p");
    indication.className = "technology-indication";
    indication.textContent = record.indication.replace(/\s*\.\s*\.?$/, ".");
    item.append(indication);
  }
  const facts = document.createElement("dl");
  facts.className = "technology-tile-facts";
  for (const [term, value] of [["Protocolo", formatDateLabel(record.protocolDate)], ["Decisão", formatDateLabel(record.decisionDate)],
    ["Demandante", record.area?.trim()], ["Origem", record.origin], ["Motivo", record.requestReason]]) {
    if (!value) continue;
    const dt = document.createElement("dt"); dt.textContent = term;
    const dd = document.createElement("dd"); dd.textContent = value;
    facts.append(dt, dd);
  }
  if (facts.childElementCount) item.append(facts);
  const actions = document.createElement("div");
  actions.className = "actions";
  const consultations = demandConsultations(record).sort((a, b) => consultationEndTime(b) - consultationEndTime(a));
  if (consultations.length) {
    const follow = document.createElement("a");
    follow.className = "btn primary";
    follow.href = "#acompanhar=" + encodeURIComponent(consultations[0].id);
    follow.textContent = "Ver andamento (" + consultationLabel(consultations[0]) + ")";
    follow.setAttribute("aria-label", "Ver andamento da " + consultationLabel(consultations[0]) + " sobre " + (record.title || "esta tecnologia"));
    actions.append(follow);
  }
  const detail = document.createElement("a");
  detail.className = consultations.length ? "btn" : "btn primary";
  detail.href = link.href;
  detail.textContent = "Ver ficha da demanda";
  detail.setAttribute("aria-label", "Ver ficha da demanda " + (record.title || ""));
  actions.append(detail);
  item.append(actions);
  if (consultations.length) {
    const note = document.createElement("p");
    note.className = "technology-link-note";
    note.textContent = consultations.length === 1 ? "Consulta pública ligada pelo nome da tecnologia." : consultations.length + " consultas públicas ligadas pelo nome da tecnologia.";
    item.append(note);
  }
  return item;
}

let consultationNameIndex = null;

// Consulta pública mais recente cujo tema começa pelo nome da tecnologia e terminou até a data informada (janela de 3 anos).
const weakWords = new Set(["tratamento", "pacientes", "paciente", "adultos", "criancas", "doenca", "doencas", "terapia", "sistema", "saude", "pessoas", "linha", "primeira", "segunda", "previamente", "tratados", "cronica", "cronico", "grave", "moderada", "anos", "idade", "como", "para", "entre"]);
const strongWords = (text) => new Set(normalize(text).split(" ").filter((word) => word.length >= 5 && !weakWords.has(word)));

function consultationForName(name, beforeTime, indication = "") {
  const key = normalize(name);
  if (key.length < 5) return null;
  // Nomes genéricos ("Protocolo Clínico...", "Protocolo de Uso") só ligam com a indicação coincidindo.
  const generic = /^(protocolo|diretriz|diretrizes)/.test(key);
  const wanted = strongWords(indication);
  if (!consultationNameIndex) {
    consultationNameIndex = state.data.records
      .filter((record) => record.type === "Consulta vigente" || record.type === "Consulta encerrada")
      .map((record) => ({ record, topic: normalize(consultationTopic(record)), end: consultationEndTime(record) }));
  }
  let best = null;
  let candidates = 0;
  for (const entry of consultationNameIndex) {
    if (entry.topic !== key && !entry.topic.startsWith(key + " ")) continue;
    if (beforeTime && entry.end && (entry.end > beforeTime || beforeTime - entry.end > 3 * 365 * 864e5)) continue;
    const topicWords = strongWords(entry.topic.slice(key.length));
    const overlap = [...wanted].filter((word) => topicWords.has(word)).length;
    if (wanted.size && overlap < (generic ? Math.min(2, wanted.size) : 1)) continue;
    if (!wanted.size && generic) continue;
    candidates += 1;
    if (!best || overlap > best.overlap || (overlap === best.overlap && entry.end > best.end)) best = { ...entry, overlap };
  }
  // Sem indicação para desempatar, só liga quando há uma única consulta possível.
  if (!wanted.size && candidates !== 1) return null;
  return best?.record || null;
}

function decisionStyle(value) {
  const text = normalize(value);
  if (!text) return "closed";
  if (/^nao /.test(text) || /excluir/.test(text)) return "negative";
  if (/incorporar|ampliar|manter|alterar|atualizar|aprovar/.test(text)) return "open";
  return "closed";
}

function recommendationTile(record) {
  const item = document.createElement("li");
  item.className = "technology-tile recommendation-tile";
  const conitec = recommendationField(record, "RECOMENDAÇÃO DA CONITEC FINAL");
  const ministry = recommendationField(record, "DECISÃO DO MS");
  const kind = recommendationField(record, "TIPO");
  const indication = record.detail?.match(/INDICAÇÃO:\s*(.+)$/i)?.[1]?.trim() || "";
  const badges = document.createElement("div");
  badges.className = "badges";
  if (kind) { const span = document.createElement("span"); span.className = "badge info"; span.textContent = kind; badges.append(span); }
  const heading = document.createElement("h3");
  const link = document.createElement("a");
  link.href = "#registro=" + encodeURIComponent(record.id);
  link.textContent = record.title || "Tecnologia sem nome";
  heading.append(link);
  item.append(badges, heading);
  if (indication) {
    const p = document.createElement("p");
    p.className = "technology-indication";
    p.textContent = indication;
    item.append(p);
  }
  const decisions = document.createElement("dl");
  decisions.className = "recommendation-decisions";
  for (const [term, value] of [["Recomendação da Conitec", conitec], ["Decisão do Ministério da Saúde", ministry]]) {
    const dt = document.createElement("dt"); dt.textContent = term;
    const dd = document.createElement("dd");
    const badge = document.createElement("span");
    badge.className = "badge " + decisionStyle(value);
    badge.textContent = value || "Não informada";
    dd.append(badge);
    decisions.append(dt, dd);
  }
  item.append(decisions);
  const when = formatDateLabel(record.date);
  if (when) {
    const p = document.createElement("p");
    p.className = "technology-link-note";
    p.textContent = "Data registrada no painel: " + when;
    item.append(p);
  }
  const actions = document.createElement("div");
  actions.className = "actions";
  const consultation = consultationForName(record.title, Date.parse(String(record.date || "").slice(0, 10)) || 0, indication);
  if (consultation) {
    const follow = document.createElement("a");
    follow.className = "btn primary";
    follow.href = "#acompanhar=" + encodeURIComponent(consultation.id);
    follow.textContent = "Ver consulta (" + consultationLabel(consultation) + ")";
    follow.setAttribute("aria-label", "Ver andamento da " + consultationLabel(consultation) + " sobre " + (record.title || "esta tecnologia"));
    actions.append(follow);
  }
  const detail = document.createElement("a");
  detail.className = consultation ? "btn" : "btn primary";
  detail.href = link.href;
  detail.textContent = "Ver ficha";
  detail.setAttribute("aria-label", "Ver ficha da recomendação sobre " + (record.title || ""));
  actions.append(detail);
  item.append(actions);
  if (consultation) {
    const note = document.createElement("p");
    note.className = "technology-link-note";
    note.textContent = "Consulta ligada pelo nome da tecnologia; confira na ficha.";
    item.append(note);
  }
  return item;
}

function renderTechnologyDirectory() {
  const panel = $("#technology-filters");
  if (!panel || !state.data) return;
  const visible = state.view === "tecnologias" && !state.detailId;
  panel.hidden = !visible;
  if (!visible) return;
  const records = state.data.records.filter((record) => record.type === "Tecnologia demandada");
  const options = [
    ["#technology-status-filter", "Todos os status", "status"],
    ["#technology-kind-filter", "Todos os tipos", "technologyType"],
    ["#technology-topic-filter", "Todos os temas", "healthTopic"],
  ];
  for (const [selector, placeholder, field] of options) {
    const select = $(selector);
    if (select.dataset.ready === "true") continue;
    const labels = new Map();
    for (const value of records.map((record) => record[field]).filter(Boolean)) {
      const key = normalize(value);
      const prior = labels.get(key);
      if (!prior || /^[a-záéíóúãõâêô]/.test(prior) && /^[A-ZÁÉÍÓÚÃÕÂÊÔ]/.test(value)) labels.set(key, value);
    }
    for (const [key, label] of [...labels].sort((a, b) => a[1].localeCompare(b[1], "pt-BR"))) { const option = document.createElement("option"); option.value = key; option.textContent = label; select.append(option); }
    select.dataset.ready = "true";
  }
  const observation = state.data.technologyObservation;
  const note = $("#technology-observation-note");
  const summary = $("#technology-snapshot");
  if (observation && summary.dataset.ready !== "true") {
    note.textContent = `Painel público consultado em ${observation.observed_on}; o painel informa atualização diária.`;
    summary.replaceChildren();
    const addGroup = (label, items) => {
      if (!Array.isArray(items) || !items.length) return;
      const group = document.createElement("section"); group.className = "technology-snapshot-group";
      const heading = document.createElement("h4"); heading.textContent = label; group.append(heading);
      const list = document.createElement("dl");
      for (const item of items) { const value = document.createElement("dt"); value.textContent = Number(item.count).toLocaleString("pt-BR"); const term = document.createElement("dd"); term.textContent = item.label || item.year; list.append(value, term); }
      group.append(list); summary.append(group);
    };
    const total = document.createElement("p"); total.className = "technology-snapshot-total"; total.textContent = `${Number(observation.total_demands).toLocaleString("pt-BR")} demandas no painel observado`; summary.append(total);
    addGroup("Status no painel", observation.status_counts);
    addGroup("Tipos", observation.technology_type_counts);
    const comparison = document.createElement("p"); comparison.className = "technology-comparison-note";
    const workbookCount = observation.workbook_comparison?.workbook_rows;
    comparison.textContent = `A planilha local contém ${Number(workbookCount).toLocaleString("pt-BR")} linhas de dados. ${observation.workbook_comparison?.interpretation || "Os dois recortes têm datas e escopos próprios."}`;
    summary.append(comparison);
    if (observation.panel_url) { const link = document.createElement("a"); link.href = safeLink(observation.panel_url); link.textContent = "Abrir painel público"; link.target = "_blank"; link.rel = "noopener noreferrer"; summary.append(link); }
    summary.dataset.ready = "true";
  }
  const count = state.hits.length;
  $("#technology-filter-status").textContent = `${count.toLocaleString("pt-BR")} resultados na planilha pública capturada (versão 20261026). A lista abaixo usa os filtros e a busca local.`;
}

// Centrais de conteúdo: biblioteca virtual a partir de fontes/centrais-de-conteudo/recursos-centrais.csv.
const contentLibrary = { rows: null, loading: null, error: "" };
const contentAreas = [
  ["diretrizes-metodologicas", "Diretrizes metodológicas", "Guias da Conitec para elaborar avaliações econômicas, pareceres, revisões sistemáticas e diretrizes clínicas."],
  ["limiares", "Limiares", "Documentos sobre o uso de limiares de custo-efetividade e de impacto orçamentário nas decisões."],
  ["revista-gestao-saude", "Artigos e publicações", "Artigos da Revista Gestão & Saúde (2015) sobre a Conitec. As cópias vêm do site da revista."],
  ["manual-conflitos", "Manual de conflitos de interesses", "Regras de governança e de declaração de conflitos de interesses."],
  ["rename-2024", "Rename 2024", "Relação Nacional de Medicamentos Essenciais."],
  ["folders", "Folders", "Folders institucionais da Conitec."],
  ["videos", "Vídeos", "Vídeos institucionais sobre a Conitec, PCDT, MHT e a Rebrats."],
];
const contentShortcuts = [
  ["Relatórios para a Sociedade", "Mais de 500 relatórios em linguagem simples, com busca.", "participacao", "Buscar relatórios"],
  ["Monitoramento do Horizonte Tecnológico", "Alertas, informes e relatórios de monitoramento, com busca.", "monitoramento", "Ver publicações"],
  ["Glossário", "Definições dos termos usados pela Conitec.", "glossario", "Abrir glossário"],
];

async function loadContentLibrary() {
  if (contentLibrary.rows || contentLibrary.loading) return;
  contentLibrary.loading = fetch(new URL("fontes/centrais-de-conteudo/recursos-centrais.csv", PROJECT_ROOT_URL))
    .then((response) => { if (!response.ok) throw new Error(); return response.text(); })
    .then((text) => { contentLibrary.rows = parseCsv(text); })
    .catch(() => { contentLibrary.error = "Não foi possível abrir a lista da biblioteca desta captura."; })
    .finally(() => { contentLibrary.loading = null; renderContentLibrary(); });
}

function renderContentLibrary() {
  const panel = $("#content-library");
  if (!panel) return;
  const visible = state.view === "conteudo" && !state.query && !state.detailId && !state.pageId;
  panel.hidden = !visible;
  if (!visible) return;
  const body = $("#content-library-body");
  if (!contentLibrary.rows) {
    if (contentLibrary.error) { body.removeAttribute("aria-busy"); body.replaceChildren(Object.assign(document.createElement("p"), { textContent: contentLibrary.error })); }
    else loadContentLibrary();
    return;
  }
  if (body.dataset.rendered) return;
  const grid = document.createElement("div"); grid.className = "content-areas";
  for (const [page, title, text] of contentAreas) {
    const seen = new Set();
    const rows = contentLibrary.rows.filter((row) => row.pagina === page && row.tipo !== "imagem").filter((row) => {
      const id = row.arquivo_local || row.url_origem; if (seen.has(id)) return false; seen.add(id); return true;
    });
    if (!rows.length) continue;
    const card = document.createElement("article"); card.className = "numbers-card content-area";
    const heading = document.createElement("h4"); heading.textContent = title + " (" + rows.length + ")";
    const p = document.createElement("p"); p.textContent = text;
    const list = document.createElement("ul"); list.className = "content-items";
    for (const row of rows) {
      const li = document.createElement("li");
      const video = /video/i.test(row.tipo);
      const href = row.arquivo_local && !video ? new URL("fontes/centrais-de-conteudo/" + row.arquivo_local, PROJECT_ROOT_URL).href : safeLink(row.url_origem);
      if (!href) continue;
      const name = row.titulo && !/^acesse aqui$/i.test(row.titulo) ? row.titulo : title;
      const a = document.createElement("a"); a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer";
      a.textContent = name;
      a.setAttribute("aria-label", name + (video ? " (vídeo no YouTube, nova aba)" : row.arquivo_local ? " (cópia local, nova aba)" : " (fonte oficial, nova aba)"));
      const kind = document.createElement("span"); kind.className = "content-item-kind"; kind.textContent = video ? "Vídeo" : /\.pdf/i.test(row.arquivo_local || row.url_origem) ? "PDF" : "Arquivo";
      li.append(kind, a);
      if (video) { const cc = document.createElement("span"); cc.className = "media-access-note"; cc.textContent = "Legendas: botão CC no YouTube, quando houver."; li.append(cc); }
      list.append(li);
    }
    card.append(heading, p);
    if (list.children.length > 6) {
      const details = document.createElement("details"); details.className = "content-more";
      const summary = document.createElement("summary"); summary.textContent = "Ver os " + list.children.length + " itens";
      const preview = document.createElement("ul"); preview.className = "content-items";
      [...list.children].slice(0, 4).forEach((li) => preview.append(li.cloneNode(true)));
      details.addEventListener("toggle", () => { preview.hidden = details.open; });
      details.append(summary, list); card.append(preview, details);
    } else card.append(list);
    grid.append(card);
  }
  const shortcuts = document.createElement("div"); shortcuts.className = "content-shortcuts";
  const shortcutTitle = document.createElement("h4"); shortcutTitle.textContent = "Coleções com página própria nesta versão";
  const shortcutList = document.createElement("ul"); shortcutList.className = "participation-routes";
  for (const [title, text, view, action] of contentShortcuts) {
    const li = document.createElement("li"); li.className = "technology-tile participation-route";
    const h = document.createElement("h4"); h.textContent = title;
    const p = document.createElement("p"); p.textContent = text;
    const actions = document.createElement("div"); actions.className = "actions";
    const button = document.createElement("button"); button.type = "button"; button.className = "btn primary"; button.textContent = action;
    button.onclick = () => setView(view);
    actions.append(button); li.append(h, p, actions); shortcutList.append(li);
  }
  shortcuts.append(shortcutTitle, shortcutList);
  const empty = state.data.records.filter((record) => record.type === "Central de conteúdo" && /boletim|imagens|síntese de evidência|encontro com oscs/i.test(record.title));
  const others = document.createElement("p"); others.className = "numbers-downloads";
  if (empty.length) {
    others.append("Páginas oficiais sem itens listados na captura: ");
    empty.forEach((record, index) => {
      const a = document.createElement("a"); a.href = safeLink(record.sourceUrl); a.target = "_blank"; a.rel = "noopener noreferrer";
      a.textContent = record.title; a.setAttribute("aria-label", record.title + " (portal oficial, nova aba)");
      if (index) others.append(" · "); others.append(a);
    });
    others.append(".");
  }
  body.replaceChildren(shortcuts, grid, others);
  body.removeAttribute("aria-busy");
  body.dataset.rendered = "1";
}

// Biblioteca do Monitoramento do Horizonte Tecnológico (documentos em /midias/radar/ do portal).
const mhtLibrary = { entries: null, kind: "" };
const mhtMonths = { jan: "01", fev: "02", mar: "03", abr: "04", mai: "05", jun: "06", jul: "07", ago: "08", set: "09", out: "10", nov: "11", dez: "12" };

function mhtEntries() {
  if (mhtLibrary.entries) return mhtLibrary.entries;
  const bySource = new Map();
  for (const record of state.data.records) {
    if (!record.type.startsWith("Documento") || !/\/midias\/radar\//.test(record.sourceUrl || "")) continue;
    const current = bySource.get(record.sourceUrl);
    const good = (item) => item && !/^(file|livromht)$/i.test(item.title.trim());
    if (!current || (!good(current) && good(record)) || (good(record) === good(current) && hasLocalDocument(record) && !hasLocalDocument(current))) bySource.set(record.sourceUrl, record);
  }
  mhtLibrary.entries = [...bySource.values()].map((record) => {
    const title = record.title.trim();
    const kind = /^Alerta/i.test(title) ? "Alerta" : /^Informe/i.test(title) ? "Informe" : /^Relatório nº/i.test(title) ? "Relatório de monitoramento" : "Estudos e métodos";
    const file = decodeURIComponent(String(record.sourceUrl).replace(/\/@@display-file\/file$/, "").split("/").pop());
    // Alertas e informes só têm número e data no título oficial; o assunto vem do nome do arquivo.
    const untitled = /^(file|livromht)$/i.test(title);
    const subject = (kind === "Alerta" || kind === "Informe")
      ? file.replace(/\.pdf$/i, "").replace(/^\d{4}-?\d{2}-?\d{2}_?/, "").replace(/a?l?e?rta|alrta|informe|mht|radar|padrao|final\d*|publicado|_ms\b|\bms\b/gi, " ")
        .replace(/\d{6,8}|\d{1,2}[A-Z]{3}\d{4}|[a-z]+20\d{2}\b/gi, " ").replace(/[_-]+/g, " ").replace(/\bn?\d{1,2}\b/gi, " ").replace(/\s+/g, " ").trim()
      : "";
    const when = title.match(/\((\w{3})\/(\d{4})\)/);
    const local = [...(record.documents || []).map((doc) => doc.localPath), record.localPath].find((path) => path && !/\.txt$/i.test(path));
    const text = (record.documents || []).map((doc) => doc.localPath).find((path) => path && /\.txt$/i.test(path));
    const fileDate = file.match(/^(20\d{2})(\d{2})\d{2}/);
    return { record, title: untitled ? file + " (sem título na página oficial)" : title, kind, subject,
      sortKey: when ? when[2] + (mhtMonths[when[1].toLowerCase()] || "00") + (title.match(/#(\d+)/)?.[1] || "0").padStart(2, "0")
        : fileDate ? fileDate[1] + fileDate[2] + "00" : (title.match(/(\d{4})/)?.[1] || String(record.sourceUrl).match(/\/radar\/(20\d{2})\//)?.[1] || "0000"),
      local: local ? safeLink(local) : "", text: text ? safeLink(text) : "",
      key: normalize([title, subject, kind].join(" ")) };
  }).sort((a, b) => String(b.sortKey).localeCompare(String(a.sortKey)));
  return mhtLibrary.entries;
}

function renderMhtLibrary() {
  const panel = $("#mht-library");
  if (!panel) return;
  const visible = state.view === "monitoramento" && !state.query && !state.detailId && !state.pageId;
  panel.hidden = !visible;
  if (!visible) return;
  const entries = mhtEntries();
  const chips = $("#mht-chips");
  if (!chips.children.length) {
    for (const [label, kind] of [["Todos", ""], ["Alertas", "Alerta"], ["Informes", "Informe"], ["Relatórios de monitoramento", "Relatório de monitoramento"], ["Estudos e métodos", "Estudos e métodos"]]) {
      const count = kind ? entries.filter((entry) => entry.kind === kind).length : entries.length;
      const button = document.createElement("button"); button.type = "button"; button.className = "chip"; button.dataset.kind = kind;
      button.textContent = label + " (" + count + ")";
      button.onclick = () => { mhtLibrary.kind = kind; renderMhtLibrary(); };
      chips.append(button);
    }
  }
  chips.querySelectorAll("button").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.kind === mhtLibrary.kind)));
  const words = normalize($("#mht-search").value).split(/\s+/).filter(Boolean);
  const matches = entries.filter((entry) => (!mhtLibrary.kind || entry.kind === mhtLibrary.kind) && words.every((word) => entry.key.includes(word)));
  const list = $("#mht-list"); list.replaceChildren();
  for (const entry of matches) {
    const li = document.createElement("li");
    const badge = document.createElement("span"); badge.className = "badge info"; badge.textContent = entry.kind;
    const badges = document.createElement("div"); badges.className = "badges"; badges.append(badge);
    const title = document.createElement("p"); title.className = "society-report-title"; title.textContent = entry.title;
    li.append(badges, title);
    if (entry.subject) { const p = document.createElement("p"); p.className = "society-report-meta"; p.textContent = "Assunto: " + entry.subject + " (tirado do nome do arquivo; confira no PDF)"; li.append(p); }
    const actions = document.createElement("div"); actions.className = "actions";
    const label = entry.title + (entry.subject ? ", " + entry.subject : "");
    for (const [text, href, note] of [["Abrir PDF", entry.local, "cópia local"], ["Ler texto", entry.text, "texto extraído"], ["Fonte oficial", safeLink(entry.record.sourceUrl), "portal oficial"]]) {
      if (!href) continue;
      const a = document.createElement("a"); a.className = "btn"; a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer";
      a.textContent = text; a.setAttribute("aria-label", text + ": " + label + " (" + note + ", nova aba)"); actions.append(a);
    }
    li.append(actions); list.append(li);
  }
  $("#mht-status").textContent = matches.length ? (matches.length === 1 ? "1 publicação." : matches.length + " publicações, das mais recentes para as mais antigas.")
    : "Nenhuma publicação encontrada. Tente o nome da tecnologia ou da doença.";
}

function renderCeafDashboard() {
  const panel = $("#ceaf-dashboard");
  if (!panel || !state.data) return;
  const visible = state.view === "monitoramento" && !state.detailId;
  panel.hidden = !visible;
  if (!visible) return;
  const observation = state.data.ceafObservation;
  if (!observation) return;
  $("#ceaf-observation-note").textContent = `Captura do painel em ${observation.observed_on}; o estado padrão observado usa o filtro ${observation.default_filter.field}: ${observation.default_filter.value}.`;
  const scenario = $("#ceaf-scenario").value || "padrao";
  const metrics = $("#ceaf-metrics"); metrics.replaceChildren();
  const addMetric = (label, value, note = "") => {
    const card = document.createElement("section"); card.className = "ceaf-metric";
    const title = document.createElement("h4"); title.textContent = label;
    const number = document.createElement("p"); number.className = "ceaf-metric-value"; number.textContent = value;
    card.append(title, number);
    if (note) { const description = document.createElement("p"); description.className = "ceaf-metric-note"; description.textContent = note; card.append(description); }
    metrics.append(card);
  };
  if (scenario === "2019") {
    const example = observation.interactive_selection_example || {};
    const cards = example.cards_after_selection || {};
    const points = example.accessible_chart_points || {};
    addMetric("Usuários", Number(points.users_by_year).toLocaleString("pt-BR"), "Quantidade mostrada no ponto anual selecionado.");
    addMetric("Novos usuários", Number(points.new_users_by_year).toLocaleString("pt-BR"), "Valor acessível do gráfico no cenário de 2019.");
    addMetric("Mediana da idade no primeiro registro", `${cards.median_age_first_record ?? "—"} anos`);
    addMetric("Medicamento observado", points.medication || "Não informado");
    $("#ceaf-scenario-note").textContent = `Exemplo de interação observado em ${observation.observed_on}. Isto reproduz somente os indicadores registrados, não o filtro ao vivo completo.`;
  } else {
    const snapshot = observation.visible_aggregate_snapshot || {};
    addMetric("Usuários", snapshot.users_rounded || "Não informado", "Total arredondado no estado padrão observado.");
    addMetric("Mediana da idade no primeiro registro", `${snapshot.median_age_first_record ?? "—"} anos`);
    const [low, high] = snapshot.interquartile_age_range || [];
    addMetric("Faixa interquartil de idade", low != null && high != null ? `${low}–${high} anos` : "Não informada");
    const sex = snapshot.sex_counts_exact || {};
    addMetric("Masculino", `${Number(sex.Masculino?.users || 0).toLocaleString("pt-BR")} (${sex.Masculino?.percentage ?? "—"}%)`);
    addMetric("Feminino", `${Number(sex.Feminino?.users || 0).toLocaleString("pt-BR")} (${sex.Feminino?.percentage ?? "—"}%)`);
    const malePct = Math.max(0, Math.min(100, Number(sex.Masculino?.percentage || 0)));
    const femalePct = Math.max(0, Math.min(100, Number(sex.Feminino?.percentage || 0)));
    const bar = document.createElement("div"); bar.className = "ceaf-sex-bar"; bar.setAttribute("aria-hidden", "true");
    const male = document.createElement("span"); male.className = "ceaf-sex-male"; male.style.width = `${malePct}%`;
    const female = document.createElement("span"); female.className = "ceaf-sex-female"; female.style.width = `${femalePct}%`;
    bar.append(male, female); metrics.append(bar);
    $("#ceaf-scenario-note").textContent = `Fotografia agregada do estado padrão observado; os valores dependem da diretriz selecionada e podem mudar quando o painel é atualizado.`;
  }
  const topicList = $("#ceaf-topic-list"); topicList.replaceChildren();
  for (const topic of observation.chart_topics || []) { const item = document.createElement("li"); item.className = "ceaf-topic"; item.textContent = topic; topicList.append(item); }
  $("#ceaf-grain-note").textContent = `A captura mostrava seleção por ${(observation.time_grain_switch || []).join(" ou ").toLowerCase()} e dados de ${observation.observed_data_range_on_chart}.`;
  $("#ceaf-scope-note").textContent = `${String(observation.scope || "").replace(/[.\s]+$/, "")}. ${observation.static_data_export || ""}`;
  const links = $("#ceaf-source-links"); links.replaceChildren();
  const technicalLabels = ["Repositório técnico SABEIS/RebrATS", "Documentação técnica do ETL", "Artigo sobre a base"];
  const sources = [["Página oficial da CONITEC", observation.official_page], ["Abrir painel interativo no Power BI", observation.panel_url], ...(observation.technical_sources || []).map((url, index) => [technicalLabels[index] || "Fonte técnica", url])];
  for (const [label, href] of sources) { const url = safeLink(href); if (!url) continue; const link = document.createElement("a"); link.href = url; link.textContent = label; link.target = "_blank"; link.rel = "noopener noreferrer"; links.append(link); }
}

// Busca agrupada por tipo (sugestão de quem testou: separar relatórios, atas, gravações, consultas e relatórios para a sociedade,
// do mais recente para o mais antigo). A ordem dos grupos segue o pedido; os demais tipos vêm depois.
const RESULT_GROUPS = [
  { id: "relatorios", label: "Relatórios de recomendação" },
  { id: "atas", label: "Atas e pautas de reunião" },
  { id: "reunioes", label: "Reuniões e gravações" },
  { id: "consultas", label: "Consultas públicas" },
  { id: "sociedade", label: "Relatórios para a sociedade" },
  { id: "portarias", label: "Portarias e decisões" },
  { id: "tecnologias", label: "Tecnologias demandadas" },
  { id: "protocolos", label: "Protocolos clínicos (PCDT)" },
  { id: "noticias", label: "Notícias" },
  { id: "medicamentos", label: "Medicamentos e CID" },
  { id: "outros", label: "Outros documentos e páginas" },
];
const GROUP_PAGE = 5;

function resultGroup(record) {
  const type = String(record.type || "");
  const titleIsDate = /^\d{2}\/\d{2}\/\d{4}/.test(String(record.title || "").trim());
  const text = normalize(`${titleIsDate ? "" : record.title || ""} ${titleIsDate ? record.detail || "" : ""}`);
  const url = String(record.sourceUrl || record.localPath || "").toLowerCase();
  if (type === "Reunião" || type === "Vídeo") return "reunioes";
  if (/^Consulta /.test(type)) return "consultas";
  if (type === "Tecnologia demandada") return "tecnologias";
  if (type === "Notícia") return "noticias";
  if (type === "Medicamento/CID") return "medicamentos";
  if (/para (a )?sociedade/.test(text) || /\/sociedade\/|resoc/.test(url)) return "sociedade";
  if (/^Recomendação/.test(type)) return "relatorios";
  if (/\bportaria\b|\bdecisao\b/.test(text) || /\/portaria\//.test(url)) return "portarias";
  if (/\bata\b|\batas\b|\bpauta/.test(text)) return "atas";
  if (/contribuic|experiencia (ou|e) opiniao|tecnico-cientifico/.test(text)) return "consultas";
  if (/^(PCDT|Documento PCDT|DDT|Protocolo de uso|Diretriz brasileira)/.test(type) || /\bpcdt\b/.test(text)) return /relatorio/.test(text) ? "relatorios" : "protocolos";
  if (type === "Documento" && /relatorio/.test(text)) return "relatorios";
  return "outros";
}

function recordDateKey(record) {
  const value = String(record.date || "");
  const br = value.match(/(\d{2})\/(\d{2})\/(\d{4})/);
  if (br) return br[3] + br[2] + br[1];
  const iso = value.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return iso[1] + iso[2] + iso[3];
  return /^\d{4}$/.test(String(record.year || "")) ? `${record.year}0000` : "";
}

function sortGroupRecords(id, records) {
  // Reuniões: a data guardada é a da captura, então o número da reunião é o que indica a mais recente.
  const meetingNumber = (record) => Number(String(record.title || "").match(/(\d+)\s*ª/)?.[1] || 0);
  return records.map((record, index) => ({ record, index })).sort((a, b) =>
    (id === "reunioes" ? meetingNumber(b.record) - meetingNumber(a.record) : 0)
    || recordDateKey(b.record).localeCompare(recordDateKey(a.record))
    || a.index - b.index).map(({ record }) => record);
}

function renderGroupedResults(list, explanationQuery) {
  let nav = $("#result-groups-nav");
  if (!nav) {
    nav = document.createElement("nav"); nav.id = "result-groups-nav"; nav.className = "result-groups-nav";
    nav.setAttribute("aria-label", "Resultados por tipo");
    list.before(nav);
  }
  const buckets = new Map(RESULT_GROUPS.map(({ id }) => [id, []]));
  for (const record of state.hits) buckets.get(resultGroup(record)).push(record);
  const groups = RESULT_GROUPS.filter(({ id }) => buckets.get(id).length);
  if (groups.length < 2) { nav.hidden = true; nav.replaceChildren(); return false; }
  state.groupShown ||= {};
  const intro = document.createElement("p"); intro.className = "result-groups-intro";
  intro.textContent = "Resultados separados por tipo, do mais recente para o mais antigo. Ir para:";
  const chips = document.createElement("ul"); chips.className = "result-groups-chips";
  for (const group of groups) {
    const records = sortGroupRecords(group.id, buckets.get(group.id));
    const shown = state.groupShown[group.id] || GROUP_PAGE;
    const headingId = `grupo-${group.id}`;
    const chipItem = document.createElement("li");
    const chip = document.createElement("button"); chip.type = "button"; chip.className = "result-group-chip";
    chip.textContent = `${group.label} (${records.length.toLocaleString("pt-BR")})`;
    chip.addEventListener("click", () => { const target = document.getElementById(headingId); target?.scrollIntoView({ block: "start" }); target?.focus({ preventScroll: true }); });
    chipItem.append(chip); chips.append(chipItem);

    const section = document.createElement("li"); section.className = "result-group";
    const heading = document.createElement("h3"); heading.id = headingId; heading.tabIndex = -1; heading.className = "result-group-heading";
    heading.textContent = group.label;
    const count = document.createElement("span"); count.className = "result-group-count";
    count.textContent = `${records.length.toLocaleString("pt-BR")} resultado${records.length === 1 ? "" : "s"}${records.length > shown ? ` · exibindo ${shown}` : ""}`;
    heading.append(" ", count);
    const items = document.createElement("ol"); items.className = "results-list result-group-list"; items.setAttribute("aria-labelledby", headingId);
    records.slice(0, shown).forEach((record) => items.append(resultItem(record, explanationQuery, "h4")));
    section.append(heading, items);
    if (records.length > shown) {
      const more = document.createElement("button"); more.type = "button"; more.className = "button button-secondary result-group-more";
      const next = Math.min(10, records.length - shown);
      more.textContent = `Mostrar mais ${next} em ${group.label}`;
      more.addEventListener("click", () => {
        state.groupShown[group.id] = shown + 10;
        renderResults();
        document.querySelectorAll(`#grupo-${group.id} ~ ol > li`)[shown]?.querySelector("a, button")?.focus();
      });
      section.append(more);
    }
    list.append(section);
  }
  nav.replaceChildren(intro, chips); nav.hidden = false;
  return true;
}

function displayTitle(record) {
  const title = String(record.title || "").trim();
  return /^\d{2}\/\d{2}\/\d{4}/.test(title) && record.detail ? String(record.detail) : title;
}

function currentSortOrder() {
  return sortableViews.has(state.view) ? (state.sort || defaultSort[state.view] || "") : "";
}

function applySortOrder() {
  const order = currentSortOrder();
  if (!order) return;
  const collator = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });
  const byTitle = (a, b) => collator.compare(displayTitle(a), displayTitle(b));
  const byDate = (a, b) => recordDateKey(a).localeCompare(recordDateKey(b));
  if (order === "az") state.hits.sort(byTitle);
  else if (order === "za") state.hits.sort((a, b) => byTitle(b, a));
  else if (order === "recentes") state.hits.sort((a, b) => byDate(b, a) || byTitle(a, b));
  else if (order === "antigos") state.hits.sort((a, b) => (recordDateKey(a) ? 0 : 1) - (recordDateKey(b) ? 0 : 1) || byDate(a, b) || byTitle(a, b));
}

function syncSortControl(grouped) {
  const box = $("#result-sort"); if (!box) return;
  const visible = sortableViews.has(state.view) && !grouped && !state.detailId && state.hits.length > 1;
  box.hidden = !visible;
  if (visible) $("#sort-order").value = currentSortOrder();
}

function firstLetter(record) {
  const letter = displayTitle(record).normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().charAt(0).toUpperCase();
  return /[A-Z]/.test(letter) ? letter : "#";
}

// Biblioteca de diretrizes em ordem alfabética: índice por letra que leva ao primeiro título de cada letra.
function renderLetterIndex(list) {
  let nav = $("#library-letters");
  const active = state.view === "diretrizes" && currentSortOrder() === "az" && !state.detailId && state.hits.length > 1;
  if (!active) { if (nav) { nav.hidden = true; nav.replaceChildren(); } return; }
  if (!nav) {
    nav = document.createElement("nav"); nav.id = "library-letters"; nav.className = "library-letters";
    nav.setAttribute("aria-label", "Índice alfabético da biblioteca");
    list.before(nav);
  }
  const seen = new Set();
  [...list.children].forEach((item, index) => {
    const letter = firstLetter(state.hits[index] || {});
    if (seen.has(letter)) return;
    seen.add(letter); item.id = `letra-${letter === "#" ? "outros" : letter}`; item.tabIndex = -1;
  });
  const label = document.createElement("p"); label.className = "library-letters-label"; label.textContent = "Ir para a letra:";
  const letters = document.createElement("ul"); letters.className = "library-letters-list";
  for (const letter of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
    const li = document.createElement("li");
    if (seen.has(letter)) {
      const button = document.createElement("button"); button.type = "button"; button.textContent = letter;
      button.setAttribute("aria-label", `Ir para os títulos com a letra ${letter}`);
      button.addEventListener("click", () => { const target = document.getElementById(`letra-${letter}`); target?.scrollIntoView({ block: "start" }); target?.focus({ preventScroll: true }); });
      li.append(button);
    } else {
      const span = document.createElement("span"); span.textContent = letter; span.setAttribute("aria-hidden", "true"); li.append(span);
    }
    letters.append(li);
  }
  nav.replaceChildren(label, letters); nav.hidden = false;
}

function resultItem(record, explanationQuery, headingTag = "h3") {
  if (state.view === "tecnologias" && record.type === "Tecnologia demandada") return technologyTile(record);
  if (state.view === "recomendacoes" && record.type === "Recomendação") return recommendationTile(record);
  if (state.view === "reunioes" && record.type === "Reunião") return meetingTile(record);
  if (state.view === "noticias" && record.type === "Notícia" && !state.query) return newsTile(record);
  if (state.view === "documentos" && viewTypes.documentos.includes(record.type) && !state.query) return documentTile(record);
  const item = document.createElement("li"); item.className = "result-card";
  const imageUrl = safeLink(record.imagePath);
  if (imageUrl) {
    const figure = document.createElement("figure"); figure.className = "result-image";
    const image = document.createElement("img"); image.src = imageUrl; image.alt = record.imageAlt || ""; image.loading = "lazy"; image.decoding = "async";
    figure.append(image); item.append(figure);
  }
  const meta = document.createElement("div"); meta.className = "result-meta";
  const type = document.createElement("span"); type.className = "result-type"; type.textContent = record.type; meta.append(type);
  for (const value of [record.year, record.date ? (record.type === "Tecnologia demandada" ? formatDateLabel(record.date) : record.date) : "", record.area].filter(Boolean)) { const span = document.createElement("span"); span.textContent = value; meta.append(span); }
  item.append(meta);
  if (viewTypes.documentos.includes(record.type)) {
    const info = document.createElement("p"); info.className = "document-result-info";
    info.textContent = `${documentFormats(record).join(", ")} · ${hasLocalDocument(record) ? "Cópia local associada" : "Referência sem cópia local nesta captura"}`;
    item.append(info);
  }
  const explanation = explainMatch(record, explanationQuery);
  if (explanation) {
    const match = document.createElement("p");
    match.className = "result-match";
    match.textContent = explanation;
    item.append(match);
  }
  const heading = document.createElement(headingTag);
  const anchor = document.createElement("a");
  anchor.href = `#registro=${encodeURIComponent(record.id)}`;
  const titleIsDate = /^\d{2}\/\d{2}\/\d{4}$/.test(String(record.title || "").trim()) && record.detail;
  anchor.textContent = titleIsDate ? record.detail : (record.title || "Registro sem título");
  heading.append(anchor);
  item.append(heading);
  if (record.type === "Tecnologia demandada") {
    const fields = [
      ["Origem", record.origin], ["Data do protocolo", formatDateLabel(record.protocolDate)],
      ["Tipo de tecnologia", record.technologyType], ["Tema da saúde", record.healthTopic],
      ["Demandante", record.area], ["Status", record.status], ["Indicação", record.indication],
      ["Motivo da solicitação", record.requestReason], ["Data da decisão", formatDateLabel(record.decisionDate)],
    ].filter(([, value]) => value);
    const details = document.createElement("dl"); details.className = "technology-result-fields";
    for (const [label, value] of fields) { const term = document.createElement("dt"); term.textContent = label; const description = document.createElement("dd"); description.textContent = value; details.append(term, description); }
    item.append(details);
  } else if (record.detail && !titleIsDate) { const p = document.createElement("p"); p.textContent = record.detail; item.append(p); }
  const actions = document.createElement("div"); actions.className = "result-actions";
  const seenLinks = new Set();
  for (const doc of (record.documents || []).slice(0, 5)) {
    const officialLink = /^Abrir (?:painel|página) oficial/i.test(doc.label || "");
    const href = safeLink(officialLink ? doc.url : doc.localPath || doc.url); if (!href) continue;
    const linkKey = href + "|" + (doc.label || ""); if (seenLinks.has(linkKey)) continue; seenLinks.add(linkKey);
    const a = document.createElement("a"); a.href = href; a.textContent = doc.label || "Abrir documento";
    // Alguns registros rotulam o PDF original como "texto extraído": o rótulo segue o arquivo real.
    const rawPdf = doc.localPath && /\.pdf/i.test(doc.localPath) && !/\.(?:txt|json)$/i.test(doc.localPath) && /^Ler texto extraído/i.test(doc.label || "");
    if (rawPdf) { a.textContent = "Baixar PDF original"; a.setAttribute("download", ""); }
    else if (doc.localPath && !doc.openInline && !officialLink) a.setAttribute("download", "");
    else { a.target = "_blank"; a.rel = "noopener noreferrer"; const announcement = document.createElement("span"); announcement.className = "visually-hidden"; announcement.textContent = " (abre em nova aba)"; a.append(announcement); }
    actions.append(a);
  }
  if (actions.childElementCount) item.append(actions);
  return item;
}

function renderResults() {
  state.detailId = null;
  $("#record-detail").hidden = true;
  $("#page-detail").hidden = true;
  $("#results-title").hidden = false;
  const list = $("#search-results"); list.replaceChildren();
  const records = state.hits.slice(0, (state.view === "diretrizes" && currentSortOrder() === "az") || state.view === "legislacao" ? state.hits.length : state.shown);
  const correctionMap = new Map(state.searchCorrections.map(({ from, to }) => [from, to]));
  const explanationQuery = correctionMap.size
    ? normalize(state.query).split(/\s+/).map((word) => correctionMap.get(word) || word).join(" ")
    : state.query;
  list.classList.toggle("technology-grid", !state.query && ["tecnologias", "recomendacoes", "reunioes", "noticias", "documentos"].includes(state.view));
  const grouped = Boolean(state.query) && renderGroupedResults(list, explanationQuery);
  if (!grouped && $("#result-groups-nav")) { $("#result-groups-nav").hidden = true; $("#result-groups-nav").replaceChildren(); }
  if (!grouped) for (const record of records) list.append(resultItem(record, explanationQuery));
  renderLetterIndex(list);
  syncSortControl(grouped);
  const showing = grouped ? state.hits.length : records.length;
  const dashboardVisible = state.view === "andamento" && !state.query;
  const correctionNote = state.searchCorrections.length
    ? ` · busca aproximada: ${state.searchCorrections.map(({ from, to }) => `“${from}” → “${to}”`).join(", ")}`
    : "";
  $("#project-dashboard").hidden = !dashboardVisible;
  $("#result-count").textContent = dashboardVisible
    ? "Painel do projeto · visão geral do inventário e das tarefas"
    : `${state.hits.length.toLocaleString("pt-BR")} resultado${state.hits.length === 1 ? "" : "s"}${grouped ? ` em ${list.children.length} tipos` : state.hits.length ? ` · exibindo ${showing}` : ""}${correctionNote}`;
  const browserCount = renderConsultationBrowser();
  renderNumbersDashboard();
  const deadlineCount = renderConsultationDeadlines();
  const deadlinesVisible = deadlineCount !== null || browserCount !== null;
  renderProtocolDirectory();
  renderRecommendationFilters();
  renderMeetingMaterialFilters();
  renderTechnologyDirectory();
  renderCeafDashboard();
  renderMhtLibrary();
  renderContentLibrary();
  renderTransparencyDirectory();
  renderInstitutionalDirectory();
  renderCatalogGuide();
  renderParticipationDirectory();
  renderAtsDirectory();
  const glossaryCount = renderGlossaryDirectory();
  renderFlowDirectory();
  renderSubmissionGuide();
  renderDocumentLibrary();
  renderLocalSiteMap();
  const siteMapCount = renderSiteMap();
  const siteMapVisible = state.view === "mapa" && !state.query && !state.detailId;
  const protocolDirectoryVisible = state.view === "protocolos" && !state.query && !state.type && !state.year && !state.detailId;
  const transparencyDirectoryVisible = state.view === "acesso" && !state.query && !state.detailId;
  const participationDirectoryVisible = state.view === "participacao" && !state.query && !state.detailId;
  const atsDirectoryVisible = state.view === "ats" && !state.query && !state.detailId;
  const glossaryVisible = state.view === "glossario" && !state.query && !state.detailId;
  const flowDirectoryVisible = state.view === "fluxo" && !state.query && !state.type && !state.year && !state.detailId;
  const submissionGuideVisible = state.view === "submissao" && !state.query && !state.type && !state.year && !state.detailId;
  if (deadlineCount !== null) $("#result-count").textContent = deadlineCount.toLocaleString("pt-BR") + " consultas vigentes na captura";
  if (browserCount !== null) $("#result-count").textContent = consultationEntries().length.toLocaleString("pt-BR") + " consultas públicas no acervo";
  if (protocolDirectoryVisible) {
    const protocolCount = state.data.records.filter((record) => record.type === "PCDT").length;
    const medicationCount = state.data.records.filter((record) => record.type === "Medicamento/CID").length;
    $("#result-count").textContent = protocolCount.toLocaleString("pt-BR") + " PCDT · " + medicationCount.toLocaleString("pt-BR") + " registros Medicamento/CID";
  }
  if (state.view === "inicio" && !state.query) $("#result-count").textContent = "Use a busca ou escolha um caminho para explorar o conteúdo.";
  if (flowDirectoryVisible) $("#result-count").textContent = `${state.data.records.filter((record) => record.type === "Etapa do fluxo de incorporação").length} etapas descritas na captura oficial`;
  if (submissionGuideVisible) $("#result-count").textContent = "Guia local de conferência · protocolo feito somente no serviço oficial";
  if (siteMapVisible) $("#result-count").textContent = `${siteMapCount.toLocaleString("pt-BR")} páginas no mapa do site`;
  if (glossaryVisible) $("#result-count").textContent = `${glossaryCount} cartões originais do glossário`;
  list.hidden = dashboardVisible || deadlinesVisible || protocolDirectoryVisible || transparencyDirectoryVisible || participationDirectoryVisible || atsDirectoryVisible || glossaryVisible || flowDirectoryVisible || submissionGuideVisible || siteMapVisible || (!state.query && state.view === "inicio") || showing === 0;
  $("#empty-state").hidden = dashboardVisible || deadlinesVisible || protocolDirectoryVisible || transparencyDirectoryVisible || participationDirectoryVisible || atsDirectoryVisible || glossaryVisible || flowDirectoryVisible || submissionGuideVisible || siteMapVisible || state.view === "inicio" && !state.query || state.hits.length > 0;
  $("#load-more").hidden = deadlinesVisible || protocolDirectoryVisible || atsDirectoryVisible || glossaryVisible || flowDirectoryVisible || submissionGuideVisible || siteMapVisible || showing >= state.hits.length || (!state.query && state.view === "inicio");
  syncHomeVisibility();
  renderSectionOverview();
  renderSectionFacets();
}

function clearDetailRoute() {
  state.detailId = null;
  $("#record-detail").hidden = true;
  $("#page-detail").hidden = true;
  $("#results-title").hidden = false;
  $("#view-label").textContent = state.sectionTitle[0];
  $("#results-title").textContent = state.sectionTitle[1];
  document.title = baseDocumentTitle;
  if (location.hash.startsWith("#registro=")) history.replaceState(null, "", `${location.pathname}${location.search}`);
}

function clearPageRoute() {
  state.pageId = null;
  state.pageQuery = "";
  state.pageShown = 20;
  $("#page-detail").hidden = true;
  if (location.hash.startsWith("#pagina=")) history.replaceState(null, "", `${location.pathname}${location.search}`);
}

function renderPageRelatedResults(page) {
  const root = $("#page-related-results");
  root.replaceChildren();
  const query = normalize($("#page-related-search").value);
  state.pageQuery = query;
  const related = (page.relatedRecordIds || []).map((id) => state.recordById.get(id)).filter(Boolean);
  const matches = related.filter((record) => !query || normalize([record.title, record.type, record.year, record.date, record.area, record.detail, record.searchText].join(" ")).includes(query));
  for (const record of matches.slice(0, state.pageShown)) {
    const item = document.createElement("li"); item.className = "page-related-item";
    const title = document.createElement("a"); title.href = `#registro=${encodeURIComponent(record.id)}`; title.textContent = record.title || "Registro sem título";
    const type = document.createElement("span"); type.className = "result-type"; type.textContent = record.type || "Registro";
    const detail = document.createElement("p"); detail.textContent = record.detail || [record.year, record.date, record.area].filter(Boolean).join(" · ");
    item.append(type, title); if (detail.textContent) item.append(detail); root.append(item);
  }
  $("#page-related-status").textContent = `${matches.length.toLocaleString("pt-BR")} de ${related.length.toLocaleString("pt-BR")} registros associados${query ? " correspondem ao filtro" : ""}.`;
  $("#page-related-more").hidden = matches.length <= state.pageShown;
}

function renderPageDetail(page) {
  state.pageId = page.id;
  state.detailId = null;
  const article = $("#page-detail");
  article.hidden = false;
  $("#record-detail").hidden = true;
  $("#search-results").hidden = true;
  syncHomeVisibility();
  $("#project-dashboard").hidden = true;
  $("#site-map").hidden = true;
  $("#section-overview").hidden = true;
  $("#section-facets").hidden = true;
  document.querySelectorAll(".protocol-directory,.recommendation-filters,.meeting-material-filters,.transparency-directory,.participation-directory,.ats-directory,.flow-directory,.submission-guide,.document-library,.consultation-deadlines,.technology-filters,.ceaf-dashboard").forEach((element) => { element.hidden = true; });
  $("#empty-state").hidden = true;
  $("#load-more").hidden = true;
  $("#view-label").textContent = page.area || "Página inventariada";
  $("#results-title").textContent = page.title || "Página da CONITEC";
  $("#results-title").hidden = false;
  $("#result-count").textContent = "Ficha local da página";
  document.title = `${page.title || "Página"} — CONITEC`;
  const meta = $("#page-detail-meta"); meta.replaceChildren();
  for (const value of [page.area, page.pageType, page.status, page.observedOn ? `Captura: ${formatPtDate(page.observedOn)}` : ""].filter(Boolean)) { const span = document.createElement("span"); span.textContent = value.replaceAll("_", " "); meta.append(span); }
  const note = $("#page-detail-note"); note.replaceChildren();
  if (page.note) {
    const details = document.createElement("details"); details.className = "page-inventory-observation";
    const summary = document.createElement("summary"); summary.textContent = "Abrir observação e proveniência da captura";
    const body = document.createElement("p"); body.textContent = page.note;
    details.append(summary, body); note.append(details);
  } else {
    const p = document.createElement("p"); p.textContent = "Esta rota consta no inventário. Não há observação textual adicional nesta captura."; note.append(p);
  }
  const official = $("#page-detail-official"); official.href = safeLink(page.url) || "#";
  $("#page-related-search").value = ""; state.pageShown = 20;
  renderPageRelatedResults(page);
  $("#results-title").focus();
}

function renderRecordDetail(record) {
  state.detailId = record.id;
  state.pageId = null;
  const article = $("#record-detail");
  article.replaceChildren();
  article.hidden = false;
  $("#page-detail").hidden = true;
  $("#section-overview").hidden = true;
  $("#section-facets").hidden = true;
  $("#site-map").hidden = true;
  $("#protocol-directory").hidden = true;
  $("#recommendation-filters").hidden = true;
  $("#meeting-material-filters").hidden = true;
  $("#transparency-directory").hidden = true;
  $("#participation-directory").hidden = true;
  $("#ats-directory").hidden = true;
  $("#flow-directory").hidden = true;
  $("#submission-guide").hidden = true;
  $("#document-library").hidden = true;
  $("#consultation-deadlines").hidden = true;
  $("#technology-filters").hidden = true;
  $("#ceaf-dashboard").hidden = true;
  syncHomeVisibility();
  $("#search-results").hidden = true;
  $("#empty-state").hidden = true;
  $("#load-more").hidden = true;
  $("#view-label").textContent = record.type || "Registro";
  $("#results-title").textContent = record.title || "Registro sem título";
  $("#results-title").hidden = false;
  $("#result-count").textContent = "Detalhe do conteúdo";
  document.title = `${record.title || "Registro"} — CONITEC`;

  const back = document.createElement("a");
  back.className = "detail-back";
  back.href = "#results-title";
  back.textContent = "Voltar aos resultados";
  article.append(back);

  const meta = document.createElement("div");
  meta.className = "detail-meta";
  for (const value of [record.type, record.year, record.date, record.area].filter(Boolean)) {
    const span = document.createElement("span");
    span.textContent = value;
    meta.append(span);
  }
  article.append(meta);
  if (record.type === "Consulta vigente" || record.type === "Consulta encerrada") {
    const card = consultationCard(record, "Andamento da consulta");
    const status = document.createElement("p");
    status.className = "consultation-observation";
    status.textContent = consultationStatus(record);
    const follow = document.createElement("a");
    follow.className = "btn";
    follow.href = "#acompanhar=" + encodeURIComponent(record.id);
    follow.textContent = "Acompanhar na página inicial";
    card.querySelector(".actions").append(follow);
    card.append(status);
    article.append(card);
  }

  if (record.imagePath) {
    const imageUrl = safeLink(record.imagePath);
    if (imageUrl) {
      const figure = document.createElement("figure");
      figure.className = "detail-image";
      const image = document.createElement("img");
      image.src = imageUrl;
      image.alt = record.imageAlt || "";
      image.loading = "lazy";
      image.decoding = "async";
      figure.append(image);
      article.append(figure);
    }
  }
  if (record.detail) {
    const summary = document.createElement("p");
    summary.className = "detail-summary";
    summary.textContent = record.detail;
    article.append(summary);
  }
  if (record.aggregateSnapshot && typeof record.aggregateSnapshot === "object") {
    const section = document.createElement("section");
    section.className = "aggregate-evidence";
    const heading = document.createElement("h3");
    heading.textContent = "Métricas agregadas observadas";
    section.append(heading);
    const scope = document.createElement("p");
    const filter = record.observationFilter || {};
    scope.textContent = `Captura de ${record.observationDate || "data não informada"}; filtro ${filter.field || "observado"}: ${filter.value || "não informado"}. Valores dinâmicos do painel, apresentados como fotografia datada.`;
    section.append(scope);
    const definitionList = document.createElement("dl");
    definitionList.className = "aggregate-metrics";
    const snapshot = record.aggregateSnapshot;
    const addMetric = (label, value) => {
      const term = document.createElement("dt");
      term.textContent = label;
      const description = document.createElement("dd");
      description.textContent = value;
      definitionList.append(term, description);
    };
    addMetric("Quantidade de usuários", snapshot.users_rounded || "Não disponível");
    addMetric("Mediana da idade no primeiro registro", `${snapshot.median_age_first_record} anos`);
    addMetric("Mediana de idade", `${snapshot.median_age} anos`);
    if (Array.isArray(snapshot.interquartile_age_range)) {
      addMetric("Intervalo interquartil de idade", `${snapshot.interquartile_age_range[0]}–${snapshot.interquartile_age_range[1]} anos`);
    }
    for (const [key, label] of [["masculino", "Masculino"], ["feminino", "Feminino"]]) {
      const value = snapshot.sex?.[key];
      if (value) addMetric(`Usuários — ${label}`, `${Number(value.users).toLocaleString("pt-BR")} (${Number(value.percentage).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%)`);
    }
    section.append(definitionList);

    if (record.interactionExample && typeof record.interactionExample === "object") {
      const interactionHeading = document.createElement("h4");
      interactionHeading.textContent = "Exemplo de filtro cruzado";
      section.append(interactionHeading);
      const interaction = record.interactionExample;
      const interactionDescription = document.createElement("p");
      interactionDescription.textContent = `Ao selecionar ${interaction.selected_year} no gráfico anual, os outros visuais também mudaram. Os cartões mostraram ${interaction.cards_after_selection.users_rounded} usuários, mediana de ${interaction.cards_after_selection.median_age_first_record} anos no primeiro registro e mediana de idade de ${interaction.cards_after_selection.median_age} anos.`;
      section.append(interactionDescription);
      const points = interaction.accessible_chart_points || {};
      const pointList = document.createElement("ul");
      pointList.className = "aggregate-points";
      for (const [label, value] of [["Usuários no ponto anual", points.users_by_year], ["Novos usuários no ano", points.new_users_by_year], ["Medicamento visível", points.medication]]) {
        if (value !== undefined && value !== "") {
          const item = document.createElement("li");
          item.textContent = `${label}: ${typeof value === "number" ? value.toLocaleString("pt-BR") : value}`;
          pointList.append(item);
        }
      }
      section.append(pointList);
      const resetNote = document.createElement("p");
      resetNote.className = "aggregate-note";
      resetNote.textContent = interaction.reset_behavior || "A seleção pode ser desfeita no painel.";
      section.append(resetNote);
    }
    article.append(section);
  }
  if (record.localPath) {
    const localUrl = safeLink(record.localPath);
    if (localUrl) {
      const fileLink = document.createElement("a");
      fileLink.className = "detail-primary-file";
      fileLink.href = localUrl;
      fileLink.textContent = "Abrir arquivo salvo localmente";
      article.append(fileLink);
    }
  }

  const documents = (record.documents || []).filter((doc) => doc && (doc.localPath || doc.url));
  if (documents.length) {
    let documentsContainer = article;
    if (documents.length > 20) {
      const disclosure = document.createElement("details");
      disclosure.className = "detail-documents-disclosure";
      const summary = document.createElement("summary");
      summary.textContent = `Mostrar ${documents.length.toLocaleString("pt-BR")} documentos e links`;
      disclosure.append(summary);
      article.append(disclosure);
      documentsContainer = disclosure;
    } else {
      const heading = document.createElement("h3");
      heading.textContent = `Documentos e links (${documents.length})`;
      article.append(heading);
    }
    const list = document.createElement("ul");
    list.className = "detail-documents";
    for (const doc of documents) {
      const item = document.createElement("li");
      const officialLink = /^Abrir (?:painel|página) oficial/i.test(doc.label || "");
      const href = safeLink(officialLink ? doc.url : doc.localPath || doc.url);
      if (href) {
        const link = document.createElement("a");
        link.href = href;
        link.textContent = doc.label || "Abrir documento";
        if (!doc.localPath || doc.openInline || officialLink) {
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          const note = document.createElement("span");
          note.className = "visually-hidden";
          note.textContent = " (abre em nova aba)";
          link.append(note);
        }
        item.append(link);
        if (doc.localPath && !officialLink) {
          const localNote = document.createElement("span");
          localNote.className = "file-note";
          localNote.textContent = "Arquivo local";
          item.append(localNote);
        }
      } else {
        item.textContent = `${doc.label || "Documento"} — link não disponível nesta captura`;
      }
      list.append(item);
    }
    documentsContainer.append(list);
  }

  renderTechnologyJourney(record, article);

  if (record.type === "Consulta vigente" && Array.isArray(record.participationGuidance) && record.participationGuidance.length) {
    const heading = document.createElement("h3");
    heading.textContent = "Orientações para participar";
    article.append(heading);
    const list = document.createElement("ul");
    list.className = "detail-documents";
    for (const guidance of record.participationGuidance) {
      const item = document.createElement("li");
      item.textContent = guidance;
      list.append(item);
    }
    article.append(list);
  }

  const relatedRecords = record.related || [];
  if (relatedRecords.length) {
    const heading = document.createElement("h3");
    heading.textContent = "Registros relacionados";
    article.append(heading);
    const disclosure = document.createElement("details");
    disclosure.className = "related-disclosure";
    const summary = document.createElement("summary");
    summary.textContent = `Mostrar ${relatedRecords.length.toLocaleString("pt-BR")} ${relatedRecords.length === 1 ? "registro relacionado" : "registros relacionados"}`;
    disclosure.append(summary);
    const list = document.createElement("ul");
    list.className = "related-list";
    for (const related of relatedRecords) {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = `#registro=${encodeURIComponent(related.id)}`;
      link.textContent = related.title || "Abrir registro relacionado";
      item.append(link);
      const type = document.createElement("span");
      type.className = "related-type";
      type.textContent = related.relationLabel || related.type || "Registro";
      item.append(type);
      if (related.detail && related.detail !== related.title) {
        const description = document.createElement("div");
        description.className = "related-description";
        description.textContent = related.detail;
        item.append(description);
      }
      list.append(item);
    }
    disclosure.append(list);
    article.append(disclosure);
  }

  const candidateRelated = record.candidateRelated || [];
  if (candidateRelated.length) {
    const section = document.createElement("section");
    section.className = "candidate-related-section";
    const heading = document.createElement("h3");
    heading.textContent = "Sugestões de vínculo não confirmadas";
    const explanation = document.createElement("p");
    explanation.textContent = "Estas sugestões vieram de coincidências de título, ano ou indicação. A revisão local não encontrou identificador compartilhado nem referência explícita que confirme o vínculo. Consulte a fonte oficial antes de associar os registros.";
    const list = document.createElement("ul");
    list.className = "related-list";
    for (const candidate of candidateRelated) {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = `#registro=${encodeURIComponent(candidate.id)}`;
      link.textContent = candidate.title || "Abrir possível correspondência";
      item.append(link);
      const type = document.createElement("span");
      type.className = "related-type";
      type.textContent = `${candidate.type || "Registro"} · não confirmado`;
      item.append(type);
      if (candidate.detail && candidate.detail !== candidate.title) {
        const description = document.createElement("p");
        description.className = "related-description";
        description.textContent = candidate.detail;
        item.append(description);
      }
      list.append(item);
    }
    section.append(heading, explanation, list);
    article.append(section);
  }

  if (record.searchText) {
    const heading = document.createElement("h3");
    heading.textContent = record.type === "Notícia" ? "Texto integral" : record.type === "Pergunta e resposta ATS" ? "Perguntas, respostas e referências" : "Conteúdo indexado";
    article.append(heading);
    const body = document.createElement("div");
    body.className = "detail-body";
    for (const paragraph of String(record.searchText).split(/\n{2,}/).map((part) => part.trim()).filter(Boolean)) {
      const p = document.createElement("p");
      p.textContent = paragraph;
      body.append(p);
    }
    if (record.type === "Pergunta e resposta ATS") {
      const disclosure = document.createElement("details");
      disclosure.className = "faq-content-disclosure";
      const summary = document.createElement("summary");
      summary.textContent = `Ler conteúdo completo da captura (${formatPtDate(record.dataVintage || record.date || "")})`;
      disclosure.append(summary, body);
      article.append(disclosure);
    } else {
      article.append(body);
    }
  }

  if (record.sourceUrl) {
    const sourceUrl = safeLink(record.sourceUrl);
    if (sourceUrl) {
      const source = document.createElement("p");
      source.className = "detail-source";
      const label = document.createElement("span");
      label.textContent = "Fonte oficial: ";
      const link = document.createElement("a");
      link.href = sourceUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Abrir página de origem";
      const note = document.createElement("span");
      note.className = "visually-hidden";
      note.textContent = " (abre em nova aba)";
      link.append(note);
      source.append(label, link);
      article.append(source);
    }
  }
  $("#results-title").focus();
}

function renderLocationRoute() {
  if (!state.data) return;
  const match = location.hash.match(/^#registro=([^&]+)/);
  const pageMatch = location.hash.match(/^#pagina=([^&]+)/);
  const section = location.hash.match(/^#secao=([^&]+)/);
  const tracked = location.hash.match(/^#acompanhar=([^&]+)/);
  if (tracked) {
    const record = state.recordById.get(decodeURIComponent(tracked[1]));
    if (state.detailId || state.pageId) { clearDetailRoute(); clearPageRoute(); }
    if ($("#search-input").value.trim()) $("#search-input").value = "";
    if (state.view !== "inicio") setView("inicio", { recordHistory: false, focus: false });
    else syncHomeVisibility();
    if (record && /^Consulta (vigente|encerrada)$/.test(record.type)) {
      if (state.journeyId !== record.id) trackConsultation(record);
      requestAnimationFrame(() => {
        $("#home-featured-technology").scrollIntoView({ block: "start" });
        $("#home-journey-card .consultation-topic").focus({ preventScroll: true });
      });
    }
    return;
  }
  if (match) {
    const id = decodeURIComponent(match[1]);
    const record = state.data.records.find((item) => item.id === id);
    if (record) renderRecordDetail(record);
    else {
      clearDetailRoute();
      $("#result-count").textContent = "Registro não encontrado nesta captura";
    }
  } else if (pageMatch) {
    const id = decodeURIComponent(pageMatch[1]);
    const page = state.data.siteMap.find((item) => item.id === id);
    if (page) renderPageDetail(page);
    else {
      clearPageRoute();
      $("#result-count").textContent = "Página não encontrada neste inventário";
    }
  } else if (section) {
    setView(decodeURIComponent(section[1]), { recordHistory: false, focus: false });
  } else if (state.detailId || state.pageId) {
    clearDetailRoute();
    clearPageRoute();
    renderResults();
    $("#results-title").focus();
  } else if (state.view !== "inicio") {
    setView("inicio", { recordHistory: false, focus: false });
  }
}

async function runSearch(announce = true) {
  if (!state.data) return;
  const runId = ++state.searchRun;
  state.query = $("#search-input").value.trim();
  state.searchCorrections = [];
  state.type = $("#type-filter").value;
  state.year = $("#year-filter").value;
  state.technologyStatus = $("#technology-status-filter")?.value || "";
  state.technologyKind = $("#technology-kind-filter")?.value || "";
  state.technologyTopic = $("#technology-topic-filter")?.value || "";
  state.documentFormat = $("#document-format-filter")?.value || "";
  state.documentAvailability = $("#document-availability-filter")?.value || "";
  if (state.query) {
    $("#search-results").setAttribute("aria-busy", "true");
    $("#result-count").textContent = "Buscando nos catálogos e no texto dos arquivos locais…";
    state.hits = await searchRecords(state.query);
    state.groupShown = {};
    if (runId !== state.searchRun) return;
  } else {
    $("#search-results").removeAttribute("aria-busy");
    state.hits = ["andamento", "mapa"].includes(state.view) ? [] : (state.view === "inicio" ? [] : state.data.records.filter((record) => {
    const acceptedTypes = viewTypes[state.view];
    return (!acceptedTypes || acceptedTypes.includes(record.type)) && (state.view !== "glossario" || record.area === "Glossário CONITEC") && (!state.type || state.type === record.type) && (!state.year || state.year === record.year);
  }).sort((a, b) => {
    if (state.view === "numeros") {
      const rank = { "Painel público": 0, "Indicador do painel": 1, "Consulta listada no painel": 2 };
      const order = (rank[a.type] ?? 3) - (rank[b.type] ?? 3);
      if (order) return order;
    }
    return String(b.year || "").localeCompare(String(a.year || ""), "pt-BR")
      || String(a.title || "").localeCompare(String(b.title || ""), "pt-BR");
    }));
  }
  if (state.view === "recomendacoes") {
    state.hits = state.hits.filter((record) =>
      (!state.recommendationDecision || normalize(recommendationField(record, "RECOMENDAÇÃO DA CONITEC FINAL")) === normalize(state.recommendationDecision))
      && (!state.recommendationMS || normalize(recommendationField(record, "DECISÃO DO MS")) === normalize(state.recommendationMS))
      && (!state.recommendationType || normalize(recommendationField(record, "TIPO")) === normalize(state.recommendationType))
    );
    if (!state.query) state.hits.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  }
  if (state.view === "tecnologias") {
    state.hits = state.hits.filter((record) =>
      (!state.technologyStatus || normalize(record.status) === state.technologyStatus)
      && (!state.technologyKind || normalize(record.technologyType) === state.technologyKind)
      && (!state.technologyTopic || normalize(record.healthTopic) === state.technologyTopic)
    );
    // Sem busca, as demandas mais recentes (data de protocolo) vêm primeiro.
    if (!state.query) state.hits.sort((a, b) => String(b.protocolDate || b.date || "").localeCompare(String(a.protocolDate || a.date || "")));
  }
  if (state.view === "protocolos" && state.pcdtStatus) {
    state.hits = state.hits.filter((record) => record.type === "PCDT em elaboração" && record.status === state.pcdtStatus);
  }
  if (state.view === "reunioes" && state.meetingMaterial) {
    state.hits = state.hits.filter((record) => record.type === "Reunião" && recordHasMeetingMaterial(record, state.meetingMaterial));
  }
  if (state.view === "reunioes" && !state.query) {
    const meetingNumber = (record) => Number(String(record.title || "").match(/(\d+)/)?.[1] || 0);
    state.hits.sort((a, b) => String(b.year || "").localeCompare(String(a.year || "")) || meetingNumber(b) - meetingNumber(a));
  }
  if (state.view === "noticias" && !state.query) {
    // Sem busca, as notícias mais recentes vêm primeiro.
    state.hits.sort((a, b) => brDateValue(b.date).localeCompare(brDateValue(a.date)) || String(b.year || "").localeCompare(String(a.year || "")));
  }
  if (state.view === "documentos") {
    state.hits = state.hits.filter((record) =>
      (!state.documentFormat || documentFormats(record).includes(state.documentFormat))
      && (!state.documentAvailability || (state.documentAvailability === "local") === hasLocalDocument(record))
    );
  }
  if (state.view === "glossario") {
    state.hits = state.hits.filter((record) => record.type === "Imagem" && record.area === "Glossário CONITEC");
  }
  applySortOrder();
  $("#search-results").removeAttribute("aria-busy");
  renderResults();
  if (announce && state.query) $("#result-count").setAttribute("role", "status");
}

async function start() {
  try {
    let response;
    if ("DecompressionStream" in window) {
      response = await fetch(DATA_GZIP_URL.href);
      if (response.ok) state.data = await new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).json();
    }
    if (!state.data) {
      response = await fetch(DATA_URL.href); if (!response.ok) throw new Error(`HTTP ${response.status}`);
      state.data = await response.json();
    }
    buildFilters();
    state.recordById = new Map(state.data.records.map((record) => [record.id, record]));
    const catalogCount = state.data.records.length;
    $("#home-catalog-count").textContent = catalogCount >= 1000
      ? `${Math.round(catalogCount / 1000)}k`
      : catalogCount.toLocaleString("pt-BR");
    populateSiteMapAreas();
    renderHomeObservation(state.data.homeObservation);
    const consultations = state.data.records.filter((record) => record.type === "Consulta vigente");
    initHomeJourney(consultations);
    initConsultationBrowser();
    renderHomeConsultations(consultations);
    $("#home-consult-query").addEventListener("input", () => renderHomeConsultations(consultations));
    if (consultations.length) {
      $("#home-consults-note").textContent = "Consultas vigentes na captura de " + formatPtDate(consultations[0].dataVintage || state.data.generatedAt) + ". Confirme o prazo na ficha oficial.";
    }
    const protocols = state.data.records.filter((record) => record.type === "PCDT");
    const featuredProtocol = protocols.find((record) => normalize(record.title) === "diabete melito tipo 1") || protocols[0];
    if (featuredProtocol) {
      $("#home-protocol-name").textContent = featuredProtocol.title;
      $("#home-protocol-link").href = "#registro=" + encodeURIComponent(featuredProtocol.id);
      $("#home-protocol-feature").hidden = false;
    }
    renderTechnologyDirectory();
    renderCeafDashboard();
    const count = (type) => state.data.records.filter((record) => type.includes(record.type)).length;
    $("#stat-consultas").textContent = count(["Consulta encerrada"]).toLocaleString("pt-BR");
    $("#stat-protocolos").textContent = count(["PCDT", "Diretriz brasileira", "DDT", "Protocolo de uso", "PCDT em elaboração"]).toLocaleString("pt-BR");
    $("#stat-medicamentos").textContent = count(["Medicamento/CID"]).toLocaleString("pt-BR");
    $("#stat-documentos").textContent = count(["Documento"]).toLocaleString("pt-BR");
    renderDashboard(state.data.dashboard);
    $("#loading-state").hidden = true;
    $("#search-help").textContent = `Busca montada em ${formatPtDate(state.data.generatedAt)}.`;
    showUpdateStatus();
    runSearch(false);
    renderLocationRoute();
  } catch (error) {
    $("#loading-state").textContent = `Não foi possível carregar o índice local: ${error.message}. Abra esta pasta com um servidor local, por exemplo: python -m http.server 8000.`;
  }
}

$("#search-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (state.detailId) clearDetailRoute();
  state.shown = 20;
  await runSearch();
  if (state.query && !$(".results-section").hidden) $("#results-title").focus();
});
for (const filter of [$("#type-filter"), $("#year-filter")]) {
  filter.addEventListener("change", () => {
    if (state.detailId) clearDetailRoute();
    if (state.view === "inicio" && !$("#search-input").value.trim() && filter.value) {
      setView("catalogo");
      return;
    }
    state.shown = 20;
    runSearch();
  });
}
for (const selector of ["#technology-status-filter", "#technology-kind-filter", "#technology-topic-filter"]) {
  $(selector).addEventListener("change", () => { state.shown = 20; runSearch(); });
}
for (const selector of ["#document-format-filter", "#document-availability-filter"]) {
  $(selector).addEventListener("change", () => { state.shown = 20; runSearch(); });
}
$("#clear-document-filters").addEventListener("click", () => {
  $("#document-format-filter").value = "";
  $("#document-availability-filter").value = "";
  $("#search-input").value = "";
  $("#type-filter").value = "";
  $("#year-filter").value = "";
  state.shown = 20;
  runSearch();
  $("#document-format-filter").focus();
});
$("#clear-technology-filters").addEventListener("click", () => {
  $("#technology-status-filter").value = "";
  $("#technology-kind-filter").value = "";
  $("#technology-topic-filter").value = "";
  $("#search-input").value = "";
  $("#type-filter").value = "";
  $("#year-filter").value = "";
  state.shown = 20;
  runSearch();
  $("#technology-status-filter").focus();
});
$("#ceaf-scenario").addEventListener("change", () => renderCeafDashboard());
$("#clear-search").addEventListener("click", () => {
  if (state.detailId) clearDetailRoute();
  $("#search-input").value = "";
  $("#type-filter").value = "";
  $("#year-filter").value = "";
  $("#document-format-filter").value = "";
  $("#document-availability-filter").value = "";
  state.pcdtStatus = "";
  state.shown = 20;
  runSearch();
  $("#search-input").focus();
});
$("#load-more").addEventListener("click", () => { state.shown += 20; renderResults(); });
$("#sort-order")?.addEventListener("change", (event) => { state.sort = event.target.value; state.shown = 20; runSearch(false); });
$("#site-map-filter").addEventListener("input", () => renderSiteMap());
$("#site-map-area").addEventListener("change", () => renderSiteMap());
$("#site-map-status-filter").addEventListener("change", () => renderSiteMap());
$("#page-related-search").addEventListener("input", () => { state.pageShown = 20; const page = state.data?.siteMap.find((item) => item.id === state.pageId); if (page) renderPageRelatedResults(page); });
$("#page-related-form").addEventListener("submit", (event) => { event.preventDefault(); state.pageShown = 20; const page = state.data?.siteMap.find((item) => item.id === state.pageId); if (page) renderPageRelatedResults(page); });
$("#clear-page-related-search").addEventListener("click", () => { $("#page-related-search").value = ""; state.pageShown = 20; const page = state.data?.siteMap.find((item) => item.id === state.pageId); if (page) renderPageRelatedResults(page); $("#page-related-search").focus(); });
$("#page-related-more").addEventListener("click", () => { state.pageShown += 20; const page = state.data?.siteMap.find((item) => item.id === state.pageId); if (page) renderPageRelatedResults(page); });
$("#clear-site-map-filters").addEventListener("click", () => {
  $("#site-map-filter").value = "";
  $("#site-map-area").value = "";
  $("#site-map-status-filter").value = "";
  renderSiteMap();
  $("#site-map-filter").focus();
});
window.addEventListener("hashchange", renderLocationRoute);
window.addEventListener("popstate", renderLocationRoute);
document.querySelectorAll("[data-view]:not(body)").forEach((button) => button.addEventListener("click", () => {
  if (button.dataset.view === "inicio") {
    $("#search-form").reset();
    $(".search-options").open = false;
  }
  setView(button.dataset.view);
  $(".nav-more").open = false;
  $("#primary-nav").classList.remove("is-open");
  $("#menu-toggle").setAttribute("aria-expanded", "false");
}));
$("#dashboard-top-types").addEventListener("click", (event) => {
  const button = event.target.closest("[data-type-filter]");
  if (!button) return;
  $("#search-input").value = "";
  $("#type-filter").value = "";
  $("#year-filter").value = "";
  setView("catalogo");
  $("#type-filter").value = button.dataset.typeFilter;
  runSearch();
});
$("#section-shortcuts").addEventListener("click", (event) => {
  const button = event.target.closest("[data-quick-query]");
  if (!button) return;
  $("#search-input").value = button.dataset.quickQuery;
  state.shown = 20;
  runSearch();
});
$("#ats-directory-cards").addEventListener("click", (event) => {
  const button = event.target.closest("[data-ats-view]");
  if (!button) return;
  $("#search-input").value = "";
  $("#type-filter").value = "";
  $("#year-filter").value = "";
  setView(button.dataset.atsView || "catalogo");
  runSearch();
});
$("#section-facet-options").addEventListener("click", (event) => {
  const button = event.target.closest(".section-facet");
  if (!button) return;
  if (button.hasAttribute("data-facet-year")) $("#year-filter").value = button.dataset.facetYear;
  if (button.hasAttribute("data-facet-type")) {
    $("#type-filter").value = button.dataset.facetType;
    if (button.dataset.facetType && button.dataset.facetType !== "PCDT em elaboração") state.pcdtStatus = "";
  }
  if (state.detailId) clearDetailRoute();
  state.shown = 20;
  runSearch();
});
$("#pcdt-status-options").addEventListener("click", (event) => {
  const button = event.target.closest("[data-facet-pcdt-status]");
  if (!button) return;
  state.pcdtStatus = button.dataset.facetPcdtStatus || "";
  if (state.pcdtStatus) $("#type-filter").value = "PCDT em elaboração";
  state.shown = 20;
  runSearch();
});
$("#home-protocol-form").addEventListener("submit", (event) => {
  event.preventDefault();
  $("#search-input").value = "";
  $("#type-filter").value = "";
  $("#year-filter").value = "";
  $("#protocol-directory-search").value = $("#home-protocol-query").value.trim();
  setView("protocolos");
});
$("#ats-faq-search").addEventListener("input", renderAtsFaq);
document.querySelectorAll("[data-submission-view]").forEach((button) => button.addEventListener("click", () => setView(button.dataset.submissionView)));
$("#mht-search").addEventListener("input", renderMhtLibrary);
$("#mht-form").addEventListener("submit", (event) => { event.preventDefault(); renderMhtLibrary(); });
$("#society-reports-search").addEventListener("input", () => { societyReports.shown = 10; renderSocietyReports(); });
$("#society-reports-form").addEventListener("submit", (event) => { event.preventDefault(); renderSocietyReports(); });
$("#society-reports-more").addEventListener("click", () => {
  const before = societyReports.shown; societyReports.shown += 10; renderSocietyReports();
  $("#society-reports-list").children[before]?.querySelector("a")?.focus();
});
$("#ats-faq-form").addEventListener("submit", (event) => { event.preventDefault(); renderAtsFaq(); });
$("#protocol-directory-form").addEventListener("submit", (event) => {
  event.preventDefault();
  protocolDirectory.shown = 12;
  renderProtocolDirectory();
});
$("#protocol-directory-search").addEventListener("input", () => { protocolDirectory.shown = 12; renderProtocolDirectory(); });
$("#protocol-directory-sort").addEventListener("change", () => { protocolDirectory.shown = 12; renderProtocolDirectory(); });
$("#protocol-directory-chips").addEventListener("click", (event) => {
  const chip = event.target.closest("[data-protocol-chip]");
  if (!chip) return;
  $("#protocol-directory-search").value = chip.dataset.protocolChip;
  protocolDirectory.shown = 12;
  renderProtocolDirectory();
  $("#protocol-directory-status").focus();
});
$("#protocol-directory-more").addEventListener("click", () => {
  const before = protocolDirectory.shown;
  protocolDirectory.shown += 12;
  renderProtocolDirectory();
  $("#protocol-directory-results").children[before]?.querySelector("h4 a")?.focus();
});
$("#clear-protocol-search").addEventListener("click", () => {
  $("#protocol-directory-search").value = "";
  protocolDirectory.shown = 12;
  renderProtocolDirectory();
  $("#protocol-directory-search").focus();
});
$("#submission-guide").addEventListener("change", (event) => {
  if (event.target.matches("[data-submission-check]")) updateSubmissionChecklist();
});
$("#clear-submission-checklist").addEventListener("click", () => {
  const boxes = [...document.querySelectorAll("[data-submission-check]")];
  for (const box of boxes) box.checked = false;
  updateSubmissionChecklist();
  boxes[0]?.focus();
});
$("#recommendation-filters").addEventListener("click", (event) => {
  const button = event.target.closest(".recommendation-filter");
  if (!button) return;
  if (Object.hasOwn(button.dataset, "recommendationDecision")) state.recommendationDecision = button.dataset.recommendationDecision;
  if (Object.hasOwn(button.dataset, "recommendationMs")) state.recommendationMS = button.dataset.recommendationMs;
  if (Object.hasOwn(button.dataset, "recommendationType")) state.recommendationType = button.dataset.recommendationType;
  state.shown = 20;
  runSearch();
});
$("#clear-recommendation-filters").addEventListener("click", () => {
  state.recommendationDecision = "";
  state.recommendationMS = "";
  state.recommendationType = "";
  state.shown = 20;
  runSearch();
});
$("#meeting-material-options").addEventListener("click", (event) => {
  const button = event.target.closest(".meeting-material-filter");
  if (!button) return;
  state.meetingMaterial = button.dataset.meetingMaterial || "";
  state.shown = 20;
  runSearch();
});
$("#menu-toggle").addEventListener("click", () => { const expanded = $("#menu-toggle").getAttribute("aria-expanded") === "true"; $("#menu-toggle").setAttribute("aria-expanded", String(!expanded)); $("#primary-nav").classList.toggle("is-open", !expanded); });
$("#accessibility-link")?.addEventListener("click", () => { setView("mapa"); requestAnimationFrame(() => { const heading = $("#site-accessibility-title"); heading?.scrollIntoView({ block: "start" }); heading?.focus({ preventScroll: true }); }); });
// Recursos de acessibilidade do topo (padrão gov.br/eMAG): alto contraste, tamanho da letra, Libras e atalhos.
// As escolhas ficam guardadas neste navegador (localStorage) e valem para todas as páginas.
const A11Y_KEY = "conitec-acessibilidade";
const FONT_STEPS = [1, 1.15, 1.3, 1.5];
const a11yPrefs = (() => { try { return JSON.parse(localStorage.getItem(A11Y_KEY) || "{}"); } catch { return {}; } })();
function saveA11yPrefs() { try { localStorage.setItem(A11Y_KEY, JSON.stringify(a11yPrefs)); } catch { /* navegador sem armazenamento */ } }
function announce(text) { const status = $("#a11y-status"); if (status) { status.textContent = ""; requestAnimationFrame(() => { status.textContent = text; }); } }
function applyA11yPrefs() {
  const step = Math.min(Math.max(Number(a11yPrefs.font) || 0, 0), FONT_STEPS.length - 1);
  document.documentElement.style.zoom = FONT_STEPS[step] === 1 ? "" : String(FONT_STEPS[step]);
  if (step) document.documentElement.dataset.fontStep = String(step); else delete document.documentElement.dataset.fontStep;
  document.body.classList.toggle("high-contrast", Boolean(a11yPrefs.contrast));
  $("#contrast-toggle")?.setAttribute("aria-pressed", String(Boolean(a11yPrefs.contrast)));
  $("#font-smaller")?.toggleAttribute("disabled", step === 0);
  $("#font-bigger")?.toggleAttribute("disabled", step === FONT_STEPS.length - 1);
  $("#font-reset")?.setAttribute("aria-pressed", String(step === 0));
}
function changeFont(delta) {
  const step = delta === 0 ? 0 : Math.min(Math.max((Number(a11yPrefs.font) || 0) + delta, 0), FONT_STEPS.length - 1);
  a11yPrefs.font = step; saveA11yPrefs(); applyA11yPrefs();
  announce(`Tamanho da letra: ${Math.round(FONT_STEPS[step] * 100)}%`);
}
$("#contrast-toggle")?.addEventListener("click", () => {
  a11yPrefs.contrast = !a11yPrefs.contrast; saveA11yPrefs(); applyA11yPrefs();
  announce(a11yPrefs.contrast ? "Alto contraste ativado" : "Alto contraste desativado");
});
$("#font-smaller")?.addEventListener("click", () => changeFont(-1));
$("#font-bigger")?.addEventListener("click", () => changeFont(1));
$("#font-reset")?.addEventListener("click", () => changeFont(0));
applyA11yPrefs();

// Libras: o tradutor oficial VLibras só é carregado quando a pessoa pede, para a página não chamar serviço externo à toa.
let vlibrasLoading = null;
function openVlibras() {
  // A versão atual do VLibras põe o botão dentro de #vlibras-access-wrapper (shadow DOM); as antigas usam [vw-access-button].
  const accessButton = () => document.querySelector("#vlibras-access-wrapper")?.shadowRoot?.querySelector("button") || document.querySelector("[vw-access-button] img, [vw-access-button].active > *");
  const open = () => { const button = accessButton(); if (button) { button.click(); return true; } return false; };
  if (window.VLibras && document.querySelector("[vw]")) { open(); return; }
  if (vlibrasLoading) return;
  announce("Carregando o tradutor de Libras…");
  const holder = document.createElement("div");
  holder.setAttribute("vw", ""); holder.className = "enabled";
  holder.innerHTML = '<div vw-access-button class="active"></div><div vw-plugin-wrapper><div class="vw-plugin-top-wrapper"></div></div>';
  document.body.append(holder);
  vlibrasLoading = new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://vlibras.gov.br/app/vlibras-plugin.js";
    script.onload = () => {
      try { new window.VLibras.Widget("https://vlibras.gov.br/app"); window.dispatchEvent(new Event("load")); } catch { /* serviço indisponível */ }
      // Espera o botão do VLibras existir (até 15 s) e abre o tradutor.
      let tries = 0;
      const timer = setInterval(() => {
        tries += 1;
        if (open()) { clearInterval(timer); announce("Tradutor de Libras aberto. Ele fica no canto direito da tela."); resolve(); }
        else if (tries > 50) { clearInterval(timer); announce("O VLibras não respondeu. Tente de novo em instantes."); vlibrasLoading = null; resolve(); }
      }, 300);
    };
    script.onerror = () => { holder.remove(); vlibrasLoading = null; announce("Não foi possível carregar o VLibras. Verifique a conexão com a internet."); resolve(); };
    document.head.append(script);
  });
}
$("#libras-toggle")?.addEventListener("click", openVlibras);

// Atalhos de teclado (eMAG): conteúdo [1], menu [2], busca [3], rodapé [4]. Não mexem na rota da página.
document.querySelectorAll("[data-skip]").forEach((link) => link.addEventListener("click", (event) => {
  event.preventDefault();
  const target = {
    conteudo: () => $("#conteudo"),
    menu: () => (getComputedStyle($("#menu-toggle")).display !== "none" ? $("#menu-toggle") : $("#primary-nav button")),
    busca: () => $("#search-input"),
    rodape: () => $("#rodape")
  }[link.dataset.skip]?.();
  if (target) { target.focus(); target.scrollIntoView({ block: "start" }); }
}));
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !$("#primary-nav").classList.contains("is-open")) return;
  $("#primary-nav").classList.remove("is-open");
  $("#menu-toggle").setAttribute("aria-expanded", "false");
  $("#menu-toggle").focus();
});
start();

$("#consultation-dialog").addEventListener("click", (event) => {
  if (event.target === event.currentTarget) event.currentTarget.close();
});

// Versão publicada (GitHub Pages): o acervo de 12 GB em fontes/ não vai junto. Se existir poc/data/mapa-fontes.json
// (só a cópia publicada tem), links para cópias locais que não foram publicadas passam a abrir o documento no portal oficial.
(async () => {
  let map;
  try {
    const response = await fetch(new URL("../data/mapa-fontes.json", import.meta.url));
    if (!response.ok) return;
    map = await response.json();
  } catch { return; }
  const root = PROJECT_ROOT_URL.href;
  const rewrite = (link) => {
    if (!link.href || !link.href.startsWith(root)) return;
    const official = map[decodeURIComponent(link.href.slice(root.length).split("#")[0].split("?")[0])];
    if (official) { link.href = official; link.removeAttribute("download"); }
  };
  const scan = (node) => { if (node.nodeType !== 1) return; if (node.matches("a[href]")) rewrite(node); node.querySelectorAll("a[href]").forEach(rewrite); };
  scan(document.body);
  new MutationObserver((changes) => changes.forEach((change) => {
    if (change.type === "attributes") rewrite(change.target); else change.addedNodes.forEach(scan);
  })).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["href"] });
})();
