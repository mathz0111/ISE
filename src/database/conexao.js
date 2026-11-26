// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

const mysql = require('mysql2');

const conexao = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || process.env.DB_PASS || 'etec',
    database: process.env.DB_NAME || 'db_ise',
    port: Number(process.env.DB_PORT) || 3306,
    connectTimeout: Number(process.env.DB_CONNECT_TIMEOUT) || 10000
});

conexao.connect((erro) => {
    if (erro) {
        console.log('erro ao conectar - ', erro);
    } else {
        console.log('Banco de dados conectado');
    }
});

module.exports = conexao;
