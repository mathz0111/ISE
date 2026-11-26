// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

const path = require('path');
const fs = require('fs');
const envPath = fs.existsSync(path.join(__dirname, '.env')) ? path.join(__dirname, '.env') : path.join(__dirname, 'file.env');
require('dotenv').config({ path: envPath });
const express = require('express');
const cors = require('cors');
const routes = require('./routes');
require('./src/database/conexao');

const app = express();
const publicDir = path.join(__dirname, 'public');
const viewDir = path.join(publicDir, 'view');
app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(publicDir));

const pages = ['login', 'cadastro', 'escolherSala', 'painel', 'comunicados', 'enquetes', 'feedbacks', 'ranking', 'cronograma', 'gerenciamento', 'perfil', 'solicitarRedefinicaoSenha', 'redefinirSenha'];
pages.forEach((page) => app.get(`/${page}.html`, (req, res) => res.sendFile(path.join(viewDir, `${page}.html`))));
app.get('/', (req, res) => res.sendFile(path.join(viewDir, 'login.html')));
app.use(routes);

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => console.log(`Servidor rodando na porta ${PORT}`));
