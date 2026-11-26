// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

const conexao = require('../database/conexao');

const checarRepresentante = (id_usuario, id_classe, callback) => conexao.query(
    'SELECT id_usuario FROM representantes_classes WHERE id_usuario = ? AND id_classe = ? LIMIT 1',
    [id_usuario, id_classe], callback
);

const checarAcessoClasse = (id_usuario, id_classe, callback) => conexao.query(
    `SELECT id_usuario FROM usuarios_classes WHERE id_usuario = ? AND id_classe = ?
     UNION SELECT id_usuario FROM representantes_classes WHERE id_usuario = ? AND id_classe = ? LIMIT 1`,
    [id_usuario, id_classe, id_usuario, id_classe], callback
);

const buscarTurmaUsuario = (id_usuario, callback) => conexao.query(
    'SELECT turma FROM usuarios WHERE id = ? LIMIT 1', [id_usuario], callback
);

const checarAcessoComunicado = (id_comunicado, id_usuario, callback) => conexao.query(
    `SELECT c.id
     FROM comunicados c
     INNER JOIN usuarios_classes uc ON uc.id_classe = c.id_classe AND uc.id_usuario = ?
     INNER JOIN usuarios u ON u.id = uc.id_usuario
     LEFT JOIN representantes_classes rc
        ON rc.id_usuario = uc.id_usuario AND rc.id_classe = uc.id_classe
     WHERE c.id = ?
       AND (rc.id_usuario IS NOT NULL OR c.turma_alvo = 'AMBAS' OR c.turma_alvo = u.turma)
     LIMIT 1`,
    [id_usuario, id_comunicado], callback
);

const criarComunicado = (dados, id_representante, callback) => conexao.query(
    `INSERT INTO comunicados
        (titulo, descricao, assunto, data_limite_visualizacao, data_evento, turma_alvo, status, id_classe, id_representante)
     VALUES (?, ?, ?, ?, ?, ?, 'Ativo', ?, ?)`,
    [dados.titulo, dados.descricao, dados.assunto, dados.data_limite_visualizacao,
        dados.data_evento || null, dados.turma_alvo, dados.id_classe, id_representante],
    callback
);

const listarComunicados = (id_classe, id_usuario, filtros, turmaUsuario, todasTurmas, callback) => {
    const condicoes = ["c.id_classe = ?", "c.status = 'Ativo'"];
    const valores = [id_usuario, id_classe];
    if (!todasTurmas) {
        condicoes.push("(c.turma_alvo = 'AMBAS' OR c.turma_alvo = ?)");
        valores.push(turmaUsuario || 'SEM_SEPARACAO');
    }
    if (filtros.assunto) { condicoes.push('c.assunto LIKE ?'); valores.push(`%${filtros.assunto}%`); }
    if (filtros.titulo) { condicoes.push('c.titulo LIKE ?'); valores.push(`%${filtros.titulo}%`); }
    const sql = `
        SELECT c.id, c.titulo, c.descricao, c.assunto, c.data_criacao,
            c.data_limite_visualizacao, c.data_evento, c.turma_alvo, c.status,
            c.id_classe, c.id_representante,
            CASE WHEN cv.id_comunicado IS NULL THEN 0 ELSE 1 END AS visto,
            cv.data_visualizacao
        FROM comunicados c
        LEFT JOIN comunicados_visualizacao cv
            ON cv.id_comunicado = c.id AND cv.id_usuario = ?
        WHERE ${condicoes.join(' AND ')}
        ORDER BY COALESCE(c.data_evento, c.data_criacao) ASC, c.data_criacao DESC
    `;
    conexao.query(sql, valores, callback);
};

const buscarComunicadoPorId = (id, callback) => conexao.query(
    `SELECT id, titulo, descricao, assunto, data_criacao, data_limite_visualizacao,
        data_evento, turma_alvo, status, id_classe, id_representante
     FROM comunicados WHERE id = ? AND status = 'Ativo' LIMIT 1`,
    [id], callback
);

