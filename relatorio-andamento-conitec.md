# Andamento do novo site CONITEC

Atualizado em 2026-12-15. Este relatório acompanha o desenvolvimento local do novo site, com foco em informação pública, pesquisa e acessibilidade.

## Estado do inventário

- Páginas inventariadas: 1.212
- URLs do inventário representadas por fichas pesquisáveis: 1.212/1.212; sem ficha: 0
- Arquivos catalogados: 15.519
- Registros na busca local: 21.973
- Termos no índice: 29.601
- URLs canônicas de documentos: 8.577
- Referências ATS: 2.246 em 2.244 URLs; 72 são links não baixáveis em 52 destinos após remover fragmentos de citação
- Arquivos ATS baixáveis: 2.174 referências têm cópia local (2 por rota oficial equivalente); a rodada gerou 1.609 arquivos válidos em 1.611 tentativas (2,47 GiB); URLs sem cópia: 0; links antigos com resposta HTML: 1 (2 com equivalência registrada); HTTP 401: 1 URL(s)
- PDFs locais indexados por texto: 7.486 URL(s). 7.250 arquivos TXT distintos; OCR automático: 98 textos (1.088.152.598 caracteres; 590.764 termos); sem camada selecionável ou OCR: 0 arquivo(s)
- Outros documentos locais indexados por texto: 45 URL(s). 55 arquivos TXT distintos (4.294.138 caracteres; 11.908 termos); sem texto: 0 arquivo(s)

### Situação das páginas

| Situação | Quantidade |
|---|---:|
| capturado | 10 |
| extraido | 1185 |
| extraido parcial | 10 |
| restrito | 3 |
| visitado com extracao | 4 |

## Frentes de trabalho

- **Levantamento e coleta pública — Em andamento:** 2.246 referências em 2.244 URLs únicas: 2.174 apontam para arquivos, dos quais 2.174 têm cópia local (2 por rota oficial equivalente); 72 são links preservados por tipo de destino (29 referências científicas, 27 documentos Office Online, 5 painéis Power BI, 5 rotas CONITEC e 6 outros destinos). Foram obtidos 1.609 arquivos em 1.611 tentativas (2,47 GiB); restam 0 URLs sem cópia: 1 URL respondeu HTTP 401. 1 link antigo retornou HTML; há cópia local por rota oficial equivalente.
- **Busca local integrada — Funcional:** Busca pelo texto de 7.486 PDFs (98 por OCR automático) e 45 outros documentos locais; o texto integral é carregado por prefixo; em buscas sem resultado, uma grafia próxima só é recuperada quando há uma única alternativa no índice de catálogos.
- **Página inicial e visões — Visões funcionais por área:** A entrada principal oferece jornadas por perfil, busca integrada e visões especializadas. Tecnologias demandadas ganhou filtros por status, tipo e tema; Monitoramento CEAF mostra métricas agregadas e um cenário de 2019 observado; Protocolos e CID filtra por status os 73 itens da observação datada de PCDT em elaboração/atualização. As perguntas e respostas de ATS têm 213 fichas pesquisáveis com o texto completo da captura e link oficial. As 15 fichas ATS reúnem as referências de recursos inventariadas em suas rotas, incluindo cópias locais quando disponíveis. 1.212 de 1.212 URLs têm ficha local com registros associados. 4 vínculos sugeridos por título estão visíveis nas fichas como candidatos para conferência, separados dos vínculos confirmados; outros conteúdos parciais e painéis dinâmicos seguem em revisão.
- **Acessibilidade e telas menores — Em revisão:** As 23 visões anteriores foram verificadas em 320, 375, 768, 1024 e 1280 CSS px. Em Chrome isolado, o zoom real a 200% deixou viewport de 632 CSS px sem rolagem horizontal; as 20 visões antigas passaram por verificação estrutural e axe-core 4.14.1 para WCAG 2.0/2.1/2.2 A/AA e boas práticas, sem violações nem inconclusivos no estado inicial. O Mapa do site e as fichas locais das rotas foram conferidos em 320, 375, 640, 768, 1024 e 1280 CSS px sem rolagem horizontal; filtros e grupos expandidos funcionam e o menu tem 21 opções com aria-expanded correto. Uma ficha com 6.950 registros associados foi verificada com busca e paginação. Em 12/12/2026, Tab revelou o atalho para pular ao conteúdo, Enter moveu o foco para a região principal e o Tab seguinte chegou à busca com foco visível. O foco do teclado no cartão de perfil usa contorno #172434 e halo branco (15,69:1 no branco); essa conferência cobre um controle compartilhado, não todos os estados. Ainda faltam teste com leitores de tela, aparelhos físicos e auditoria completa dos estados interativos das visões.
- **Revisão de conteúdo — Em andamento:** Conferência inicial de 6 dos 15 destinos ATS: Monitoramento de Tecnologias em Saúde (diferença de referências entre HTML e API), Monitoramento do CEAF (painel dinâmico sem exportação estática), Diretrizes Metodológicas (20/20 referências coincidem), Recomendações da Conitec (planilha 1.267 linhas versus painel 1.303; delta sem reconciliação), Perguntas e Respostas (213 painéis com título e corpo; todos os títulos da API aparecem no HTML e 51 referências baixáveis têm cópia local) e PCDT em elaboração (Power BI dinâmico e observação local de 73 itens, datada de 11/12/2026). As outras 9 rotas, datas, versões e conteúdos parciais ainda precisam de revisão.
- **Hospedagem — Etapa futura:** O novo site está em desenvolvimento local. Requisitos de hospedagem serão definidos depois da revisão de conteúdo, acessibilidade e operação.

