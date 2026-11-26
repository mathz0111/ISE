// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

const materiasModel = require('../model/materiasModel');

// Obtém o identificador do usuário que veio dentro do token.
const obterIdUsuario = (req) => req.user && (req.user.id || req.user.id_usuario);

// Evita nomes vazios ou textos maiores que o limite definido.
const validarTexto = (valor, limite) => (
    typeof valor === 'string' &&
    valor.trim().length > 0 &&
    valor.trim().length <= limite
);

// Garante que IDs recebidos pela API sejam números positivos.
const validarId = (valor) => Number.isInteger(Number(valor)) && Number(valor) > 0;

// Confere se o token é de representante e pertence à turma informada.
const validarTokenDaTurma = (req, id_classe) => (
    req.user &&
    req.user.tipo_acesso === 'REPRESENTANTE_MATERIAS' &&
    Number(req.user.id_classe) === Number(id_classe)
);

// Junta a validação do token com a confirmação no banco de dados.
const verificarPermissaoRepresentante = (req, id_classe, callback) => {
    const id_usuario = obterIdUsuario(req);

    if (!validarTokenDaTurma(req, id_classe)) {
        return callback(null, false);
    }

    materiasModel.checarRepresentante(
        id_usuario,
        id_classe,
        (erro, resultado) => {
            if (erro) return callback(erro);
            callback(null, Boolean(resultado && resultado.length > 0));
        }
    );
};

// Permite que somente o representante crie uma matéria na própria turma.
const criarMateria = (req, res) => {
    const { nome, professor, id_classe } = req.body;
    const id_usuario = obterIdUsuario(req);

    if (!id_usuario) {
        return res.status(401).json({ erro: 'Usuário não identificado no token' });
    }

    if (!validarTexto(nome, 50) || !validarTexto(professor, 100) || !validarId(id_classe)) {
        return res.status(400).json({
            erro: 'nome, professor e id_classe são obrigatórios e devem ser válidos'
        });
    }

    const idClasseNumerico = Number(id_classe);

    verificarPermissaoRepresentante(req, idClasseNumerico, (erroPermissao, permitido) => {
        if (erroPermissao) {
            console.error(erroPermissao);
            return res.status(500).json({ erro: 'Erro ao verificar a permissão do representante' });
        }

        if (!permitido) {
            return res.status(403).json({
                erro: 'Token de representante inválido ou sem permissão para esta turma'
            });
        }

        materiasModel.criarMateria(
            {
                nome: nome.trim(),
                professor: professor.trim(),
                id_classe: idClasseNumerico
            },
            (erroCriacao, resultadoCriacao) => {
                if (erroCriacao) {
                    console.error(erroCriacao);
                    return res.status(500).json({ erro: 'Erro ao salvar a matéria no banco de dados' });
                }

                return res.status(201).json({
                    mensagem: 'Matéria criada com sucesso',
                    materia: {
                        id: resultadoCriacao.insertId,
                        nome: nome.trim(),
                        professor: professor.trim(),
                        id_classe: idClasseNumerico
                    }
                });
            }
        );
    });
};

// Lista as matérias usando o id_classe escolhido pelo usuário.
const listarMaterias = (req, res) => {
    const { id_classe } = req.query;

    if (!validarId(id_classe)) {
        return res.status(400).json({
            erro: 'O parâmetro id_classe é obrigatório e deve ser válido'
        });
    }

    materiasModel.listarMaterias(Number(id_classe), (erro, resultados) => {
        if (erro) {
            console.error(erro);
            return res.status(500).json({ erro: 'Erro ao buscar matérias' });
        }

        return res.status(200).json(resultados || []);
    });
};

