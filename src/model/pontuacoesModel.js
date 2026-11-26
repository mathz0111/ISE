// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

const conexao = require('../database/conexao');

const checarAcessoClasse = (id_usuario, id_classe, callback) => {
    const sql = `
        SELECT id_usuario, id_classe
        FROM usuarios_classes
        WHERE id_usuario = ?
        AND id_classe = ?
        LIMIT 1
    `;

    conexao.query(sql, [id_usuario, id_classe], callback);
};

const registrarEvento = (dados, callback) => {
    conexao.beginTransaction((erroTransacao) => {
        if (erroTransacao) return callback(erroTransacao);

        const rollback = (erro) => conexao.rollback(() => callback(erro));

        const sqlEvento = `
            INSERT IGNORE INTO pontuacao_eventos
                (id_usuario, id_classe, tipo_acao, id_referencia, pontos)
            VALUES (?, ?, ?, ?, ?)
        `;

        conexao.query(
            sqlEvento,
            [dados.id_usuario, dados.id_classe, dados.tipo_acao, dados.id_referencia, dados.pontos],
            (erroEvento, resultadoEvento) => {
                if (erroEvento) return rollback(erroEvento);

                if (resultadoEvento.affectedRows === 0) {
                    return conexao.commit((erroCommit) => {
                        if (erroCommit) return conexao.rollback(() => callback(erroCommit));
                        callback(null, { novoEvento: false, pontos: 0 });
                    });
                }

                const sqlTotal = `
                    INSERT INTO pontuacoes (id_usuario, id_classe, pontos)
                    VALUES (?, ?, ?)
                    ON DUPLICATE KEY UPDATE pontos = pontos + VALUES(pontos)
                `;

                conexao.query(
                    sqlTotal,
                    [dados.id_usuario, dados.id_classe, dados.pontos],
                    (erroTotal) => {
                        if (erroTotal) return rollback(erroTotal);

                        conexao.commit((erroCommit) => {
                            if (erroCommit) return conexao.rollback(() => callback(erroCommit));
                            callback(null, { novoEvento: true, pontos: dados.pontos });
                        });
                    }
                );
            }
        );
    });
};

const buscarMinhaPontuacao = (id_usuario, id_classe, callback) => {
    const sql = `
        SELECT id_usuario, id_classe, pontos
        FROM pontuacoes
        WHERE id_usuario = ?
        AND id_classe = ?
        LIMIT 1
    `;

    conexao.query(sql, [id_usuario, id_classe], callback);
};

const buscarRanking = (id_classe, callback) => {
    const sql = `
        SELECT
            u.id,
            u.nome,
            u.foto_perfil,
            COALESCE(p.pontos, 0) AS pontos
        FROM usuarios_classes uc
        INNER JOIN usuarios u
            ON u.id = uc.id_usuario
        LEFT JOIN pontuacoes p
            ON p.id_usuario = uc.id_usuario
           AND p.id_classe = uc.id_classe
        WHERE uc.id_classe = ?
        ORDER BY pontos DESC, u.nome ASC
    `;

    conexao.query(sql, [id_classe], callback);
};

module.exports = {
    checarAcessoClasse,
    registrarEvento,
    buscarMinhaPontuacao,
    buscarRanking
};
