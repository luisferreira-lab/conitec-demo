# CONITEC — aplicativo local

Aplicação web estática e somente de leitura. A entrada principal está em `../index.html`; também pode ser aberta em `./index.html`. Os dados ficam no computador e nenhuma busca é enviada a serviços externos.

## Abrir localmente

Na raiz do projeto, execute `python -m http.server 8000` e acesse `http://127.0.0.1:8000/`. A rota `/poc/` abre a mesma aplicação.

## Atualizar dados e busca

A busca principal usa `data/search-index.json.gz` e tem fallback para `data/search-index.json`. O texto de PDFs e documentos locais compatíveis é indexado em `data/text-fulltext/`: a interface carrega apenas os blocos de palavras necessários à consulta, sem baixar todo o acervo na abertura.

Para atualizar a coleta de ATS e reconstruir a busca, na raiz do projeto execute:

1. (Uma vez por ambiente) `python -m pip install -r requirements.txt` para instalar os extratores de PDF e documentos Office.
2. `python fontes/ats/baixar_arquivos.py` para tentar obter os recursos públicos que ainda não têm cópia local. O script registra falhas e não contorna bloqueios.
3. `python fontes/extrair_texto_pdfs.py` para criar TXT acessíveis de todos os PDFs locais, mesmo quando o nome não termina em `.pdf`.
4. `python fontes/extrair_texto_documentos.py` para extrair texto de DOCX, XLSX, PPTX, CSV, HTML, JSON e outros formatos locais compatíveis.
5. `python poc/build-data.py` para reconstruir o catálogo, a busca e os índices por prefixo.
6. `python poc/build-data.py --dashboard-only` para atualizar o painel e o relatório a partir dos manifestos atuais, sem reler o corpus de documentos.

## Estado atual

Em 12/12/2026, o projeto reúne 1.212 páginas inventariadas, 15.501 arquivos (incluindo TXT derivados), 21.965 registros pesquisáveis, 29.600 termos no índice principal e 8.558 URLs canônicas de documentos. As páginas de ATS têm 2.246 referências em 2.244 URLs únicas: todas as 2.174 referências a arquivos têm cópia local direta ou associada por uma rota oficial equivalente; 72 links não baixáveis foram preservados como 52 destinos únicos após remover fragmentos de citações. Na rodada atual de downloads, 1.609 arquivos válidos foram obtidos em 1.611 tentativas (2,47 GiB); uma URL original retornou HTML e outra respondeu HTTP 401, ambas com cópias por rotas oficiais equivalentes registradas separadamente.

As fichas de consultas, recomendações e demandas exibem um percurso cronológico que inclui o registro aberto e outras fichas e documentos nos quais os mesmos termos do nome da tecnologia aparecem. Quando disponíveis, a interface separa datas de protocolo, decisão e prazo da consulta. A correspondência textual não confirma vínculo administrativo; os registros mantêm suas próprias fichas e fontes oficiais.

As Perguntas e Respostas sobre Tecnologias em Saúde estão indexadas em 213 fichas com 2.213.472 caracteres, busca pelo conteúdo completo, captura datada e link para a fonte oficial. As 1.212 URLs do inventário têm correspondência em fichas pesquisáveis e aparecem no Mapa do site, agrupadas por área e filtráveis por nome, área e situação da captura. Cada rota abre uma ficha local compartilhável, com nota de proveniência, status observado, busca paginada de registros associados e link separado para a fonte oficial. As 17 rotas que ainda não tinham registro próprio receberam fichas com título, área, situação de captura, observação e link oficial. Isso não significa que todo o conteúdo foi capturado: as três rotas restritas permanecem sem texto, e páginas capturadas parcialmente continuam identificadas como tal.

O inventário reconhece 7.477 URLs de PDF com texto selecionável ou OCR automático indexado, em 7.241 TXT únicos (1.087.876.330 caracteres e 591.505 termos de OCR, além do texto nativo). Os 98 textos OCR cobrem 3.109 páginas e estão identificados como extração automática, com ligação ao PDF original para conferência; nenhum PDF local conhecido está sem texto extraído ou OCR. Também estão indexados 45 URLs de outros documentos locais, com 55 TXT únicos extraídos de planilhas, formulários e capturas textuais. A fonte, o hash, o caminho local e a situação de cada recurso estão nos manifestos e no inventário.

A interface tinha 23 visões verificadas em 320, 375, 768, 1024 e 1280 CSS px. O Mapa do site e as novas fichas locais foram conferidos em 320, 375, 640, 768, 1024 e 1280 CSS px, com grupos abertos, o menu móvel de 21 opções e paginação de uma ficha com 6.950 registros associados, sem rolagem horizontal. Também foi conferido zoom real de 200% do Chrome em perfil isolado: viewport de 632 CSS px, sem rolagem horizontal nas 20 visões anteriores. Uma checagem estrutural encontrou um H1 por visão, hierarquia de títulos sem saltos, nomes acessíveis em controles visíveis e atributo `alt` nas imagens. Axe-core 4.14.1 não encontrou violações nem resultados inconclusivos para WCAG 2.0/2.1/2.2 A/AA e boas práticas nas 20 visões anteriores no estado inicial. Ainda faltam testes com leitores de tela, conferência de contraste nos estados interativos e aparelhos físicos; conteúdo parcial, dados OCR e proveniência também precisam de revisão humana.

## Visões da aplicação

A interface oferece jornadas por perfil, busca integrada, painel de andamento, Mapa do site, catálogo, consultas vigentes e encerradas, notícias, tecnologias, recomendações, PCDT/CID, reuniões, participação social, ATS, documentos, conteúdo institucional, glossário visual, acesso à informação e submissão. Os oito cartões do glossário estão disponíveis localmente sem alteração, com origem e hash; as definições estão incorporadas às imagens e a captura não inclui transcrição textual. As fichas mantêm a fonte oficial e apontam para cópias locais quando disponíveis.
