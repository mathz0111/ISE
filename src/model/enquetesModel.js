// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

const conexao = require('../database/conexao');

const checarRepresentante = (id_usuario, id_classe, callback) => conexao.query(`SELECT id_usuario, id_classe FROM representantes_classes WHERE id_usuario = ? AND id_classe = ? LIMIT 1`, [id_usuario, id_classe], callback);
const checarAcessoClasse = (id_usuario, id_classe, callback) => conexao.query(`SELECT id_usuario, id_classe FROM usuarios_classes WHERE id_usuario = ? AND id_classe = ? UNION SELECT id_usuario, id_classe FROM representantes_classes WHERE id_usuario = ? AND id_classe = ? LIMIT 1`, [id_usuario, id_classe, id_usuario, id_classe], callback);

const criarEnquete = (dados, callback) => {
    conexao.beginTransaction((erro) => {
        if (erro) return callback(erro);
        const rollback = (e) => conexao.rollback(() => callback(e));
        conexao.query(`INSERT INTO enquetes (pergunta, data_fim, permite_multiplas, status, id_classe, id_representante) VALUES (?, ?, ?, 'Aberta', ?, ?)`, [dados.pergunta, dados.data_fim, dados.permite_multiplas ? 1 : 0, dados.id_classe, dados.id_representante], (e, result) => {
            if (e) return rollback(e);
            let index = 0;
            const next = () => {
                if (index === dados.opcoes.length) return conexao.commit((commitError) => commitError ? conexao.rollback(() => callback(commitError)) : callback(null, { id_enquete: result.insertId }));
                conexao.query(`INSERT INTO opcoes_enquete (id_enquete, descricao, ordem) VALUES (?, ?, ?)`, [result.insertId, dados.opcoes[index], index + 1], (optionError) => { if (optionError) return rollback(optionError); index += 1; next(); });
            };
            next();
        });
    });
};

const encerrarEnquetesExpiradas = (callback) => conexao.query(`UPDATE enquetes SET status = 'Encerrada' WHERE status = 'Aberta' AND data_fim <= NOW()`, callback);

const listarEnquetes = (id_classe, callback) => {
    encerrarEnquetesExpiradas((updateError) => {
        if (updateError) return callback(updateError);
        const sql = `
            SELECT e.id, e.pergunta, e.data_fim, e.permite_multiplas, e.status, e.id_classe,
                   o.id AS id_opcao, o.descricao AS descricao_opcao, o.ordem,
                   COUNT(r.id) AS votos,
                   GROUP_CONCAT(DISTINCT u.nome ORDER BY u.nome SEPARATOR '||') AS votantes
            FROM enquetes e
            LEFT JOIN opcoes_enquete o ON o.id_enquete = e.id
            LEFT JOIN respostas_enquete r ON r.opcoes_enquete_id = o.id AND r.id_enquetes = e.id
            LEFT JOIN usuarios u ON u.id = r.id_usuarios
            WHERE e.id_classe = ?
            GROUP BY e.id, e.pergunta, e.data_fim, e.permite_multiplas, e.status, e.id_classe, o.id, o.descricao, o.ordem
            ORDER BY e.data_fim DESC, e.id DESC, o.ordem ASC`;
        conexao.query(sql, [id_classe], callback);
    });
};

// Retorna o estado de votação de todos os membros da sala.
// Verifica se o usuário é representante da sala da enquete informada.
const checarRepresentanteNaEnquete = (id_enquete, id_usuario, callback) => conexao.query(
    `SELECT 1
     FROM enquetes e
     INNER JOIN representantes_classes rc ON rc.id_classe = e.id_classe
     WHERE e.id = ? AND rc.id_usuario = ?
     LIMIT 1`,
    [id_enquete, id_usuario], callback
);

const listarStatusVotacao = (id_enquete, id_usuario, callback) => conexao.query(
    `SELECT u.id, u.nome, u.foto_perfil,
            CASE WHEN COUNT(r.id) > 0 THEN 1 ELSE 0 END AS votou
     FROM enquetes e
     INNER JOIN usuarios_classes acesso
        ON acesso.id_classe = e.id_classe AND acesso.id_usuario = ?
     INNER JOIN usuarios_classes uc ON uc.id_classe = e.id_classe
     INNER JOIN usuarios u ON u.id = uc.id_usuario
     LEFT JOIN respostas_enquete r
        ON r.id_enquetes = e.id AND r.id_usuarios = u.id
     WHERE e.id = ?
     GROUP BY u.id, u.nome, u.foto_perfil
     ORDER BY votou DESC, u.nome ASC`,
    [id_usuario, id_enquete], callback
);

const buscarEnqueteComOpcoes = (id_enquete, id_opcoes, callback) => conexao.query(`SELECT e.id, e.data_fim, e.status, e.permite_multiplas, e.id_classe, o.id AS id_opcao FROM enquetes e INNER JOIN opcoes_enquete o ON o.id_enquete = e.id WHERE e.id = ? AND o.id IN (?)`, [id_enquete, id_opcoes], callback);
const verificarVotoExistente = (id_usuario, id_enquete, callback) => conexao.query(`SELECT id FROM respostas_enquete WHERE id_usuarios = ? AND id_enquetes = ? LIMIT 1`, [id_usuario, id_enquete], callback);

