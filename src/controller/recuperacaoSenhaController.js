const crypto = require('crypto');
const bcrypt = require('bcrypt');
const nodemailer = require('nodemailer');
const recuperacaoModel = require('../model/recuperacaoSenhaModel');

const TEMPO_TOKEN_MINUTOS = 15;
const JANELA_RATE_LIMIT_MS = 15 * 60 * 1000;
const solicitacoesPorIp = new Map();
const redefinicoesPorIp = new Map();
const RESPOSTA_GENERICA = 'Se o e-mail estiver cadastrado, você receberá um link para redefinir sua senha.';

function dentroDoLimite(mapa, chave, limite) {
    const agora = Date.now();
    if (mapa.size > 10000) {
        for (const [ip, registro] of mapa) {
            if (agora - registro.inicio >= JANELA_RATE_LIMIT_MS) mapa.delete(ip);
        }
    }
    const atual = mapa.get(chave);
    if (!atual || agora - atual.inicio >= JANELA_RATE_LIMIT_MS) {
        mapa.set(chave, { inicio: agora, quantidade: 1 });
        return true;
    }
    if (atual.quantidade >= limite) return false;
    atual.quantidade += 1;
    return true;
}

function emailValido(email) {
    return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function smtpConfigurado() {
    return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
}

function escaparHtml(valor) {
    return String(valor || '').replace(/[&<>"']/g, (caractere) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[caractere]));
}

async function enviarEmailRedefinicao(usuario, url) {
    if (!smtpConfigurado()) {
        throw new Error('SMTP do Gmail não está configurado. Informe SMTP_USER e SMTP_PASS no arquivo de ambiente.');
    }

    const porta = Number(process.env.SMTP_PORT || 465);
    const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: porta,
        secure: process.env.SMTP_SECURE === undefined
            ? porta === 465
            : String(process.env.SMTP_SECURE).toLowerCase() === 'true',
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
        }
    });

    const remetente = process.env.SMTP_FROM || process.env.SMTP_USER;
    const nome = escaparHtml(usuario.nome || '');
    await transporter.sendMail({
        from: remetente,
        to: usuario.email,
        subject: 'Redefinição de senha — Plataforma ISE',
        text: `Olá${usuario.nome ? `, ${usuario.nome}` : ''}.\n\nRecebemos uma solicitação para redefinir a senha da sua conta ISE. Acesse o link abaixo em até ${TEMPO_TOKEN_MINUTOS} minutos. O link pode ser usado uma única vez.\n\n${url}\n\nSe você não solicitou esta alteração, ignore esta mensagem.`,
        html: `<main style="font-family:Arial,sans-serif;line-height:1.6;color:#172033;max-width:560px;margin:auto"><h1 style="font-size:22px">Redefinição de senha</h1><p>Olá${nome ? `, ${nome}` : ''}.</p><p>Recebemos uma solicitação para redefinir a senha da sua conta na Plataforma ISE.</p><p><a href="${url}" style="display:inline-block;padding:12px 18px;background:#0051d5;color:#fff;text-decoration:none;border-radius:7px">Criar nova senha</a></p><p>Este link expira em ${TEMPO_TOKEN_MINUTOS} minutos e só pode ser usado uma vez.</p><p>Se você não solicitou esta alteração, ignore esta mensagem. Sua senha não será alterada.</p></main>`
    });
}

const solicitarRedefinicao = async (req, res) => {
    const ip = req.ip || req.socket?.remoteAddress || 'desconhecido';
    if (!dentroDoLimite(solicitacoesPorIp, ip, 5)) {
        return res.status(429).json({ erro: 'Muitas solicitações. Aguarde alguns minutos e tente novamente.' });
    }

    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!emailValido(email)) {
        return res.status(400).json({ erro: 'Informe um endereço de e-mail válido.' });
    }

    // Em produção, não aceitamos solicitações sem serviço de e-mail configurado.
    // Essa checagem acontece antes da consulta à conta para não revelar sua existência.
    if (process.env.NODE_ENV === 'production' && !smtpConfigurado()) {
        return res.status(503).json({ erro: 'O serviço de recuperação está temporariamente indisponível. Tente novamente mais tarde.' });
    }

    try {
        const usuario = await recuperacaoModel.buscarUsuarioPorEmail(email);
        if (!usuario) {
            return res.status(200).json({ mensagem: RESPOSTA_GENERICA });
        }

        const token = crypto.randomBytes(32).toString('base64url');
        const hashToken = crypto.createHash('sha256').update(token).digest('hex');
        const expiracao = new Date(Date.now() + TEMPO_TOKEN_MINUTOS * 60 * 1000)
            .toISOString().slice(0, 19).replace('T', ' ');
        await recuperacaoModel.criarToken(usuario.id, hashToken, expiracao);

        const baseUrl = (process.env.APP_BASE_URL || `http://localhost:${process.env.PORT || 3000}`).replace(/\/$/, '');
        const url = `${baseUrl}/redefinirSenha.html?token=${encodeURIComponent(token)}`;
        await enviarEmailRedefinicao(usuario, url);
        return res.status(200).json({ mensagem: RESPOSTA_GENERICA });
    } catch (erro) {
        console.error('Falha na solicitação de redefinição de senha:', erro.message);
        return res.status(500).json({ erro: 'Não foi possível processar a solicitação. Tente novamente mais tarde.' });
    }
};

const redefinirSenha = async (req, res) => {
    const ip = req.ip || req.socket?.remoteAddress || 'desconhecido';
    if (!dentroDoLimite(redefinicoesPorIp, ip, 10)) {
        return res.status(429).json({ erro: 'Muitas tentativas. Aguarde alguns minutos e tente novamente.' });
    }

    const { token, novaSenha } = req.body || {};
    if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{40,50}$/.test(token)) {
        return res.status(400).json({ erro: 'O link de redefinição é inválido ou expirou. Solicite um novo link.' });
    }
    if (typeof novaSenha !== 'string' || novaSenha.length < 6 || novaSenha.length > 128 || novaSenha.trim() === '') {
        return res.status(400).json({ erro: 'A nova senha deve ter entre 6 e 128 caracteres e não pode ficar vazia.' });
    }

    try {
        const hashToken = crypto.createHash('sha256').update(token).digest('hex');
        const senhaHash = await bcrypt.hash(novaSenha, 10);
        const alterada = await recuperacaoModel.redefinirSenha(hashToken, senhaHash);
        if (!alterada) {
            return res.status(400).json({ erro: 'O link de redefinição é inválido, expirou ou já foi utilizado. Solicite um novo link.' });
        }
        return res.status(200).json({ mensagem: 'Senha redefinida com sucesso. Agora você pode entrar com a nova senha.' });
    } catch (erro) {
        console.error('Falha ao redefinir senha:', erro.message);
        return res.status(500).json({ erro: 'Não foi possível redefinir a senha. Tente novamente mais tarde.' });
    }
};

module.exports = { solicitarRedefinicao, redefinirSenha };
