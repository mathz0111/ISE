// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

const conexao = require('../database/conexao');

const checarRepresentante = (id_usuario, id_classe, callback) => {
    const sql = `
        SELECT 1 FROM representantes_classes
        WHERE id_usuario = ? AND id_classe = ? LIMIT 1
    `;
    conexao.query(sql, [id_usuario, id_classe], callback);
};

const checarAcessoClasse = (id_usuario, id_classe, callback) => {
    const sql = `
        SELECT 1 FROM usuarios_classes WHERE id_usuario = ? AND id_classe = ?
        UNION SELECT 1 FROM representantes_classes WHERE id_usuario = ? AND id_classe = ?
        LIMIT 1
    `;
    conexao.query(sql, [id_usuario, id_classe, id_usuario, id_classe], callback);
};

const buscarTurmaUsuario = (id_usuario, callback) => {
    conexao.query('SELECT turma FROM usuarios WHERE id = ? LIMIT 1', [id_usuario], callback);
};

const buscarMateriaNaClasse = (id_materia, id_classe, callback) => {
    const sql = `
        SELECT id, nome, professor, id_classe FROM materias
        WHERE id = ? AND id_classe = ? LIMIT 1
    `;
    conexao.query(sql, [id_materia, id_classe], callback);
};

const buscarDia = (id_dia, callback) => {
    conexao.query(
        'SELECT id, dia_semana FROM cronograma_dia WHERE id = ? LIMIT 1',
        [id_dia],
        callback
    );
};

// Representantes visualizam todas as variações; alunos visualizam AMBAS e sua própria turma.
const listarCronograma = (id_classe, turmaUsuario, todasTurmas, callback) => {
    const sql = `
        SELECT
            d.id AS cronograma_dia_id,
            d.dia_semana,
            aulas.ordem,
            c.id AS cronograma_id,
            c.turma_alvo,
            m.id AS materias_id,
            m.nome AS materia,
            m.professor
        FROM cronograma_dia d
        CROSS JOIN (
            SELECT 1 AS ordem UNION ALL SELECT 2 UNION ALL SELECT 3
            UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6
        ) aulas
        LEFT JOIN cronograma c
            ON c.cronograma_dia_id = d.id
           AND c.classes_id = ?
           AND c.ordem = aulas.ordem
           AND (? = 1 OR c.turma_alvo = 'AMBAS' OR c.turma_alvo = ?)
        LEFT JOIN materias m ON m.id = c.materias_id
        WHERE d.id BETWEEN 1 AND 5
        ORDER BY d.id ASC, aulas.ordem ASC,
            CASE c.turma_alvo WHEN 'AMBAS' THEN 0 WHEN 'A' THEN 1 WHEN 'B' THEN 2 ELSE 3 END
    `;
    conexao.query(sql, [id_classe, todasTurmas ? 1 : 0, turmaUsuario || 'SEM_SEPARACAO'], callback);
};

const buscarHorario = (id, id_classe, callback) => {
    const sql = `
        SELECT id, classes_id, materias_id, cronograma_dia_id, ordem, turma_alvo
        FROM cronograma WHERE id = ? AND classes_id = ? LIMIT 1
    `;
    conexao.query(sql, [id, id_classe], callback);
};

const criarHorario = (dados, callback) => {
    conexao.beginTransaction((erroTransacao) => {
        if (erroTransacao) return callback(erroTransacao);
        const rollback = (erro) => conexao.rollback(() => callback(erro));
        const buscar = `
            SELECT id FROM cronograma
            WHERE classes_id = ? AND cronograma_dia_id = ? AND ordem = ? AND turma_alvo = ?
            LIMIT 1
        `;
        conexao.query(buscar, [dados.id_classe, dados.id_dia, dados.ordem, dados.turma_alvo], (erroBusca, existentes) => {
            if (erroBusca) return rollback(erroBusca);
            if (existentes.length) {
                return conexao.query(
                    'UPDATE cronograma SET materias_id = ? WHERE id = ? AND classes_id = ?',
                    [dados.id_materia, existentes[0].id, dados.id_classe],
                    (erroAtualizacao, resultado) => {
                        if (erroAtualizacao) return rollback(erroAtualizacao);
                        conexao.commit((erroCommit) => erroCommit
                            ? rollback(erroCommit)
                            : callback(null, { ...resultado, insertId: existentes[0].id, substituido: true }));
                    }
                );
            }
            conexao.query(
                `INSERT INTO cronograma
                    (classes_id, materias_id, cronograma_dia_id, ordem, turma_alvo)
                 VALUES (?, ?, ?, ?, ?)`,
                [dados.id_classe, dados.id_materia, dados.id_dia, dados.ordem, dados.turma_alvo],
                (erroCriacao, resultado) => {
                    if (erroCriacao) return rollback(erroCriacao);
                    conexao.commit((erroCommit) => erroCommit
                        ? rollback(erroCommit)
                        : callback(null, resultado));
                }
            );
        });
    });
};

const atualizarHorario = (id, dados, callback) => {
    conexao.beginTransaction((erroTransacao) => {
        if (erroTransacao) return callback(erroTransacao);
        const rollback = (erro) => conexao.rollback(() => callback(erro));
        const buscarDestino = `
            SELECT id FROM cronograma
            WHERE classes_id = ? AND cronograma_dia_id = ? AND ordem = ? AND turma_alvo = ?
            LIMIT 1
        `;
        conexao.query(buscarDestino, [dados.id_classe, dados.id_dia, dados.ordem, dados.turma_alvo], (erroBusca, destinos) => {
            if (erroBusca) return rollback(erroBusca);
            const destino = destinos.find((item) => Number(item.id) !== Number(id));
            if (destino) {
                return conexao.query(
                    'UPDATE cronograma SET materias_id = ? WHERE id = ? AND classes_id = ?',
                    [dados.id_materia, destino.id, dados.id_classe],
                    (erroDestino) => {
                        if (erroDestino) return rollback(erroDestino);
                        conexao.query(
                            'DELETE FROM cronograma WHERE id = ? AND classes_id = ?',
                            [id, dados.id_classe],
                            (erroOrigem, resultado) => {
                                if (erroOrigem) return rollback(erroOrigem);
                                conexao.commit((erroCommit) => erroCommit
                                    ? rollback(erroCommit)
                                    : callback(null, { ...resultado, substituido: true }));
                            }
                        );
                    }
                );
            }
            conexao.query(
                `UPDATE cronograma
                 SET materias_id = ?, cronograma_dia_id = ?, ordem = ?, turma_alvo = ?
                 WHERE id = ? AND classes_id = ?`,
                [dados.id_materia, dados.id_dia, dados.ordem, dados.turma_alvo, id, dados.id_classe],
                (erroAtualizacao, resultado) => {
                    if (erroAtualizacao) return rollback(erroAtualizacao);
                    conexao.commit((erroCommit) => erroCommit
                        ? rollback(erroCommit)
                        : callback(null, resultado));
                }
            );
        });
    });
};

const excluirHorario = (id, id_classe, callback) => conexao.query(
    'DELETE FROM cronograma WHERE id = ? AND classes_id = ?',
    [id, id_classe],
    callback
);

module.exports = {
    checarRepresentante,
    checarAcessoClasse,
    buscarTurmaUsuario,
    buscarMateriaNaClasse,
    buscarDia,
    listarCronograma,
    buscarHorario,
    criarHorario,
    atualizarHorario,
    excluirHorario
};
