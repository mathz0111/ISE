const express = require('express');
const cors = require('cors');

const routes = require('./routes');
const conexao = require('./src/database/conexao');

const app = express();

app.use(cors());
app.use(express.json());

app.use(express.static('public'));


app.use(routes);

app.listen(3000, () => {
    console.log('Servidor rodando na porta 3000');
});