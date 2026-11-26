// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.


(() => {
    'use strict';

    const THEME_KEY = 'ise-tema';
    const SETTINGS_KEY = 'ise-acessibilidade-v1';

    const DEFAULTS = {
        fontScale: 100,
        letterSpacing: 0,
        lineHeight: 1.5,
        highContrast: false,
        colorVision: 'none',
        mouseSize: 'normal'
    };

    function readStorage(key, fallback = null) {
        try {
            const value = localStorage.getItem(key);
            return value === null ? fallback : value;
        } catch {
            return fallback;
        }
    }

    function saveStorage(key, value) {
        try {
            localStorage.setItem(key, value);
        } catch {
            // A interface continua funcionando sem armazenamento.
        }
    }

    function loadSettings() {
        try {
            const saved = JSON.parse(
                readStorage(SETTINGS_KEY, '{}')
            );
            let remote = null;
            try {
                const user = typeof API !== 'undefined' ? API.usuario() : null;
                remote = user?.preferencias_acessibilidade || null;
                if (typeof remote === 'string') remote = JSON.parse(remote);
            } catch {
                remote = null;
            }
            const source = remote && typeof remote === 'object' ? remote : saved;

            return {
                fontScale: [80, 90, 100, 110, 120, 130, 140, 150]
                    .includes(source.fontScale)
                    ? source.fontScale : DEFAULTS.fontScale,

                letterSpacing:
                    Number.isFinite(source.letterSpacing) &&
                        source.letterSpacing >= 0 &&
                        source.letterSpacing <= 0.15
                        ? source.letterSpacing : DEFAULTS.letterSpacing,

                lineHeight:
                    Number.isFinite(source.lineHeight) &&
                        source.lineHeight >= 1.5 &&
                        source.lineHeight <= 2.5
                        ? source.lineHeight : DEFAULTS.lineHeight,

                highContrast: source.highContrast === true,

                colorVision: [
                    'none',
                    'protanopia',
                    'deuteranopia',
                    'tritanopia',
                    'achromatopsia'
                ].includes(source.colorVision)
                    ? source.colorVision
                    : 'none',

                // Aceita somente tamanhos de ponteiro oferecidos pela interface.
                mouseSize: ['normal', 'large', 'extra-large'].includes(source.mouseSize)
                    ? source.mouseSize
                    : DEFAULTS.mouseSize

            };


        } catch {
            return { ...DEFAULTS };
        }
    }

    const settings = loadSettings();

    let settingsDirty = false;
    let syncTimer = null;

    function saveSettings() {
        saveStorage(SETTINGS_KEY, JSON.stringify(settings));
        try {
            const user = typeof API !== 'undefined' ? API.usuario() : null;
            if (user) {
                user.preferencias_acessibilidade = { ...settings };
                saveStorage('usuario', JSON.stringify(user));
            }
            if (!settingsDirty || !user?.id || typeof API === 'undefined') return;
            clearTimeout(syncTimer);
            syncTimer = setTimeout(() => {
                API.request(`/usuarios/${user.id}`, {
                    method: 'PATCH',
                    body: JSON.stringify({ preferencias_acessibilidade: settings }),
                    redirectOn401: false
                }).catch(() => {});
            }, 350);
        } catch {
            // O armazenamento local continua sendo o fallback da experiência.
        }
    }

    function applyTheme(theme) {
        const validTheme = theme === 'dark' ? 'dark' : 'light';

        document.documentElement.setAttribute(
            'data-theme',
            validTheme
        );

        const button = document.getElementById('theme-toggle');

        if (button) {
            const isDark = validTheme === 'dark';

            button.setAttribute('aria-pressed', String(isDark));
            button.setAttribute(
                'aria-label',
                isDark ? 'Ativar modo claro' : 'Ativar modo escuro'
            );

            const label = button.querySelector('.theme-toggle-label');

            if (label) {
                label.textContent = isDark ? 'Modo claro' : 'Modo escuro';
            }
        }

        // Troca a marca entre a versão clara e a versão para fundo escuro.
        document.querySelectorAll('img[data-logo-light][data-logo-dark]').forEach(logo => {
            const nextSrc = validTheme === 'dark' ? logo.dataset.logoDark : logo.dataset.logoLight;
            if (nextSrc && logo.getAttribute('src') !== nextSrc) logo.setAttribute('src', nextSrc);
        });

        saveStorage(THEME_KEY, validTheme);
    }

    // Cria filtros SVG locais para simulações aproximadas de percepção de cores.
    // O painel de acessibilidade fica fora do filtro para continuar legível e utilizável.
    function ensureColorVisionFilters() {
        if (document.getElementById('ise-color-filter-defs')) return;

        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.id = 'ise-color-filter-defs';
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('focusable', 'false');
        svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';

        const filters = [
            {
                id: 'ise-protanopia-filter',
                values: '0.567 0.433 0 0 0  0.558 0.442 0 0 0  0 0.242 0.758 0 0  0 0 0 1 0'
            },
            {
                id: 'ise-deuteranopia-filter',
                values: '0.625 0.375 0 0 0  0.7 0.3 0 0 0  0 0.3 0.7 0 0  0 0 0 1 0'
            },
            {
                id: 'ise-tritanopia-filter',
                values: '0.95 0.05 0 0 0  0 0.433 0.567 0 0  0 0.475 0.525 0 0  0 0 0 1 0'
            }
        ];

        filters.forEach(item => {
            const filter = document.createElementNS('http://www.w3.org/2000/svg', 'filter');
            filter.id = item.id;
            filter.setAttribute('color-interpolation-filters', 'sRGB');
            const matrix = document.createElementNS('http://www.w3.org/2000/svg', 'feColorMatrix');
            matrix.setAttribute('type', 'matrix');
            matrix.setAttribute('values', item.values);
            filter.appendChild(matrix);
            svg.appendChild(filter);
        });

        document.body.prepend(svg);
    }

    function applySettings() {
        const root = document.documentElement;

        root.style.setProperty(
            '--accessibility-font-scale',
            `${settings.fontScale}%`
        );

        root.style.setProperty(
            '--accessibility-letter-spacing',
            `${settings.letterSpacing}em`
        );

        root.style.setProperty(
            '--accessibility-line-height',
            String(settings.lineHeight)
        );

        root.dataset.fontScale = String(settings.fontScale);

        // Escala tamanhos definidos em px/rem/em pelo CSS do projeto, não apenas o tamanho raiz.
        const scale = settings.fontScale / 100;
        document.querySelectorAll('body *').forEach(element => {
            if (element.closest('#accessibility-panel') || element.id === 'accessibility-trigger' ||
                element.closest('#accessibility-trigger') || element.id === 'ise-color-filter-defs') return;
            if (!element.dataset.iseOriginalFontSize) {
                const computed = window.getComputedStyle(element).fontSize;
                if (computed && computed.endsWith('px')) element.dataset.iseOriginalFontSize = computed;
            }
            const original = Number.parseFloat(element.dataset.iseOriginalFontSize);
            if (Number.isFinite(original)) element.style.setProperty('font-size', `${original * scale}px`, 'important');
        });

        const fontValue = document.getElementById('font-value');
        const letterValue = document.getElementById('letter-value');
        const lineValue = document.getElementById('line-value');

        if (fontValue) fontValue.textContent = `${settings.fontScale}%`;
        if (letterValue) {
            letterValue.textContent =
                `${Number(settings.letterSpacing.toFixed(3))} em`;
        }
        if (lineValue) {
            lineValue.textContent =
                Number(settings.lineHeight.toFixed(2)).toString();
        }

        document.documentElement.setAttribute(
            'data-high-contrast',
            String(settings.highContrast)
        );

        document.documentElement.setAttribute(
            'data-color-vision',
            settings.colorVision
        );

        // O CSS usa este atributo para trocar o cursor por uma versão maior.
        document.documentElement.setAttribute('data-mouse-size', settings.mouseSize);

        const contrastToggle = document.getElementById('high-contrast-toggle');
        const colorVisionFilter = document.getElementById('color-vision-filter');
        const mouseSizeSelect = document.getElementById('mouse-size-select');

        if (contrastToggle) {
            contrastToggle.checked = settings.highContrast;
        }

        if (colorVisionFilter) {
            colorVisionFilter.value = settings.colorVision;
        }

        if (mouseSizeSelect) {
            mouseSizeSelect.value = settings.mouseSize;
        }

        saveSettings();
    }

    function createThemeButton() {
        const actions = document.querySelector('.app-bar-actions');
        const isAuthenticationPage = Boolean(
            document.querySelector('.login-container, .registration-card')
        );

        // Páginas internas usam o cabeçalho. Login/cadastro recebem
        // um botão fixo no canto superior direito, sem alterar o layout do formulário.
        if (!actions && !isAuthenticationPage) return;

        let button = document.getElementById('theme-toggle');

        if (!button) {
            button = document.createElement('button');
            button.id = 'theme-toggle';
            button.type = 'button';
            button.className = actions
                ? 'theme-toggle'
                : 'theme-toggle theme-toggle-floating';
            button.setAttribute('aria-pressed', 'false');
            button.setAttribute('aria-label', 'Ativar modo escuro');
            button.setAttribute('aria-label', 'Alternar modo claro e escuro');

            button.innerHTML = `
                <span class="theme-icon theme-icon-sun" aria-hidden="true">☀</span>
                <span class="theme-icon theme-icon-moon" aria-hidden="true">☾</span>
                <span class="theme-toggle-label">Modo escuro</span>
            `;

            if (actions) {
                actions.prepend(button);
            } else {
                document.body.appendChild(button);
            }
        }

        // Evita registrar mais de um evento no botão.
        if (button.dataset.themeHandlerAttached !== 'true') {
            button.dataset.themeHandlerAttached = 'true';
            button.addEventListener('click', () => {
                const current = document.documentElement.getAttribute('data-theme');
                applyTheme(current === 'dark' ? 'light' : 'dark');
            });
        }
    }

    function createAccessibilityPanel() {
        if (document.getElementById('accessibility-trigger')) return;

        const trigger = document.createElement('button');
        trigger.id = 'accessibility-trigger';
        trigger.type = 'button';
        trigger.className = 'accessibility-trigger';
        trigger.setAttribute('aria-controls', 'accessibility-panel');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.setAttribute('aria-label', 'Abrir painel de acessibilidade');

        trigger.innerHTML = `
            <span class="accessibility-trigger-icon" aria-hidden="true">♿</span>
            <span>Acessibilidade</span>
        `;

        const panel = document.createElement('section');
        panel.id = 'accessibility-panel';
        panel.className = 'accessibility-panel';
        panel.hidden = true;
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-modal', 'false');
        panel.setAttribute('aria-labelledby', 'accessibility-title');

        panel.innerHTML = `
            <header class="accessibility-header">
                <div class="accessibility-heading">
                    <span class="accessibility-kicker">ISE • INCLUSÃO</span>
                    <h2 id="accessibility-title">Acessibilidade</h2>
                    <p>Personalize sua experiência de leitura.</p>
                </div>

                <button type="button"
                        class="accessibility-close"
                        aria-label="Fechar painel de acessibilidade">
                    <span aria-hidden="true">×</span>
                </button>
            </header>

            <div class="accessibility-content">
                <section class="accessibility-section"
                         aria-labelledby="font-heading">
                    <div class="accessibility-section-title">
                        <span class="accessibility-section-icon"
                              aria-hidden="true">Aa</span>
                        <div>
                            <h3 id="font-heading">Tamanho do texto</h3>
                            <p>Ajuste a leitura ao seu conforto.</p>
                        </div>
                        <output id="font-value" for="font-slider">100%</output>
                    </div>

                    <input id="font-slider"
                           class="accessibility-slider"
                           type="range"
                           min="80"
                           max="150"
                           step="10"
                           value="100"
                           aria-label="Tamanho do texto">

                    <div class="accessibility-range-labels">
                        <span>Menor</span>
                        <span>Maior</span>
                    </div>

                    <button type="button"
                            class="accessibility-reset"
                            data-reset="font">
                        Restaurar tamanho
                    </button>
                </section>

                <section class="accessibility-section"
                         aria-labelledby="letter-heading">
                    <div class="accessibility-section-title">
                        <span class="accessibility-section-icon"
                              aria-hidden="true">↔</span>
                        <div>
                            <h3 id="letter-heading">Espaço entre letras</h3>
                            <p>Melhore a separação das palavras.</p>
                        </div>
                        <output id="letter-value">0 em</output>
                    </div>

                    <div class="accessibility-button-row">
                        <button type="button"
                                data-adjust="letter-down"
                                aria-label="Diminuir espaço entre letras">−</button>
                        <button type="button"
                                data-adjust="letter-up">Aumentar</button>
                        <button type="button"
                                data-reset="letter"
                                aria-label="Restaurar espaço entre letras">↺</button>
                    </div>
                </section>

                <section class="accessibility-section"
                         aria-labelledby="line-heading">
                    <div class="accessibility-section-title">
                        <span class="accessibility-section-icon"
                              aria-hidden="true">☷</span>
                        <div>
                            <h3 id="line-heading">Espaço entre linhas</h3>
                            <p>Deixe os parágrafos mais arejados.</p>
                        </div>
                        <output id="line-value">1.5</output>
                    </div>

                    <div class="accessibility-button-row">
                        <button type="button"
                                data-adjust="line-down"
                                aria-label="Diminuir espaço entre linhas">−</button>
                        <button type="button"
                                data-adjust="line-up">Aumentar</button>
                        <button type="button"
                                data-reset="line"
                                aria-label="Restaurar espaço entre linhas">↺</button>
                    </div>
                </section>
            
<section class="accessibility-section"
         aria-labelledby="contrast-heading">
    <div class="accessibility-section-title">
        <span class="accessibility-section-icon"
              aria-hidden="true">◐</span>
        <div>
            <h3 id="contrast-heading">Contraste</h3>
            <p>Melhore a distinção entre textos e fundos.</p>
        </div>
    </div>

    <label class="accessibility-toggle-row" for="high-contrast-toggle">
        <span>
            <strong>Alto contraste</strong>
            <span class="accessibility-toggle-description">
                Reforçar cores, textos e contornos.
            </span>
        </span>
        <input id="high-contrast-toggle" type="checkbox">
    </label>
</section>

<section class="accessibility-section"
         aria-labelledby="mouse-heading">
    <div class="accessibility-section-title">
        <span class="accessibility-section-icon" aria-hidden="true">⌖</span>
        <div>
            <h3 id="mouse-heading">Tamanho do mouse</h3>
            <p>Aumente o ponteiro para localizá-lo com mais facilidade.</p>
        </div>
    </div>

    <label class="accessibility-field-label" for="mouse-size-select">Tamanho do ponteiro</label>
    <select id="mouse-size-select" class="accessibility-select">
        <option value="normal">Normal</option>
        <option value="large">Grande</option>
        <option value="extra-large">Muito grande</option>
    </select>
</section>

<section class="accessibility-section"
         aria-labelledby="color-vision-heading">
    <div class="accessibility-section-title">
        <span class="accessibility-section-icon"
              aria-hidden="true">◉</span>
        <div>
            <h3 id="color-vision-heading">Filtros de daltonismo</h3>
            <p>Experimente ajustes de cores para diferentes percepções.</p>
        </div>
    </div>

    <label class="accessibility-field-label" for="color-vision-filter">
        Tipo de filtro
    </label>

    <select id="color-vision-filter" class="accessibility-select">
        <option value="none">Nenhum filtro</option>
        <option value="protanopia">Protanopia</option>
        <option value="deuteranopia">Deuteranopia</option>
        <option value="tritanopia">Tritanopia</option>
        <option value="achromatopsia">Escala de cinza</option>
    </select>

    <p class="accessibility-note">
        Os filtros são simulações visuais e não substituem testes de acessibilidade.
    </p>
</section>
            </div>

            <footer class="accessibility-footer">
                <span class="accessibility-saved" role="status">
                    Preferências salvas automaticamente
                </span>
                <button type="button"
                        class="accessibility-reset-all"
                        data-reset="all">
                    Restaurar tudo
                </button>
            </footer>
        `
            ;


        document.body.append(trigger, panel);

        const closeButton = panel.querySelector('.accessibility-close');
        const fontSlider = panel.querySelector('#font-slider');

        function openPanel() {
            panel.hidden = false;
            trigger.setAttribute('aria-expanded', 'true');
            closeButton.focus();
        }

        function closePanel(returnFocus = true) {
            panel.hidden = true;
            trigger.setAttribute('aria-expanded', 'false');

            if (returnFocus) trigger.focus();
        }

        trigger.addEventListener('click', () => {
            if (panel.hidden) openPanel();
            else closePanel();
        });

        closeButton.addEventListener('click', () => closePanel());

        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && !panel.hidden) {
                closePanel();
            }

            if (event.key === 'Tab' && !panel.hidden) {
                const focusable = [
                    ...panel.querySelectorAll(
                        'button:not(:disabled), input:not(:disabled), select:not(:disabled)'
                    )
                ];

                const first = focusable[0];
                const last = focusable[focusable.length - 1];

                if (event.shiftKey &&
                    document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey &&
                    document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        });

        fontSlider.addEventListener('input', () => {
            settings.fontScale = Number(fontSlider.value);
            settingsDirty = true;
            applySettings();
        });

        panel.addEventListener('click', event => {
            const adjust = event.target.closest('[data-adjust]');
            const reset = event.target.closest('[data-reset]');

            if (adjust) {
                switch (adjust.dataset.adjust) {
                    case 'letter-up':
                        settings.letterSpacing = Math.min(
                            0.15, settings.letterSpacing + 0.025
                        );
                        break;
                    case 'letter-down':
                        settings.letterSpacing = Math.max(
                            0, settings.letterSpacing - 0.025
                        );
                        break;
                    case 'line-up':
                        settings.lineHeight = Math.min(
                            2.5, settings.lineHeight + 0.25
                        );
                        break;
                    case 'line-down':
                        settings.lineHeight = Math.max(
                            1.5, settings.lineHeight - 0.25
                        );
                        break;
                }

                settingsDirty = true;
                applySettings();
            }

            if (reset) {
                switch (reset.dataset.reset) {
                    case 'font':
                        settings.fontScale = DEFAULTS.fontScale;
                        break;
                    case 'letter':
                        settings.letterSpacing = DEFAULTS.letterSpacing;
                        break;
                    case 'line':
                        settings.lineHeight = DEFAULTS.lineHeight;
                        break;
                    case 'all':
                        Object.assign(settings, DEFAULTS);
                        break;
                }

                fontSlider.value = String(settings.fontScale);
                settingsDirty = true;
                applySettings();
            }
        });

        fontSlider.value = String(settings.fontScale);

        const contrastToggle = panel.querySelector('#high-contrast-toggle');
        const colorVisionFilter = panel.querySelector('#color-vision-filter');

        contrastToggle.addEventListener('change', () => {
            settings.highContrast = contrastToggle.checked;
            settingsDirty = true;
            applySettings();
        });

        colorVisionFilter.addEventListener('change', () => {
            settings.colorVision = colorVisionFilter.value;
            settingsDirty = true;
            applySettings();
        });

        // Persiste o tamanho escolhido e aplica o novo cursor imediatamente.
        const mouseSizeSelect = panel.querySelector('#mouse-size-select');
        mouseSizeSelect.addEventListener('change', () => {
            settings.mouseSize = mouseSizeSelect.value;
            settingsDirty = true;
            applySettings();
        });
    }


    // Cria uma descrição flutuante para imagens, links e botões.
    // O evento delegado também cobre elementos inseridos depois por JavaScript.
    function setupHoverDescriptions() {
        if (document.getElementById('ise-hover-description')) return;

        const tooltip = document.createElement('div');
        tooltip.id = 'ise-hover-description';
        tooltip.className = 'ise-hover-description';
        tooltip.setAttribute('role', 'tooltip');
        tooltip.hidden = true;
        document.body.appendChild(tooltip);

        let activeElement = null;

        function getDescription(element) {
            if (element.dataset.tooltip) return element.dataset.tooltip.trim();
            if (element.tagName === 'IMG') return element.alt?.trim() || 'Imagem';
            return (element.getAttribute('aria-label') || '')
                .replace(/\s+/g, ' ').trim();
        }

        function hideTooltip() {
            activeElement = null;
            tooltip.hidden = true;
        }

        function showTooltip(element) {
            const description = getDescription(element);
            if (!description || element.closest('#accessibility-panel') || element.closest('.app-bar')) return;
            activeElement = element;
            tooltip.textContent = description;
            tooltip.hidden = false;
            const rect = element.getBoundingClientRect();
            const left = Math.min(Math.max(8, rect.left + rect.width / 2), window.innerWidth - 8);
            tooltip.style.left = `${left}px`;
            const placeBelow = rect.top < 90;
            tooltip.dataset.placement = placeBelow ? 'below' : 'above';
            tooltip.style.top = `${placeBelow ? rect.bottom + 10 : Math.max(8, rect.top - 10)}px`;
        }

        document.addEventListener('pointerover', (event) => {
            const element = event.target.closest('img, a, button');
            if (element) showTooltip(element);
        });
        document.addEventListener('pointerout', (event) => {
            if (activeElement && !activeElement.contains(event.relatedTarget)) hideTooltip();
        });
        document.addEventListener('focusin', (event) => {
            const element = event.target.closest('img, a, button');
            if (element) showTooltip(element);
        });
        document.addEventListener('focusout', hideTooltip);
        window.addEventListener('scroll', hideTooltip, { passive: true });
    }

    // Disponibiliza o VLibras em todas as páginas que carregam este módulo.
    // O carregamento é centralizado aqui para evitar widgets duplicados.
    function setupVLibras() {
        if (document.querySelector('[vw].enabled') || document.getElementById('vlibras-plugin-script')) {
            return;
        }

        const widget = document.createElement('div');
        widget.setAttribute('vw', '');
        widget.className = 'enabled';
        widget.innerHTML = `
            <div vw-access-button class="active" aria-label="Abrir tradutor VLibras"></div>
            <div vw-plugin-wrapper>
                <div class="vw-plugin-top-wrapper"></div>
            </div>
        `;
        document.body.appendChild(widget);

        const script = document.createElement('script');
        script.id = 'vlibras-plugin-script';
        script.src = 'https://vlibras.gov.br/app/vlibras-plugin.js';
        script.async = true;
        script.onload = () => {
            if (window.VLibras && !window.__iseVLibrasInitialized) {
                window.__iseVLibrasInitialized = true;
                new window.VLibras.Widget({
                    rootPath: 'https://vlibras.gov.br/app',
                    personalization: 'https://vlibras.gov.br/config/default_logo.json',
                    avatar: 'random',
                    position: 'R'
                });
            }
        };
        document.body.appendChild(script);
    }

    function start() {
        const savedTheme = readStorage(THEME_KEY, 'light');

        setupHoverDescriptions();
        setupVLibras();
        createThemeButton();
        applyTheme(savedTheme);
        createAccessibilityPanel();
        ensureColorVisionFilters();
        applySettings();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();
