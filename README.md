# ISE — Sistema de Interação Escolar

> Plataforma web acadêmica para comunicação e organização de salas escolares.

## Sumário

- [Visão geral](#visão-geral)
- [Funcionalidades](#funcionalidades)
- [Arquitetura](#arquitetura)
- [Tecnologias](#tecnologias)
- [Pré-requisitos](#pré-requisitos)
- [Configuração](#configuração)
- [Execução](#execução)
- [Autenticação e autorização](#autenticação-e-autorização)
- [API](#api)
- [Banco de dados](#banco-de-dados)
- [Frontend](#frontend)
- [Validação](#validação)
- [Estrutura de diretórios](#estrutura-de-diretórios)
- [Segurança e limitações observadas](#segurança-e-limitações-observadas)
- [Documentação adicional](#documentação-adicional)

## Visão geral

O ISE é uma aplicação web construída em Node.js e Express para apoiar a rotina de salas escolares. Usuários podem criar uma conta, autenticar-se, ingressar em uma sala por código e consultar ou participar de comunicados, enquetes, feedbacks, cronogramas e rankings. Usuários que possuem função de representante têm acesso a operações administrativas da sala.

A aplicação foi analisada na versão fornecida no arquivo `tcc.zip`. Este documento descreve o comportamento encontrado no código, sem propor ou aplicar alterações funcionais.

## Funcionalidades

- Cadastro de usuários com hash de senha por `bcrypt`.
- Login com emissão de token JWT.
- Atualização do próprio perfil, foto e preferências de acessibilidade.
- Seleção e entrada em salas escolares por código.
- Identificação de aluno e representante por sala.
- Cadastro e manutenção de matérias.
- Consulta e gerenciamento de cronograma semanal.
- Publicação, edição, exclusão e marcação de comunicados como vistos.
- Criação, votação e acompanhamento de enquetes.
- Envio, consulta, edição, exclusão, leitura e reação a feedbacks.
- Notificações persistidas por usuário.
- Pontuação por eventos e ranking da sala.
- Tema claro/escuro e recursos de acessibilidade no frontend.

## Arquitetura

O projeto usa uma separação MVC simples:

- **Rotas:** `routes.js` associa método HTTP e caminho a um controller; as rotas protegidas passam por `verificarToken`.
- **Controllers:** validam entradas, aplicam regras de autorização, chamam models/services e produzem respostas HTTP JSON.
- **Models:** executam consultas e transações no MySQL por meio de `mysql2`.
- **Service:** concentra a regra transversal de pontuação.
- **Middleware:** valida o JWT e popula `req.user`.
- **View:** páginas HTML estáticas em `public/view`.
- **Cliente:** scripts em `public/js` consomem a API e atualizam o DOM.

Fluxo típico:

```text
Navegador → rota Express → verificarToken → controller → model/service → MySQL
                                      ↓
                                 resposta JSON
```

O catálogo completo de controllers, models, middleware e service está em [`DOCUMENTACAO_MVC.md`](DOCUMENTACAO_MVC.md).

## Tecnologias

- Node.js com CommonJS.
- Express `^5.2.1`.
- MySQL via `mysql2`.
- JWT via `jsonwebtoken`.
- Hash de senhas via `bcrypt`.
- Variáveis de ambiente via `dotenv`.
- CORS via `cors`.
- HTML, CSS e JavaScript sem framework no frontend.
- Nodemon como dependência de desenvolvimento.

O `package.json` também declara `sqlite3`, mas a camada de persistência existente utiliza MySQL.

## Pré-requisitos

- Node.js compatível com as dependências instaladas.
- npm.
- Servidor MySQL acessível.
- Banco configurado de acordo com as consultas dos models.

## Configuração

O `app.js` procura primeiro `.env` e, caso não exista, `file.env`. Configure pelo menos:

```env
DB_HOST=localhost
DB_USER=seu_usuario
DB_PASSWORD=sua_senha
DB_NAME=seu_banco
DB_PORT=3306
JWT_SECRET=uma_chave_longa_e_aleatoria
PORT=3000
```

Os nomes de conexão usados diretamente em `src/database/conexao.js` devem ser conferidos quando o ambiente for preparado. O segredo JWT padrão existente no código é adequado apenas para desenvolvimento e deve ser substituído por variável de ambiente em qualquer ambiente real.

Instale as dependências:

```bash
npm install
```

O arquivo `node_modules` foi fornecido no pacote original, mas não faz parte da documentação autoral.

## Execução

```bash
node app.js
```

Para desenvolvimento com reinício automático:

```bash
npx nodemon app.js
```

A aplicação usa a porta definida em `PORT` ou, na ausência dela, a porta `3000`. A raiz `/` entrega `login.html`; as demais páginas são entregues pelos caminhos `/login.html`, `/cadastro.html`, `/escolherSala.html`, `/painel.html`, `/comunicados.html`, `/enquetes.html`, `/feedbacks.html`, `/ranking.html`, `/cronograma.html`, `/gerenciamento.html` e `/perfil.html`.

## Autenticação e autorização

O login retorna um JWT. Para as rotas protegidas, envie:

```http
Authorization: Bearer <token>
```

`src/middleware/authMiddleware.js` valida o formato do cabeçalho, a assinatura e a expiração. O payload decodificado é disponibilizado como `req.user`.

A entrada na sala define o vínculo do usuário. O backend verifica o vínculo em tabelas de associação antes de liberar recursos da sala. Operações administrativas são autorizadas novamente no backend; a ocultação de botões no frontend não é considerada mecanismo de segurança.

Representantes podem receber um token específico para operações de matérias, com `tipo_acesso: REPRESENTANTE_MATERIAS`, `id_classe` e validade de oito horas.

## API

Todas as rotas abaixo exigem JWT, exceto cadastro e login.

| Método | Endpoint | Finalidade |
|---|---|---|
| POST | `/cadastro` | Cadastrar usuário |
| POST | `/login` | Autenticar usuário |
| GET/PATCH | `/usuarios`, `/usuarios/:id` | Listar e atualizar usuários |
| GET/POST/DELETE | `/classes`, `/classes/entrar`, `/classes/:id_classe/sair` | Salas e vínculos |
| GET | `/classes/:id_classe/alunos` | Membros da sala |
| POST | `/classes/:id_classe/token-representante` | Renovar token de representante |
| GET/POST/PATCH/DELETE | `/materias` e `/materias/:id` | Matérias |
| GET/POST/GET/PATCH/PUT/DELETE | `/comunicados` e `/comunicados/:id` | Comunicados |
| POST | `/comunicados/:id/visto` | Marcar comunicado como visto |
| GET | `/comunicados/:id/status-visualizacao` | Status de visualização |
| GET/POST/PATCH/DELETE | `/feedbacks` e `/feedbacks/:id` | Feedbacks |
| PATCH | `/feedbacks/:id/lido` | Marcar feedback como lido |
| POST | `/feedbacks/:id/curtir` e `/descurtir` | Reagir a feedback |
| GET/POST/PATCH | `/notificacoes` e `/notificacoes/:id` | Notificações |
| GET/POST/PATCH/DELETE | `/enquetes` e `/enquetes/:id` | Enquetes |
| POST | `/enquetes/:id/votar` | Votar ou substituir voto |
| GET | `/enquetes/:id/status-votacao` | Status de votação |
| GET | `/pontuacoes/minha/:id_classe` | Pontuação individual |
| GET | `/pontuacoes/ranking/:id_classe` | Ranking da sala |
| GET/POST/PATCH/DELETE | `/cronograma` e `/cronograma/:id` | Cronograma |

Para detalhes de parâmetros, validações e responsabilidades de cada função, consulte [`DOCUMENTACAO_MVC.md`](DOCUMENTACAO_MVC.md).

## Banco de dados

A conexão é criada em `src/database/conexao.js`. Os models pressupõem entidades relacionadas a usuários, salas, vínculos de usuários, representantes, matérias, cronograma, comunicados, visualizações, enquetes, opções, votos, feedbacks, reações, notificações e pontuação.

O arquivo `src/database/DB_ISE.sql` presente no pacote contém apenas a inserção dos cinco dias úteis na tabela `cronograma_dia`; ele não contém um schema completo de criação de tabelas. Portanto, o banco precisa ser provisionado separadamente ou por um script SQL não incluído neste pacote.

## Frontend

As páginas HTML são estáticas. Cada módulo possui uma página em `public/view`, um script específico em `public/js` e, em geral, um CSS específico em `public/css`.

- `public/js/app.js`: sessão, chamadas HTTP, escape de HTML e utilitários compartilhados.
- `public/js/shell.js`: navegação, identificação do usuário/sala e controles de representante.
- `public/js/acessibilidade.js`: tema, escala de fonte, contraste, filtro de visão, tamanho do mouse e widget de acessibilidade.
- Scripts específicos: login, cadastro, escolha de sala, painel, comunicados, enquetes, feedbacks, ranking, cronograma, gerenciamento e perfil.

## Validação

A verificação estática executada durante a análise foi:

```bash
find . -path './node_modules' -prune -o -name '*.js' -print0 | xargs -0 -n1 node --check
```

Resultado: todos os arquivos JavaScript autorais passaram na verificação sintática. O `package.json` não define uma suíte automatizada; `npm test` continua sendo o script padrão que informa não haver testes configurados.

A coleção `Insomnia_2026-06-26.yaml` pode ser usada como ponto de partida para testes manuais, mas seus exemplos e tokens devem ser revisados antes do uso.

## Estrutura de diretórios

```text
.
├── app.js
├── routes.js
├── package.json
├── package-lock.json
├── Insomnia_2026-06-26.yaml
├── public/
│   ├── css/
│   ├── img/
│   ├── js/
│   ├── view/
│   └── rotas.json
└── src/
    ├── controller/
    ├── database/
    ├── middleware/
    ├── model/
    └── service/
```

O inventário arquivo a arquivo está em [`INVENTARIO_ARQUIVOS.md`](INVENTARIO_ARQUIVOS.md).

## Segurança e limitações observadas

- Substitua o segredo JWT de fallback.
- Não versionar senhas, tokens ou arquivos de ambiente.
- Revisar a coleção Insomnia antes de compartilhá-la, pois ela contém exemplos de tokens Bearer.
- Validar e aplicar permissões sempre no backend.
- O schema SQL fornecido é parcial.
- Não há testes automatizados configurados.
- Os models usam callbacks e uma conexão MySQL compartilhada; mudanças futuras devem preservar tratamento de erros e transações.
- O uso de `express.static` disponibiliza os arquivos de `public`; confirme se todos os recursos ali presentes podem ser públicos no ambiente de produção.

## Documentação adicional

- [`DOCUMENTACAO_MVC.md`](DOCUMENTACAO_MVC.md): catálogo de funções dos controllers, models, middleware e service, com responsabilidades e fluxo.
- [`INVENTARIO_ARQUIVOS.md`](INVENTARIO_ARQUIVOS.md): descrição de cada arquivo autoral encontrado, incluindo frontend, estilos, imagens, configuração e testes.

---

**Escopo desta entrega:** documentação e análise estática. Nenhum arquivo-fonte da aplicação original foi alterado.
