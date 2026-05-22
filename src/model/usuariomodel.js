const conexao = require('../database/conexao');

//função que o controller de CADASTRO vai chamar
const criarUsuario = (dados, callback) => {

    //inserir na table usuários essas infos
    const sql = 'INSERT INTO usuarios (nome, email, senha, telefone) VALUES (?, ?, ?, ?)';

    // array com os valores
    const valores = [dados.nome, dados.email, dados.senha, dados.telefone];

    //executar a linha de codigo no mySQL com os valores ali de cima
    conexao.query(sql, valores, callback);
}

//funcao que o controller de BUSCA vai chamar
const buscarUsuarios = (callback) => {

    const sql = 'SELECT * FROM usuarios';

    conexao.query(sql, callback);
};


//buscar se já tem email ou telefone cadastrado
const buscarPorEmailOuTelefone = (email, telefone, callback) => {

    const sql = 'SELECT * FROM usuarios WHERE email = ? OR telefone = ?';
    conexao.query(sql, [email, telefone], callback);
}


//buscar usuário por email (para login)
const buscarPorEmail = (email, callback) => {
    const sql = 'SELECT * FROM usuarios WHERE email = ?';
    conexao.query(sql, [email], callback);
}


// ARRUMADO: Adicionado as outras funções aqui dentro para o Controller conseguir puxar elas
module.exports = {
    buscarUsuarios,
    criarUsuario,
    buscarPorEmailOuTelefone,
    buscarPorEmail
};