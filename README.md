
# Gincana ORM: placar das equipes

Projeto destinado a Gincana dos jovens de A Igreja de Jesus Cristo dos Santos dos Últimos Dias.

Site estático (HTML, CSS e JavaScript puro) para o GitHub Pages. Não tem servidor nem banco de dados: o programador atualiza o arquivo `data/dados.json` toda semana e o site calcula os pontos e o ranking sozinho.

## Páginas

| Página | Arquivo | O que mostra |
|---|---|---|
| Home | `index.html` | Placar do mês e atalhos para as outras páginas |
| Status das Equipes | `status.html` | Filtros de equipe, ano e mês, participantes, pontos por atividade, evolução mês a mês e cada registro |
| Ranking Geral | `ranking.html` | Ranking do mês atual (ou do mais recente com dados), pódio e filtros de ano e mês para ver períodos anteriores |
| Lista de Atividades | `atividades.html` | Metas com pontuação regular e bônus |

Os filtros ficam no endereço (`status.html?equipe=lobos&mes=2026-11`), então dá para compartilhar o link de uma equipe ou de um mês.

## Publicar no GitHub Pages

1. Crie um repositório e envie todos os arquivos desta pasta.
2. Em **Settings > Pages**, escolha **Deploy from a branch**, branch `main` e pasta `/ (root)`.
3. O site fica em `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`.

Para testar no computador, abra um servidor local na pasta (abrir o `index.html` direto pelo arquivo não funciona, porque o navegador bloqueia a leitura do JSON):

```
npx serve
```

Depois acesse `http://localhost:3000`.

## Atualização semanal

1. Abra `data/dados.json`.
2. Na equipe certa, em `meses`, adicione os registros da semana na lista do mês (`"2026-12"`). Se o mês ainda não existe, crie a chave.
3. Atualize `atualizadoEm` (AAAA-MM-DD).
4. Rode `node tools/validar.js`. Ele aponta nome digitado errado, data fora do mês, campo faltando e mostra uma prévia do ranking.
5. Faça o commit. O GitHub Pages publica em poucos minutos.

O programador **informa o que aconteceu, não os pontos**: quem foi presencial, quem fez a recepção, etc. A pontuação vem das regras de `data/atividades.json`.

## Estrutura do `data/dados.json`

```json
{
  "gincana": { "nome": "Gincana ORM", "ala": "Ala Cecília" },
  "atualizadoEm": "2026-12-20",
  "equipes": [
    {
      "id": "leoes",
      "nome": "Leões",
      "emoji": "🦁",
      "cor": "#FF9F1C",
      "participantes": ["Ana", "Bruno", "Carla"],
      "meses": {
        "2026-12": [
          { "tipo": "frequencia", "data": "2026-12-06", "presenciais": ["Ana", "Bruno"], "online": ["Carla"] },
          { "tipo": "templo", "data": "2026-12-05", "participantes": ["Ana", "Carla"] }
        ]
      }
    }
  ]
}
```

- `id`: só letras minúsculas, números e hífen. Não mude depois de publicado (os links usam o id).
- `cor`: cor da equipe no formato `#RRGGBB`.
- `responsavel`: nome do líder que assessora a equipe (aparece na página de Status). Não conta como membro nem entra nos cálculos de presença.
- `participantes`: nomes exatamente como serão escritos nos registros. O capitão é escrito como `{ "nome": "Miguel", "capitao": true }` (aparece com o selo C). Cada equipe precisa ter exatamente um capitão; o validador confere.
- `meses`: para abrir um mês novo antes do primeiro registro, crie a chave com lista vazia (`"2027-01": []`). As equipes aparecem com 0 ponto até chegarem os registros.
- `data` é opcional na maioria dos registros, mas recomendada. Na recepção ela é obrigatória.

### Tipos de registro

| `tipo` | Campos | Pontos (definidos em `atividades.json`) |
|---|---|---|
| `frequencia` | `data`, `presenciais`, `online` (listas de nomes) | 50 por presencial, 25 por online, +50 se toda a equipe estiver presencial |
| `testemunho` | `data`, `participante` (opcional: `quantidade`) | 15 |
| `servico` | `data`, `descricao` | 35 |
| `resgate` | `data`, `jovem` | 40 e o jovem entra na equipe a partir da data |
| `orm` | `data`, `participantes` | 15 por membro |
| `templo` | `data`, `participantes` | 40 por visita (um nome = uma visita) |
| `recepcao` | `data`, `participantes` | 100 se a equipe toda; senão 25 (até 25%), 50 (26% a 50%), 75 (51% a 99%) |
| `referencia` | `data`, `jovem`, opcional `"batizado": true` | 45, e +30 se já batizado |
| `batismo` | `data`, `jovem` | 30 (use quando o batismo acontece em outra semana ou mês que a referência) |
| `forca_jovens` | `data`, `participantes` | 25 por membro |

Detalhes das regras:

- **Resgate:** o jovem não precisa ser adicionado em `participantes`. Ele passa a contar como membro da equipe (para presença, bônus de 100% e porcentagem da recepção) a partir da data do resgate.
- **Bônus de frequência:** só vale quando todos os membros da equipe naquela data estão em `presenciais`.
- **Recepção:** a porcentagem é calculada sobre os membros da equipe na data.
- Se o mesmo nome aparece duas vezes na mesma lista (exceto `templo`), conta uma vez.

### Mudar pontuação ou criar atividade

Os valores ficam em `data/atividades.json` (campo `pontos` de cada item). Mudar o número ali muda o cálculo e a página de atividades ao mesmo tempo. Criar um tipo de registro novo exige alterar `js/core.js`.

## Ranking

- O ranking mostra os pontos do mês e, em cada equipe, o total acumulado no ano até aquele mês.
- **A pontuação reinicia a cada ano:** o acumulado soma de janeiro até o mês escolhido, só dentro do mesmo ano. Para começar um novo ano, basta criar as chaves `"2027-01"`, `"2027-02"` etc. nas equipes; nada precisa ser apagado.
- Empate em pontos do mês divide a mesma posição.
- Por padrão abre o mês atual. Se o mês atual ainda não tem registros, abre o mais recente e avisa na tela.
- O filtro de **Ano** só aparece quando há dados de mais de um ano. Trocar o ano abre o mês mais recente daquele ano. Na página de Status das Equipes o filtro funciona igual e o gráfico "Mês a mês" mostra só o ano escolhido.

## Por que JSON e não SQLite

Para o GitHub Pages, JSON é o caminho mais simples: o navegador lê direto, o histórico de mudanças fica no Git e qualquer pessoa edita num editor de texto. SQLite só compensaria com milhares de registros (exigiria carregar o banco no navegador com sql.js). Se o arquivo ficar grande demais, o próximo passo é separar por mês (`data/2026-12.json`).

## Verificações

- `node tools/testar.js` roda 34 testes (regras de pontuação, virada de ano, capitão e responsável).
- `node tools/validar.js` confere o `dados.json`.
- O fluxo em `.github/workflows/validar.yml` roda os dois a cada alteração em `data/`. Ele avisa quando algo está errado, mas não bloqueia a publicação do Pages.

## Dados de exemplo

O `data/dados.json` já traz as quatro equipes reais (Happy Aways, Winx, Power Rangers e Harpia Harpyja), com responsável e capitão, e ainda sem pontos registrados. As cores e os emojis de cada equipe são sugestões e podem ser trocados no próprio arquivo.