## Tarefas

### Concluídas
- Reunir e organizar os catálogos, páginas e arquivos já capturados no projeto.
- Construir o índice local integrado com filtros por tipo e ano e fichas documentais.
- Criar a página inicial com seções navegáveis, visão institucional e painel do projeto.
- Conferir a página ATS Perguntas e Respostas: validar os 213 painéis entre API, HTML e índice local; associar 113 referências e confirmar cópia local para as 51 baixáveis.
- Revisar o painel ATS de PCDT em elaboração: manter distintos o iframe dinâmico e a observação datada de 73 itens, registrar proveniência e indexar os links de origem.
- Criar filtro acessível por situação observada do painel de PCDT em elaboração/atualização e associar data, tipo, status e fonte oficial a cada ficha.
- Calcular o indicador compacto do atalho Catálogo completo com base na contagem real de registros carregada pelo índice.
- Baixar e catalogar os oito cartões públicos do glossário, preservar os PNGs originais e criar uma visão local com origem, navegação e nota sobre a falta de transcrição textual.
- Tornar os links dos cartões do glossário descritivos para leitores de tela, identificando o download PNG e o verbete associado.
- Conferir reflow da visão Glossário em 320, 375, 640, 768, 1024 e 1280 CSS px; confirmar os oito cartões e a ausência de rolagem horizontal.
- Conferir visualmente uma nova página do Diário Oficial com OCR: localizar a decisão sobre carfilzomibe, registrar erros no número do processo e na mistura de colunas, manter a transcrição identificada como automática.
- Conferir duas páginas do relatório para a sociedade sobre micofenolato: reconhecer recomendação/decisão final e registrar erros de ordinal e datas da consulta pública no OCR.
- Conferir a página de recomendação do relatório para a sociedade sobre IGRA: confirmar decisão e impacto orçamentário; registrar erro no ordinal/data da reunião e fragmentação dos links.
- Conferir uma página do relatório para a sociedade sobre baricitinibe; confirmar recomendação e decisão final, e registrar o erro no ordinal da reunião e no link fragmentado do relatório técnico.
- Corrigir o foco por teclado dos cartões de perfil: trocar o amarelo com contraste 2,15:1 por contorno escuro com halo branco e conferir a visibilidade no Chrome.
- Corrigir a associação dos documentos OCR nas fichas para manter a transcrição automática ligada ao TXT e separar o link do PDF original para conferência.
- Remover da página inicial o aviso de que a interface é apenas uma prova de conceito e apresentar a identidade do novo site CONITEC.
- Criar um Mapa do site com as 1.212 URLs do inventário, grupos por área, filtros por nome, área e situação da captura, e links para as fontes oficiais.
- Criar fichas locais para as 1.212 rotas do Mapa do site, com proveniência, estado de captura, busca de registros associados e link oficial.
- Recapturar a home pública em 12/12/2026, registrar snapshot e SHA-256, atualizar métricas e agenda e indexar a observação datada mais recente.
- Revalidar a API pública de reuniões em 12/12/2026, preservar sete snapshots e hashes; confirmar 102 registros de páginas e 3.158 relações, com 224 URLs oficiais de PDF e 220 URLs de vídeo.
- Recapturar seis páginas públicas parciais em 12/12/2026, salvar HTMLs datados com SHA-256, atualizar o inventário e indexar links para os snapshots locais.
- Criar visão passo a passo das dez etapas do fluxo de incorporação, com responsáveis, ações, data da captura e links para as fontes oficial e local.
- Criar guia de submissão com checklist temporário, requisitos observados, canal oficial e alerta para confirmar formatos vigentes; sem guardar checklist ou transmitir documentos.
- Adicionar à biblioteca filtros por formato e disponibilidade de cópia local, contagens do acervo e identificação da disponibilidade em cada resultado.
- Permitir navegação por teclado no painel lateral rolável de tarefas e mostrar um contorno de foco visível.
- Tornar a raiz do projeto a entrada funcional e adicionar jornadas por perfil para cidadão, profissional, pesquisador, gestor e proponente.
- Adicionar contexto, contagem local e buscas sugeridas às páginas temáticas; organizar o painel de tarefas e plano em área lateral responsiva.
- Adicionar filtros contextuais por ano e por tipo de conteúdo, com contagens do acervo em consultas, notícias, tecnologias, recomendações, reuniões, protocolos e documentos.
- Criar agenda local das consultas vigentes, ordenada por data de término e ligada às fichas e aos materiais associados.
- Criar localizador de PCDT por condição, medicamento ou CID, com relações confirmadas e ligações recíprocas às fichas.
- Criar filtros de recomendações por decisão final da Conitec, decisão do Ministério da Saúde e tipo de tecnologia, com contagens do catálogo local.
- Estruturar as 1.261 linhas da planilha de Tecnologias demandadas e oferecer filtros por status, tipo e tema, preservando os indicadores separados do painel diário.
- Criar visão acessível do painel CEAF com métricas agregadas do estado padrão, exemplo observado de 2019, dimensões disponíveis e limites de proveniência.
- Representar 1.212 das 1.212 URLs do inventário em fichas pesquisáveis, complementando os catálogos especializados com as rotas sem registro próprio.
- Verificar reflow nas 23 visões anteriores em 320, 375, 768, 1024 e 1280 CSS px; validar zoom real do Chrome a 200% (632 CSS px) nas 20 visões antigas; amostrar contraste em 3.652 trechos de texto.
- Validar o Mapa do site em 320, 375, 640, 768, 1024 e 1280 CSS px; conferir filtros por nome e área, 1.212 links, menu móvel com 21 opções e aria-expanded correto.
- Validar as 20 visões antigas com zoom real de 200% do Chrome em perfil isolado: viewport de 632 CSS px, sem rolagem horizontal.
- Verificar a estrutura acessível do DOM nas 20 visões: um H1, hierarquia sem saltos, nomes em controles visíveis e atributo alt em imagens.
- Auditar com axe-core 4.14.1 as 20 visões pelas regras WCAG A/AA e boas práticas; corrigir rótulos de controles, landmarks, agrupamentos ARIA e fundos de contraste inconclusivo.
- Criar visão de Reuniões com filtros por registros que tenham pauta, ata ou gravação explicitamente associados.
- Organizar as páginas de Acesso à Informação em grupos de navegação por dados, gestão e controle social; identificar a rota de FAQ restrita.
- Organizar Participação Social em acessos para consultas, audiências, enquetes, perspectiva do paciente e orientações, com atalhos às consultas locais.
- Registrar o hub de ATS com seus 15 destinos e manter a origem oficial para conferência.
- Criar uma visão local de Avaliação de Tecnologias em Saúde com os 15 destinos oficiais, fichas pesquisáveis do conteúdo capturado e atalhos para áreas relacionadas.
- Extrair e indexar 213 tópicos de Perguntas e Respostas de ATS, cobrindo 2.213.472 caracteres, com ficha pesquisável, captura datada e link para a fonte oficial.
- Identificar por assinatura e indexar 172 PDFs sem extensão ou com extensão .bin, com 165 conteúdos únicos, texto extraído e associação a fichas pesquisáveis.
- Capturar 15/15 destinos de ATS com resposta HTTP 200 por HTML e API Plone pública, salvando snapshots datados, hashes e texto disponível.
- Catalogar 2.246 referências de recursos ATS (2.244 URLs únicas) e baixar 1.609 cópias públicas com URL de origem, hash e tamanho.
- Classificar e indexar 72 referências ATS não baixáveis em 52 destinos após remover fragmentos de citação; preservar rotas, painéis e referências externas na busca local.
- Associar todas as 2.246 referências do inventário de recursos às 15 fichas ATS; conferir que nenhuma URL da página ou cópia local disponível ficou ausente.
- Indexar por prefixo o texto dos PDFs e outros documentos locais, sem carregar o corpus integral na página inicial.
- Integrar 7.486 PDFs ao índice textual global, incluindo os manifestos ATS e deduplicando URLs já cobertas.
- Aplicar OCR local em 98 PDFs sem camada textual, preservando origem, idioma, resolução e hash.
- Recuperar oito imagens públicas ATS pelas rotas de download do Plone, validar hashes e associar as cópias locais às fichas.
- Associar a cópia da RENAME 2022 obtida por rota oficial HTTPS à referência HTTP antiga, mantendo os dois endereços e a proveniência da equivalência.
- Revisar as quatro relações sugeridas: três pares de consulta/recomendação coincidem em título e ano, e a demanda de mastectomia coincide em título, indicação e data da decisão/recomendação; como nenhuma fonte oferece identificador ou referência explícita compartilhada, manter os quatro como não confirmados.
- Conferir a existência de 7.696 caminhos locais de documentos catalogados; todos resolvem para arquivos presentes no workspace.
- Resolver os destinos das três páginas ATS do tipo Link: todos respondem HTTP 200; registrar o redirecionamento do destino antigo da Rename para a página Rename 2024 já capturada localmente.
- Gerar relatório de cobertura por rota para os 15 destinos ATS, separando arquivos baixáveis, cópias equivalentes, referências externas, links de painel e rotas sem links de recurso.
- Conferir a rota ATS Monitoramento de Tecnologias em Saúde: comparar o snapshot API com o HTML, identificar a diferença de referências e incluir na ficha local os 63 destinos do inventário com cópias locais disponíveis.
- Revisar a página ATS Monitoramento da utilização de medicamentos do CEAF: conferir API, HTML, metadados do iframe, ausência de exportação estática e a visão local com observações agregadas datadas; validar os dois cenários pela interface acessível.
- Revisar Diretrizes Metodológicas: comparar API, HTML e inventário, conferir a presença local das 20 referências e registrar as edições diferentes sem presumir substituição entre versões.
- Revisar Recomendações da Conitec: separar a planilha local versionada (1.267 linhas) das observações datadas do painel dinâmico (1.303 recomendações); documentar o delta de 36 sem reconciliar registros por inferência.
- Associar à referência ATS do Relatório para a Sociedade nº 238 uma cópia local da mesma obra obtida por rota oficial alternativa; preservar o HTTP 401 original e declarar que a identidade binária não pôde ser verificada.
- Adicionar às fichas de tecnologia um percurso cronológico de consultas, demandas, recomendações e documentos com menção textual coincidente, deixando explícito que a menção não confirma vínculo administrativo.
### Em andamento
- Revisar os textos capturados dos 15 destinos ATS; 6/15 rotas conferidas (Monitoramento de Tecnologias em Saúde, CEAF, Diretrizes Metodológicas, Recomendações da Conitec, Perguntas e Respostas e PCDT em elaboração) e nove ainda por revisar, com atenção a documentos ligados, dados dinâmicos e redirecionamentos.
- Avaliar, junto à equipe responsável, uma alternativa textual acessível para as definições do glossário; os cartões atuais são imagens sem transcrição e estão sob licença CC BY-ND.
- Revisar proveniência e ligações entre páginas, registros e arquivos locais.
- Revisar amostras do OCR automático em 98 PDFs e comparar com os originais; 12 PDFs únicos (17 páginas) já conferidos visualmente. A correção automática de orientação recuperou texto em 84 páginas de 1 PDF(s), mas tabelas continuam sujeitas a erros e precisam de revisão no original.
### Pendentes
- Fazer revisão humana dos conteúdos sensíveis a versão, data e interpretação.
- Completar validação assistiva com leitor de tela, contraste nos estados interativos e dispositivos físicos.
- Definir requisitos de hospedagem após revisar conteúdo, acessibilidade e operação do novo site.

