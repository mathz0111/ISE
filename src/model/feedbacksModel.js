// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

const conexao = require('../database/conexao');

const checarAlunoNaClasse = (idUsuario, idClasse, callback) => conexao.query(
    `SELECT id_usuario FROM usuarios_classes WHERE id_usuario = ? AND id_classe = ?
     UNION SELECT id_usuario FROM representantes_classes WHERE id_usuario = ? AND id_classe = ? LIMIT 1`,
    [idUsuario, idClasse, idUsuario, idClasse], callback
);
const checarRepresentante = (idUsuario, idClasse, callback) => conexao.query(
    `SELECT id_usuario FROM representantes_classes WHERE id_usuario = ? AND id_classe = ? LIMIT 1`,
    [idUsuario, idClasse], callback
);

const criarFeedback = (mensagem, idClasse, idUsuario, visibilidade, callback) => conexao.query(
    `INSERT INTO feedbacks (mensagem, id_classe, id_usuario, visibilidade) VALUES (?, ?, ?, ?)`,
    [mensagem, idClasse, idUsuario, visibilidade], callback
);

const listarFeedbacks = (idClasse, idUsuario, representante, callback) => {
    const sql = `
        SELECT f.id, f.mensagem, f.data_envio, f.id_classe, f.visibilidade,
               f.likes, f.dislikes,
               CASE WHEN fl.id_feedback IS NULL THEN 0 ELSE 1 END AS lido,
               CASE WHEN lk.id_feedback IS NULL THEN 0 ELSE 1 END AS curtido,
               CASE WHEN dl.id_feedback IS NULL THEN 0 ELSE 1 END AS descurtido
        FROM feedbacks f
        LEFT JOIN feedbacks_leitura fl ON fl.id_feedback = f.id
        LEFT JOIN feedbacks_likes lk ON lk.id_feedback = f.id AND lk.id_usuario = ?
        LEFT JOIN feedbacks_dislikes dl ON dl.id_feedback = f.id AND dl.id_usuario = ?
        WHERE f.id_classe = ?
          AND (f.visibilidade = 'Publico' OR f.id_usuario = ? OR ? = 1)
        ORDER BY f.data_envio DESC`;
    conexao.query(sql, [idUsuario, idUsuario, idClasse, idUsuario, representante ? 1 : 0], callback);
};

const listarMeusFeedbacks = (idUsuario, idClasse, callback) => conexao.query(`
    SELECT f.id, f.mensagem, f.data_envio, f.id_classe, f.visibilidade, f.likes, f.dislikes,
           CASE WHEN fl.id_feedback IS NULL THEN 0 ELSE 1 END AS lido
    FROM feedbacks f LEFT JOIN feedbacks_leitura fl ON fl.id_feedback = f.id
    WHERE f.id_usuario = ? AND f.id_classe = ? ORDER BY f.data_envio DESC`, [idUsuario, idClasse], callback);

const atualizarFeedback = (id, idUsuario, mensagem, visibilidade, callback) => conexao.query(`
    UPDATE feedbacks f LEFT JOIN feedbacks_leitura fl ON fl.id_feedback = f.id
    SET f.mensagem = ?, f.visibilidade = ?
    WHERE f.id = ? AND f.id_usuario = ? AND fl.id_feedback IS NULL`, [mensagem, visibilidade, id, idUsuario], callback);

const excluirFeedback = (id, idUsuario, idClasse, representante, callback) => {
    const sql = representante
        ? `DELETE FROM feedbacks WHERE id = ? AND id_classe = ? AND visibilidade = 'Publico'`
        : `DELETE f FROM feedbacks f LEFT JOIN feedbacks_leitura fl ON fl.id_feedback = f.id WHERE f.id = ? AND f.id_usuario = ? AND fl.id_feedback IS NULL`;
    conexao.query(sql, representante ? [id, idClasse] : [id, idUsuario], callback);
};

const marcarComoLido = (id, idClasse, callback) => conexao.query(`
    INSERT IGNORE INTO feedbacks_leitura (id_feedback, data_leitura)
    SELECT id, NOW() FROM feedbacks WHERE id = ? AND id_classe = ?`, [id, idClasse], callback);

const curtirFeedback = (id, idUsuario, idClasse, callback) => conexao.query(
    `DELETE FROM feedbacks_dislikes WHERE id_feedback = ? AND id_usuario = ?`, [id, idUsuario], removeError => {
        if (removeError) return callback(removeError);
        conexao.query(`UPDATE feedbacks SET dislikes = GREATEST(dislikes - 1, 0) WHERE id = ?`, [id], decrementError => {
            if (decrementError) return callback(decrementError);
            conexao.query(`INSERT IGNORE INTO feedbacks_likes (id_feedback, id_usuario)
                SELECT id, ? FROM feedbacks WHERE id = ? AND id_classe = ? AND visibilidade = 'Publico'`,
                [idUsuario, id, idClasse], (error, result) => {
                    if (error) return callback(error);
                    if (!result.affectedRows) return callback(Object.assign(new Error('Feedback já curtido ou indisponível'), { code: 'ALREADY_LIKED' }));
                    conexao.query(`UPDATE feedbacks SET likes = likes + 1 WHERE id = ?`, [id], callback);
                });
        });
    }
);

const descurtirFeedback = (id, idUsuario, idClasse, callback) => conexao.query(
    `DELETE FROM feedbacks_likes WHERE id_feedback = ? AND id_usuario = ?`, [id, idUsuario], removeError => {
        if (removeError) return callback(removeError);
        conexao.query(`UPDATE feedbacks SET likes = GREATEST(likes - 1, 0) WHERE id = ?`, [id], decrementError => {
            if (decrementError) return callback(decrementError);
            conexao.query(`INSERT IGNORE INTO feedbacks_dislikes (id_feedback, id_usuario)
                SELECT id, ? FROM feedbacks WHERE id = ? AND id_classe = ? AND visibilidade = 'Publico'`,
                [idUsuario, id, idClasse], (error, result) => {
                    if (error) return callback(error);
                    if (!result.affectedRows) return callback(Object.assign(new Error('Feedback já marcado ou indisponível'), { code: 'ALREADY_DISLIKED' }));
                    conexao.query(`UPDATE feedbacks SET dislikes = dislikes + 1 WHERE id = ?`, [id], callback);
                });
        });
    }
);

module.exports = {
    checarAlunoNaClasse, checarRepresentante, criarFeedback, listarFeedbacks,
    listarMeusFeedbacks, atualizarFeedback, excluirFeedback, marcarComoLido,
    curtirFeedback, descurtirFeedback
};