// Atualiza a matéria somente se ela pertencer à turma informada.
const atualizarMateria = (req, res) => {
    const { id } = req.params;
    const { nome, professor, id_classe } = req.body;

    if (!validarId(id) || !validarId(id_classe)) {
        return res.status(400).json({
            erro: 'O ID da matéria e id_classe são obrigatórios e devem ser válidos'
        });
    }

    if (nome === undefined && professor === undefined) {
        return res.status(400).json({
            erro: 'Envie nome, professor ou os dois campos para atualizar'
        });
    }

    if (nome !== undefined && !validarTexto(nome, 50)) {
        return res.status(400).json({ erro: 'O nome deve ser um texto entre 1 e 50 caracteres' });
    }

    if (professor !== undefined && !validarTexto(professor, 100)) {
        return res.status(400).json({ erro: 'O professor deve ser um texto entre 1 e 100 caracteres' });
    }

    const idMateria = Number(id);
    const idClasse = Number(id_classe);

    materiasModel.buscarMateriaPorId(idMateria, idClasse, (erroBusca, resultadoBusca) => {
        if (erroBusca) {
            console.error(erroBusca);
            return res.status(500).json({ erro: 'Erro ao buscar a matéria' });
        }

        if (!resultadoBusca || resultadoBusca.length === 0) {
            return res.status(404).json({
                erro: 'Matéria não encontrada nesta turma'
            });
        }

        verificarPermissaoRepresentante(req, idClasse, (erroPermissao, permitido) => {
            if (erroPermissao) {
                console.error(erroPermissao);
                return res.status(500).json({ erro: 'Erro ao verificar a permissão do representante' });
            }

            if (!permitido) {
                return res.status(403).json({
                    erro: 'Token de representante inválido ou sem permissão para esta turma'
                });
            }

            const dados = {};
            if (nome !== undefined) dados.nome = nome.trim();
            if (professor !== undefined) dados.professor = professor.trim();

            materiasModel.atualizarMateria(idMateria, idClasse, dados, (erroAlteracao, resultadoAlteracao) => {
                if (erroAlteracao) {
                    console.error(erroAlteracao);
                    return res.status(500).json({ erro: 'Erro ao atualizar a matéria' });
                }

                if (resultadoAlteracao.affectedRows === 0) {
                    return res.status(404).json({ erro: 'Matéria não encontrada nesta turma' });
                }

                return res.status(200).json({ mensagem: 'Matéria atualizada com sucesso' });
            });
        });
    });
};

// Exclui a matéria somente com autorização e turma compatíveis.
const excluirMateria = (req, res) => {
    const { id } = req.params;
    const { id_classe } = req.body;

    if (!validarId(id) || !validarId(id_classe)) {
        return res.status(400).json({
            erro: 'O ID da matéria e id_classe são obrigatórios e devem ser válidos'
        });
    }

    const idMateria = Number(id);
    const idClasse = Number(id_classe);

    materiasModel.buscarMateriaPorId(idMateria, idClasse, (erroBusca, resultadoBusca) => {
        if (erroBusca) {
            console.error(erroBusca);
            return res.status(500).json({ erro: 'Erro ao buscar a matéria' });
        }

        if (!resultadoBusca || resultadoBusca.length === 0) {
            return res.status(404).json({ erro: 'Matéria não encontrada nesta turma' });
        }

        verificarPermissaoRepresentante(req, idClasse, (erroPermissao, permitido) => {
            if (erroPermissao) {
                console.error(erroPermissao);
                return res.status(500).json({ erro: 'Erro ao verificar a permissão do representante' });
            }

            if (!permitido) {
                return res.status(403).json({
                    erro: 'Token de representante inválido ou sem permissão para esta turma'
                });
            }

            materiasModel.excluirMateria(idMateria, idClasse, (erroExclusao, resultadoExclusao) => {
                if (erroExclusao) {
                    console.error(erroExclusao);
                    return res.status(500).json({ erro: 'Erro ao excluir a matéria' });
                }

                if (resultadoExclusao.affectedRows === 0) {
                    return res.status(404).json({ erro: 'Matéria não encontrada nesta turma' });
                }

                return res.status(200).json({ mensagem: 'Matéria excluída com sucesso' });
            });
        });
    });
};

module.exports = {
    criarMateria,
    listarMaterias,
    atualizarMateria,
    excluirMateria
};
