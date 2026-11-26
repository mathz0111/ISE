// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

const conexao = require('../database/conexao');

const checarRepresentante = (id_usuario, id_classe, callback) => {
    const sql = `SELECT 1 FROM representantes_classes WHERE id_usuario = ? AND id_classe = ? LIMIT 1`;
    conexao.query(sql, [id_usuario, id_classe], callback);
};

const criarMateria = (dados, callback) => conexao.query(`INSERT INTO materias (nome, id_classe, professor) VALUES (?, ?, ?)`, [dados.nome, dados.id_classe, dados.professor], callback);

const listarMaterias = (id_classe, callback) => conexao.query(`
    SELECT m.id, m.nome, m.professor, m.id_classe,
           CONCAT(LOWER(c.serie), ' ', LOWER(c.sigla_curso)) AS curso
    FROM materias m INNER JOIN classes c ON c.id = m.id_classe
    WHERE m.id_classe = ? ORDER BY m.nome ASC, m.id ASC`, [id_classe], callback);

const buscarMateriaPorId = (id, id_classe, callback) => conexao.query(`
    SELECT m.id, m.nome, m.professor, m.id_classe,
           CONCAT(LOWER(c.serie), ' ', LOWER(c.sigla_curso)) AS curso
    FROM materias m INNER JOIN classes c ON c.id = m.id_classe
    WHERE m.id = ? AND m.id_classe = ? LIMIT 1`, [id, id_classe], callback);

const atualizarMateria = (id, id_classe, dados, callback) => {
    const campos = []; const valores = [];
    if (dados.nome !== undefined) { campos.push('nome = ?'); valores.push(dados.nome); }
    if (dados.professor !== undefined) { campos.push('professor = ?'); valores.push(dados.professor); }
    if (!campos.length) return callback(Object.assign(new Error('Nenhum dado foi enviado para atualização'), { code: 'NO_FIELDS' }));
    valores.push(id, id_classe);
    conexao.query(`UPDATE materias SET ${campos.join(', ')} WHERE id = ? AND id_classe = ?`, valores, callback);
};

const excluirMateria = (id, id_classe, callback) => {
    conexao.beginTransaction((erroTransacao) => {
        if (erroTransacao) return callback(erroTransacao);
        const rollback = (erro) => conexao.rollback(() => callback(erro));
        conexao.query('DELETE FROM conteudos WHERE id_materia = ?', [id], (erroConteudo) => {
            if (erroConteudo) return rollback(erroConteudo);
            conexao.query('DELETE FROM cronograma WHERE materias_id = ? AND classes_id = ?', [id, id_classe], (erroHorario) => {
                if (erroHorario) return rollback(erroHorario);
                conexao.query('DELETE FROM materias WHERE id = ? AND id_classe = ?', [id, id_classe], (erroMateria, resultado) => {
                    if (erroMateria) return rollback(erroMateria);
                    conexao.commit((erroCommit) => erroCommit ? rollback(erroCommit) : callback(null, resultado));
                });
            });
        });
    });
};

module.exports = { checarRepresentante, criarMateria, listarMaterias, buscarMateriaPorId, atualizarMateria, excluirMateria };