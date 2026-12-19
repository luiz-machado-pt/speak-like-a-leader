# launch/ · material da página do produto na Hotmart

| Arquivo | O que é | Onde vai na Hotmart |
|---|---|---|
| `hotmart-produto.md` | Todos os textos em português: nome (+2 alternativas), descrição curta, página de vendas com FAQ, página de obrigado, categoria/idioma/formato, 10 palavras-chave | Produto → Informações básicas (nome, descrição), Página de vendas, Página de obrigado (ou "URL de obrigado" personalizada), Categoria e palavras-chave |
| `capa-produto.jpg` | Capa quadrada 600×600 | Produto → Imagem do produto (aparece no Marketplace e no checkout) |
| `banner-vendas.jpg` | Banner 1200×628 | Topo da página de vendas; também serve como imagem de compartilhamento e anúncio de link |
| `tela-1.jpg` | 1080×1350 · Hoje: "Seu treino do dia, pronto em um toque" | Galeria / imagens da página de vendas (perto de "Como é um dia de treino") |
| `tela-2.jpg` | 1080×1350 · Leitura em voz alta (Dia 1) com o texto destacado e o player | Página de vendas, seção "O método" |
| `tela-3.jpg` | 1080×1350 · Resultado com feedback automático | Página de vendas, seção "O método" |
| `tela-4.jpg` | 1080×1350 · Mapa do curso, 4 semanas | Página de vendas, seção "O que tem dentro" |
| `tela-5.jpg` | 1080×1350 · Leader Studio | Página de vendas, seção "Extras" |
| `CHECKLIST.md` | Passo a passo do lançamento (domínio, código, Hotmart, teste) | Não vai para a Hotmart |

As telas são capturas reais do app em português (aprendiz de exemplo "Ana", área Marketing, Dias 1 e 2 concluídos), em 390×844 com resolução 3×.
Para refazer (depois de mudar o app): sirva o repositório (`python3 -m http.server 8765`), rode `node tools/marketing-shots.mjs` (telas das páginas do curso e do PDF) e `node tools/marketing-shots.mjs --size tall --lang pt`, depois `node tools/telas.mjs` (tela-1…5 e banner). Veja os comentários no topo de cada script.
O formato 1080×1350 também serve para posts no Instagram e no LinkedIn.

Antes de publicar, confira as linhas marcadas **[conferir]** em `hotmart-produto.md`.
