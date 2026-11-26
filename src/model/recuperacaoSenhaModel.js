const conexao = require('../database/conexao');

function buscarUsuarioPorEmail(email) {
    return new Promise((resolve, reject) => {
        conexao.query(
            'SELECT id, nome, email FROM usuarios WHERE LOWER(email) = ? LIMIT 1',
            [email],
            (erro, resultados) => {
                if (erro) return reject(erro);
                resolve(resultados && resultados.length ? resultados[0] : null);
            }
        );
    });
}

function criarToken(idUsuario, hashToken, expiracaoUtc) {
    return new Promise((resolve, reject) => {
        conexao.query(
            'DELETE FROM password_reset_tokens WHERE id_usuario = ? AND usado_em IS NULL',
            [idUsuario],
            (erroDelete) => {
                if (erroDelete) return reject(erroDelete);
                conexao.query(
                    `INSERT INTO password_reset_tokens (id_usuario, token_hash, expira_em, criado_em)
                     VALUES (?, ?, ?, UTC_TIMESTAMP())`,
                    [idUsuario, hashToken, expiracaoUtc],
                    (erroInsert, resultado) => erroInsert ? reject(erroInsert) : resolve(resultado)
                );
            }
        );
    });
}

function redefinirSenha(hashToken, senhaHash) {
    return new Promise((resolve, reject) => {
        conexao.beginTransaction((erroTransacao) => {
            if (erroTransacao) return reject(erroTransacao);
            const rollback = (erro, valor = null) => conexao.rollback(() => erro ? reject(erro) : resolve(valor));

            conexao.query(
                `SELECT id, id_usuario
                 FROM password_reset_tokens
                 WHERE token_hash = ? AND usado_em IS NULL AND expira_em > UTC_TIMESTAMP()
                 LIMIT 1 FOR UPDATE`,
                [hashToken],
                (erroBusca, resultados) => {
                    if (erroBusca) return rollback(erroBusca);
                    if (!resultados || resultados.length === 0) return rollback(null, false);

                    const token = resultados[0];
                    conexao.query(
                        'UPDATE usuarios SET senha = ? WHERE id = ?',
                        [senhaHash, token.id_usuario],
                        (erroAtualizacao, resultadoUsuario) => {
                            if (erroAtualizacao) return rollback(erroAtualizacao);
                            if (!resultadoUsuario.affectedRows) return rollback(null, false);

                            conexao.query(
                                `UPDATE password_reset_tokens
                                 SET usado_em = UTC_TIMESTAMP()
                                 WHERE id_usuario = ? AND usado_em IS NULL`,
                                [token.id_usuario],
                                (erroConsumo) => {
                                    if (erroConsumo) return rollback(erroConsumo);
                                    conexao.commit((erroCommit) => {
                                        if (erroCommit) return rollback(erroCommit);
                                        resolve(true);
                                    });
                                }
                            );
                        }
                    );
                }
            );
        });
    });
}

module.exports = { buscarUsuarioPorEmail, criarToken, redefinirSenha };
