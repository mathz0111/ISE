// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

document.addEventListener('DOMContentLoaded', () => {
    if (!API.requireAuth()) return;
    const user = API.usuario() || {};
    const form = document.getElementById('profile-form');
    const preview = document.getElementById('profile-preview');
    const hiddenPhoto = document.getElementById('foto-perfil');
    const fileInput = document.getElementById('foto-arquivo');
    const removePhoto = document.getElementById('remove-photo');
    const cropper = document.getElementById('photo-cropper');
    const canvas = document.getElementById('photo-canvas');
    const zoomInput = document.getElementById('photo-zoom');
    const xInput = document.getElementById('photo-x');
    const yInput = document.getElementById('photo-y');
    const applyCrop = document.getElementById('apply-crop');
    let sourceImage = null;

    const fallback = () => `data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" rx="60" fill="%23dbeafe"/><text x="60" y="72" text-anchor="middle" font-size="42" fill="%230051d5">${encodeURIComponent(initials(user.nome))}</text></svg>`;
    const setPreview = (value) => { preview.src = value || fallback(); };
    const resetCropControls = () => { zoomInput.value = '1'; xInput.value = '0'; yInput.value = '0'; };

    form.nome.value = user.nome || '';
    form.email.value = user.email || '';
    form.telefone.value = user.telefone || '';
    form.turma.value = user.turma || 'SEM_SEPARACAO';
    hiddenPhoto.value = user.foto_perfil || '';
    setPreview(user.foto_perfil);
    document.querySelectorAll('[data-action="logout"]').forEach((button) => button.onclick = () => API.logout());

    const drawCrop = () => {
        if (!sourceImage) return;
        const size = canvas.width;
        const zoom = Number(zoomInput.value);
        const coverScale = Math.max(size / sourceImage.naturalWidth, size / sourceImage.naturalHeight) * zoom;
        const width = sourceImage.naturalWidth * coverScale;
        const height = sourceImage.naturalHeight * coverScale;
        const extraX = Math.max(0, width - size);
        const extraY = Math.max(0, height - size);
        const offsetX = (size - width) / 2 + Number(xInput.value) * extraX / 2;
        const offsetY = (size - height) / 2 + Number(yInput.value) * extraY / 2;
        const context = canvas.getContext('2d');
        context.clearRect(0, 0, size, size);
        context.fillStyle = '#0b1220';
        context.fillRect(0, 0, size, size);
        context.drawImage(sourceImage, offsetX, offsetY, width, height);
    };

    fileInput.addEventListener('change', () => {
        const file = fileInput.files[0];
        if (!file) return;
        if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
            fileInput.value = '';
            return toast('Escolha uma imagem PNG, JPG ou WEBP.', 'error');
        }
        const reader = new FileReader();
        reader.onload = () => {
            const image = new Image();
            image.onload = () => {
                sourceImage = image;
                resetCropControls();
                cropper.hidden = false;
                drawCrop();
            };
            image.src = reader.result;
        };
        reader.readAsDataURL(file);
    });

    [zoomInput, xInput, yInput].forEach((input) => input.addEventListener('input', drawCrop));
    applyCrop.addEventListener('click', () => {
        if (!sourceImage) return;
        hiddenPhoto.value = canvas.toDataURL('image/jpeg', 0.84);
        setPreview(hiddenPhoto.value);
        cropper.hidden = true;
        sourceImage = null;
        toast('Recorte aplicado. Clique em “Salvar alterações” para confirmar.', 'success');
    });

    removePhoto.onclick = () => {
        hiddenPhoto.value = '';
        fileInput.value = '';
        sourceImage = null;
        cropper.hidden = true;
        setPreview('');
    };

    form.onsubmit = async (event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(form));
        Object.keys(data).forEach((key) => { if (!data[key] && key !== 'foto_perfil') delete data[key]; });
        try {
            const result = await API.request(`/usuarios/${user.id}`, {
                method: 'PATCH',
                body: JSON.stringify(data),
                redirectOn401: false
            });
            const atualizado = { ...user, nome: data.nome || user.nome, email: data.email || user.email, telefone: data.telefone || user.telefone, turma: data.turma || user.turma || 'SEM_SEPARACAO', foto_perfil: data.foto_perfil || null };
            localStorage.setItem('usuario', JSON.stringify(atualizado));
            toast(result.mensagem || 'Perfil atualizado.', 'success');
        } catch (error) { toast(error.message, 'error'); }
    };
});
