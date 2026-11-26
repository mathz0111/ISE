// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

const conexao = require('../database/conexao');

// Cria um novo usuário no banco.
const criarUsuario = (dados, callback) => {
    const sql = `
        INSERT INTO usuarios (nome, email, senha, telefone)
        VALUES (?, ?, ?, ?)
    `;

    const valores = [dados.nome, dados.email, dados.senha, dados.telefone];
    conexao.query(sql, valores, callback);
};

// Lista usuários sem retornar a senha.
const buscarUsuarios = (callback) => {
    const sql = `
        SELECT id, nome, email, telefone, turma, foto_perfil, preferencias_acessibilidade, created_at, updated_at
        FROM usuarios
        ORDER BY nome ASC
    `;

    conexao.query(sql, callback);
};

const buscarPorId = (id, callback) => {
    const sql = `
        SELECT id, nome, email, senha, telefone, turma, foto_perfil, preferencias_acessibilidade, created_at, updated_at
        FROM usuarios
        WHERE id = ?
        LIMIT 1
    `;

    conexao.query(sql, [id], callback);
};

const buscarPorEmail = (email, callback) => {
    const sql = `
        SELECT id, nome, email, senha, telefone, turma, foto_perfil, preferencias_acessibilidade, created_at, updated_at
        FROM usuarios
        WHERE email = ?
        LIMIT 1
    `;

    conexao.query(sql, [email], callback);
};

// Procura duplicidade somente nos campos enviados.
const buscarPorEmailOuTelefone = (email, telefone, callback) => {
    const condicoes = [];
    const valores = [];

    if (email !== undefined && email !== null && email !== '') {
        condicoes.push('email = ?');
        valores.push(email);
    }

    if (telefone !== undefined && telefone !== null && telefone !== '') {
        condicoes.push('telefone = ?');
        valores.push(telefone);
    }

    if (condicoes.length === 0) {
        const erro = new Error('E-mail ou telefone não informado');
        erro.code = 'NO_SEARCH_FIELDS';
        return callback(erro);
    }

    const sql = `
        SELECT id, nome, email, telefone
        FROM usuarios
        WHERE (${condicoes.join(' OR ')})
        LIMIT 1
    `;

    conexao.query(sql, valores, callback);
};

// Procura duplicidade sem considerar o próprio usuário.
const buscarPorEmailOuTelefoneIgnorandoId = (email, telefone, id, callback) => {
    const condicoes = [];
    const valores = [];

    if (email !== undefined && email !== null && email !== '') {
        condicoes.push('email = ?');
        valores.push(email);
    }

    if (telefone !== undefined && telefone !== null && telefone !== '') {
        condicoes.push('telefone = ?');
        valores.push(telefone);
    }

    if (condicoes.length === 0) {
        const erro = new Error('E-mail ou telefone não informado');
        erro.code = 'NO_SEARCH_FIELDS';
        return callback(erro, []);
    }

    const sql = `
        SELECT id, nome, email, telefone
        FROM usuarios
        WHERE (${condicoes.join(' OR ')})
        AND id <> ?
        LIMIT 1
    `;

    valores.push(id);
    conexao.query(sql, valores, callback);
};

const atualizarUsuarios = (id, dados, callback) => {
    const campos = [];
    const valores = [];

    if (dados.nome !== undefined) {
        campos.push('nome = ?');
        valores.push(dados.nome);
    }

    if (dados.email !== undefined) {
        campos.push('email = ?');
        valores.push(dados.email);
    }

    if (dados.telefone !== undefined) {
        campos.push('telefone = ?');
        valores.push(dados.telefone);
    }

    if (dados.turma !== undefined) {
        campos.push('turma = ?');
        valores.push(dados.turma);
    }

    if (dados.foto_perfil !== undefined) {
        campos.push('foto_perfil = ?');
        valores.push(dados.foto_perfil);
    }

    if (dados.preferencias_acessibilidade !== undefined) {
        campos.push('preferencias_acessibilidade = ?');
        valores.push(dados.preferencias_acessibilidade);
    }

    if (dados.senha !== undefined) {
        campos.push('senha = ?');
        valores.push(dados.senha);
    }

    if (campos.length === 0) {
        const erro = new Error('Nenhum dado foi enviado para atualização');
        erro.code = 'NO_FIELDS';
        return callback(erro);
    }

    const sql = `
        UPDATE usuarios
        SET ${campos.join(', ')}
        WHERE id = ?
    `;

    valores.push(id);
    conexao.query(sql, valores, callback);
};

module.exports = {
    criarUsuario,
    buscarUsuarios,
    buscarPorId,
    buscarPorEmail,
    buscarPorEmailOuTelefone,
    buscarPorEmailOuTelefoneIgnorandoId,
    atualizarUsuarios
};
