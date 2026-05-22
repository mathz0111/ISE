const mysql = require('mysql2');

const conexao = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'etec',
    database: 'db_ise'
});

conexao.connect((erro) => {
    if (erro) {
        console.log('erro ao conectar - ', erro);
    } else {
        console.log('Banco de dados conectado');
    }
});

module.exports = conexao;