// Verifica se o usuário é representante da sala do comunicado informado.
const checarRepresentanteNoComunicado = (id_comunicado, id_usuario, callback) => conexao.query(
    `SELECT 1
     FROM comunicados c
     INNER JOIN representantes_classes rc ON rc.id_classe = c.id_classe
     WHERE c.id = ? AND rc.id_usuario = ?
     LIMIT 1`,
    [id_comunicado, id_usuario], callback
);

// Retorna o estado de visualização de todos os membros da sala.
const listarStatusVisualizacao = (id_comunicado, id_usuario, callback) => conexao.query(
    `SELECT u.id, u.nome, u.foto_perfil,
            CASE WHEN cv.id_comunicado IS NULL THEN 0 ELSE 1 END AS visto,
            cv.data_visualizacao
     FROM comunicados c
     INNER JOIN usuarios_classes acesso
        ON acesso.id_classe = c.id_classe AND acesso.id_usuario = ?
     INNER JOIN usuarios_classes uc ON uc.id_classe = c.id_classe
     INNER JOIN usuarios u ON u.id = uc.id_usuario
     LEFT JOIN comunicados_visualizacao cv
        ON cv.id_comunicado = c.id AND cv.id_usuario = u.id
     WHERE c.id = ? AND c.status = 'Ativo'
     ORDER BY visto DESC, u.nome ASC`,
    [id_usuario, id_comunicado], callback
);

const atualizarComunicado = (id, dados, callback) => {
    const campos = [];
    const valores = [];
    for (const campo of ['titulo', 'descricao', 'assunto', 'data_limite_visualizacao', 'data_evento', 'turma_alvo']) {
        if (dados[campo] !== undefined) {
            campos.push(`${campo} = ?`);
            valores.push(dados[campo] || null);
        }
    }
    if (!campos.length) {
        const erro = new Error('Nenhum dado foi enviado para atualização');
        erro.code = 'NO_FIELDS';
        return callback(erro);
    }
    valores.push(id);
    conexao.query(`UPDATE comunicados SET ${campos.join(', ')} WHERE id = ? AND status = 'Ativo'`, valores, callback);
};

const excluirComunicado = (id, callback) => conexao.query(
    "UPDATE comunicados SET status = 'Encerrado' WHERE id = ? AND status = 'Ativo'",
    [id], callback
);

const marcarComoVisto = (id_comunicado, id_usuario, callback) => conexao.query(
    `SELECT id, id_classe, data_limite_visualizacao FROM comunicados
     WHERE id = ? AND status = 'Ativo' LIMIT 1`,
    [id_comunicado],
    (erroBusca, rows) => {
        if (erroBusca) return callback(erroBusca);
        if (!rows?.length) {
            const erro = new Error('Comunicado não encontrado'); erro.code = 'NOT_FOUND'; return callback(erro);
        }
        const comunicado = rows[0];
        if (new Date(comunicado.data_limite_visualizacao).getTime() < Date.now()) {
            const erro = new Error('Prazo encerrado'); erro.code = 'EXPIRED'; return callback(erro);
        }
        conexao.query(
            `INSERT IGNORE INTO comunicados_visualizacao
                (id_comunicado, id_usuario, visto, data_visualizacao)
             VALUES (?, ?, 'Visto', NOW())`,
            [id_comunicado, id_usuario],
            (erro, resultado) => erro
                ? callback(erro)
                : callback(null, { id_classe: comunicado.id_classe, novo: resultado.affectedRows > 0 })
        );
    }
);

module.exports = {
    checarRepresentante,
    checarAcessoClasse,
    buscarTurmaUsuario,
    checarAcessoComunicado,
    criarComunicado,
    listarComunicados,
    listarStatusVisualizacao,
    checarRepresentanteNoComunicado,
    buscarComunicadoPorId,
    atualizarComunicado,
    excluirComunicado,
    marcarComoVisto
};
