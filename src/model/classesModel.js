// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

// Importa a conexão já configurada com o banco de dados.
const conexao = require('../database/conexao');

// Confere se o código de uma sala já está cadastrado.
const verificarCodigoAcesso = (codigo_acesso, callback) => {
    const sql = `
        SELECT id
        FROM classes
        WHERE codigo_acesso = ?
        LIMIT 1
    `;

    conexao.query(sql, [codigo_acesso], callback);
};

// Cria uma nova turma com seu curso, série e código compartilhado.
const criarClasse = (dados, callback) => {
    const sql = `
        INSERT INTO classes
            (nome_curso, sigla_curso, serie, codigo_acesso)
        VALUES (?, ?, ?, ?)
    `;

    conexao.query(sql, [
        dados.nome_curso,
        dados.sigla_curso,
        dados.serie,
        dados.codigo_acesso
    ], callback);
};

// Verifica se o usuário possui autorização de representante naquela turma.
const checarRepresentante = (id_usuario, id_classe, callback) => {
    const sql = `
        SELECT 1
        FROM representantes_classes
        WHERE id_usuario = ?
          AND id_classe = ?
        LIMIT 1
    `;

    conexao.query(sql, [id_usuario, id_classe], callback);
};

// Verifica se o aluno já está vinculado à turma.
const checarAluno = (id_usuario, id_classe, callback) => {
    const sql = `
        SELECT 1
        FROM usuarios_classes
        WHERE id_usuario = ?
          AND id_classe = ?
        LIMIT 1
    `;

    conexao.query(sql, [id_usuario, id_classe], callback);
};

// Confere o código escolhido e identifica se o usuário é aluno ou representante.
const entrarNaClasse = (dados, callback) => {
    const sqlClasse = `
        SELECT
            c.id AS id_classe,
            c.nome_curso,
            c.sigla_curso,
            c.serie,
            c.codigo_acesso
        FROM classes c
        WHERE c.id = ?
          AND c.codigo_acesso = ?
        LIMIT 1
    `;

    conexao.query(
        sqlClasse,
        [dados.id_classe, dados.codigo_sala],
        (erroClasse, classes) => {
            if (erroClasse) return callback(erroClasse);

            // Se não encontrou a turma, o código ou o curso informado está errado.
            if (!classes || classes.length === 0) {
                const erro = new Error(
                    'Código da sala inválido ou não pertence ao curso selecionado'
                );
                erro.codigoResposta = 403;
                erro.mensagemResposta = erro.message;
                return callback(erro);
            }

            const acesso = classes[0];

            // O email cadastrado pelos desenvolvedores define quem é representante.
            const sqlRepresentante = `
                SELECT 1
                FROM representantes_configurados rc
                INNER JOIN usuarios u
                    ON LOWER(u.email) = LOWER(rc.email)
                WHERE rc.id_classe = ?
                  AND u.id = ?
                  AND rc.ativo = 1
                LIMIT 1
            `;

            conexao.query(
                sqlRepresentante,
                [acesso.id_classe, dados.id_usuario],
                (erroRepresentante, representantes) => {
                    if (erroRepresentante) return callback(erroRepresentante);

                    acesso.tipo = representantes.length > 0
                        ? 'REPRESENTANTE'
                        : 'ALUNO';

                    concluirEntrada(acesso, dados.id_usuario, callback);
                }
            );
        }
    );
};

// Salva o vínculo do usuário com a turma usando uma transação segura.
const concluirEntrada = (acesso, id_usuario, callback) => {
    conexao.beginTransaction((erroTransacao) => {
        if (erroTransacao) return callback(erroTransacao);

        // Se alguma etapa falhar, desfaz todas as alterações desta entrada.
        const rollback = (erro) => conexao.rollback(() => callback(erro));

        // Adiciona o usuário à turma; IGNORE evita duplicar o mesmo vínculo.
        const inserirAluno = () => {
            const sql = `
                INSERT IGNORE INTO usuarios_classes
                    (id_usuario, id_classe)
                VALUES (?, ?)
            `;

            conexao.query(sql, [id_usuario, acesso.id_classe], (erro) => {
                if (erro) return rollback(erro);

                // Alunos comuns não precisam de vínculo adicional.
                if (acesso.tipo !== 'REPRESENTANTE') {
                    return confirmar();
                }

                // Representantes também recebem autorização específica na turma.
                const sqlRepresentante = `
                    INSERT IGNORE INTO representantes_classes
                        (id_usuario, id_classe)
                    VALUES (?, ?)
                `;

                conexao.query(
                    sqlRepresentante,
                    [id_usuario, acesso.id_classe],
                    (erroRepresentante) => {
                        if (erroRepresentante) return rollback(erroRepresentante);
                        confirmar();
                    }
                );
            });
        };

        // Confirma a entrada somente depois que todos os vínculos foram salvos.
        const confirmar = () => {
            conexao.commit((erroCommit) => {
                if (erroCommit) {
                    return conexao.rollback(() => callback(erroCommit));
                }

                callback(null, acesso);
            });
        };

        inserirAluno();
    });
};

// Retorna todas as turmas disponíveis para o usuário escolher.
const listarClasses = (callback) => {
    const sql = `
        SELECT
            c.id,
            c.nome_curso,
            c.sigla_curso,
            c.serie,
            c.created_at
        FROM classes c
        ORDER BY c.id ASC
    `;

    conexao.query(sql, callback);
};

// Lista os alunos da turma e informa quais deles são representantes.
const listarAlunos = (id_classe, callback) => {
    const sql = `
        SELECT
            u.id,
            u.nome,
            u.email,
            u.turma,
            CASE
                WHEN rc.id_usuario IS NOT NULL THEN 'REPRESENTANTE'
                ELSE 'ALUNO'
            END AS funcao,
            uc.id_classe
        FROM usuarios_classes uc
        INNER JOIN usuarios u
            ON u.id = uc.id_usuario
        LEFT JOIN representantes_classes rc
            ON rc.id_usuario = uc.id_usuario
           AND rc.id_classe = uc.id_classe
        WHERE uc.id_classe = ?
        ORDER BY funcao DESC, u.nome ASC
    `;

    conexao.query(sql, [id_classe], callback);
};

const sairDaClasse = (id_usuario, id_classe, callback) => {
    conexao.query('DELETE FROM representantes_classes WHERE id_usuario = ? AND id_classe = ?', [id_usuario, id_classe], (erroRep) => {
        if (erroRep) return callback(erroRep);
        conexao.query('DELETE FROM usuarios_classes WHERE id_usuario = ? AND id_classe = ?', [id_usuario, id_classe], callback);
    });
};

module.exports = {
    verificarCodigoAcesso,
    criarClasse,
    checarRepresentante,
    checarAluno,
    entrarNaClasse,
    listarClasses,
    listarAlunos,
    sairDaClasse
};
