// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

const conexao = require('../database/conexao');

const criarNotificacao = (dados, callback) => {
    const sql = `
    INSERT INTO notificacoes (mensagem, id_usuario, lida)
    VALUES (?, ?, 'Nao Lida')`;
    const valores = [dados.mensagem, dados.id_usuario];
    conexao.query(sql, valores, callback);
};

const listarNotificacoes = (id_usuario, callback) => {
    const sql = `
    SELECT * FROM notificacoes WHERE id_usuario = ? ORDER BY data_envio DESC`;
    conexao.query(sql, [id_usuario], callback);
};

const atualizarNotificacao = (id, callback) => {
    const sql = `
    UPDATE notificacoes SET lida = 'Lida' WHERE id = ?`;

    conexao.query(sql, [id], callback);
};

module.exports = {
    criarNotificacao,
    listarNotificacoes,
    atualizarNotificacao
};