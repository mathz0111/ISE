const express = require('express');
const usuarioModel = require('../model/usuariomodel');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../middleware/authMiddleware');

const router = express.Router();

const listarUsuarios = (req, res) => {

    usuarioModel.buscarUsuarios((erro, resultados) => {

        if (erro) {
            return res.status(500).json({
                erro: 'Erro ao buscar usuários'
            });
        }

        res.json(resultados);
    });
};

// Login: verifica email e senha usando bcrypt
const login = (req, res) => {
    const { email, senha } = req.body;

    if (!email || !senha) {
        return res.status(400).json({ erro: 'Email e senha são obrigatórios' });
    }

    usuarioModel.buscarPorEmail(email, (erro, resultado) => {
        if (erro) return res.status(500).json({ erro: 'Erro ao consultar o banco de dados' });

        if (!resultado || resultado.length === 0) {
            return res.status(401).json({ erro: 'Usuário ou senha inválidos' });
        }

        const usuario = resultado[0];

        bcrypt.compare(senha, usuario.senha, (cmpErr, igual) => {
                if (cmpErr) return res.status(500).json({ erro: 'Erro ao validar a senha' });

                if (!igual) return res.status(401).json({ erro: 'Usuário ou senha inválidos' });

                // Autenticação bem-sucedida: gerar JWT
                const payload = { id: usuario.id, nome: usuario.nome, email: usuario.email };
                const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' });

                return res.json({ mensagem: 'Autenticado com sucesso', token, usuario: payload });
            });
    });
};

module.exports = {
    listarUsuarios,
    login
};