## Próximas etapas

- Revisar o conteúdo dos 15 destinos ATS; 6/15 conferidos (Monitoramento de Tecnologias em Saúde, CEAF, Diretrizes Metodológicas, Recomendações da Conitec, Perguntas e Respostas e PCDT em elaboração). Nas outras nove rotas, comparar documentos vinculados, painéis dinâmicos, versões e redirecionamentos entre as capturas disponíveis.
- Avaliar uma alternativa textual autorizada para as definições do glossário, hoje publicadas somente em imagens.
- Promover vínculos candidatos somente quando uma fonte primária trouxer identificador compartilhado ou referência explícita.
- Manter a URL ATS com HTTP 401 registrada, sem tentar contornar o controle de acesso.
- Continuar a revisão amostral do OCR automático de 98 PDFs; 12 PDFs únicos (17 páginas) já conferidos visualmente. A checagem e correção automática de orientação já está implementada e foi aplicada a 84 páginas de 1 PDF(s); conferir as tabelas no original.
- Revisar conteúdo parcial em áreas institucionais e conferir a proveniência dos registros vinculados.
- Revisar por amostragem os resultados de busca e a associação de arquivos às páginas de origem.
- Validar leitor de tela, contraste nos estados interativos e interação em dispositivos físicos.

## Premissas

Portal oficial consultado somente para leitura; informações e arquivos públicos organizados neste projeto.

A aplicação usa interface estática em HTML, CSS e JavaScript e dados compilados localmente por Python. O portal oficial permanece como fonte pública de leitura.