const votar = (id_usuario, id_enquete, id_opcoes, callback) => {
    conexao.beginTransaction((erro) => {
        if (erro) return callback(erro);
        const rollback = (e) => conexao.rollback(() => callback(e)); let index = 0;
        const next = () => {
            if (index === id_opcoes.length) return conexao.commit((commitError) => commitError ? conexao.rollback(() => callback(commitError)) : callback(null));
            conexao.query(`INSERT INTO respostas_enquete (id_usuarios, id_enquetes, opcoes_enquete_id) VALUES (?, ?, ?)`, [id_usuario, id_enquete, id_opcoes[index]], (e) => { if (e) return rollback(e); index += 1; next(); });
        }; next();
    });
};

const substituirVoto = (id_usuario, id_enquete, id_opcoes, callback) => {
    conexao.beginTransaction((erro) => {
        if (erro) return callback(erro);
        const rollback = (e) => conexao.rollback(() => callback(e));
        conexao.query('DELETE FROM respostas_enquete WHERE id_usuarios = ? AND id_enquetes = ?', [id_usuario, id_enquete], (deleteError) => {
            if (deleteError) return rollback(deleteError);
            let index = 0;
            const next = () => {
                if (index === id_opcoes.length) return conexao.commit((commitError) => commitError ? rollback(commitError) : callback(null));
                conexao.query('INSERT INTO respostas_enquete (id_usuarios, id_enquetes, opcoes_enquete_id) VALUES (?, ?, ?)', [id_usuario, id_enquete, id_opcoes[index]], (insertError) => {
                    if (insertError) return rollback(insertError);
                    index += 1;
                    next();
                });
            };
            next();
        });
    });
};

const buscarEnqueteParaEdicao = (id, id_classe, callback) => conexao.query(`
    SELECT e.id, e.pergunta, e.data_fim, e.permite_multiplas, e.status, e.id_classe,
           COUNT(r.id) AS total_votos
    FROM enquetes e
    LEFT JOIN respostas_enquete r ON r.id_enquetes = e.id
    WHERE e.id = ? AND e.id_classe = ?
    GROUP BY e.id, e.pergunta, e.data_fim, e.permite_multiplas, e.status, e.id_classe
    LIMIT 1`, [id, id_classe], callback);

const atualizarEnquete = (id, dados, callback) => {
    conexao.beginTransaction((erro) => {
        if (erro) return callback(erro);
        const rollback = (e) => conexao.rollback(() => callback(e));
        conexao.query(`UPDATE enquetes SET pergunta = ?, data_fim = ?, permite_multiplas = ? WHERE id = ? AND id_classe = ?`, [dados.pergunta, dados.data_fim, dados.permite_multiplas ? 1 : 0, id, dados.id_classe], (updateError, result) => {
            if (updateError) return rollback(updateError);
            if (!result.affectedRows) return rollback(Object.assign(new Error('Enquete não encontrada'), { code: 'NOT_FOUND' }));
            conexao.query(`DELETE FROM opcoes_enquete WHERE id_enquete = ?`, [id], (deleteError) => {
                if (deleteError) return rollback(deleteError);
                let index = 0;
                const next = () => {
                    if (index === dados.opcoes.length) return conexao.commit((commitError) => commitError ? conexao.rollback(() => callback(commitError)) : callback(null, result));
                    conexao.query(`INSERT INTO opcoes_enquete (id_enquete, descricao, ordem) VALUES (?, ?, ?)`, [id, dados.opcoes[index], index + 1], (optionError) => { if (optionError) return rollback(optionError); index += 1; next(); });
                };
                next();
            });
        });
    });
};

const excluirEnquete = (id, id_classe, callback) => {
    conexao.beginTransaction((erro) => {
        if (erro) return callback(erro);
        conexao.query(`DELETE FROM respostas_enquete WHERE id_enquetes = ?`, [id], (e) => {
            if (e) return conexao.rollback(() => callback(e));
            conexao.query(`DELETE FROM opcoes_enquete WHERE id_enquete = ?`, [id], (e2) => {
                if (e2) return conexao.rollback(() => callback(e2));
                conexao.query(`DELETE FROM enquetes WHERE id = ? AND id_classe = ?`, [id, id_classe], (e3, result) => {
                    if (e3) return conexao.rollback(() => callback(e3));
                    conexao.commit((commitError) => commitError ? conexao.rollback(() => callback(commitError)) : callback(null, result));
                });
            });
        });
    });
};

module.exports = { checarRepresentante, checarAcessoClasse, checarRepresentanteNaEnquete, criarEnquete, listarEnquetes, listarStatusVotacao, buscarEnqueteComOpcoes, verificarVotoExistente, votar, substituirVoto, buscarEnqueteParaEdicao, atualizarEnquete, excluirEnquete };
