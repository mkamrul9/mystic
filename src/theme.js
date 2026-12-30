// Runs before the page is drawn, so the chosen look never flashes the wrong colors.
(() => {
    const system = matchMedia('(prefers-color-scheme: light)');
    window.mysticTheme = choice => {
        if (choice) try { choice === 'auto' ? localStorage.removeItem('mystic_theme') : localStorage.setItem('mystic_theme', choice); } catch { /* applies to this visit */ }
        let saved = choice;
        if (!saved) try { saved = localStorage.getItem('mystic_theme'); } catch { /* use the device setting */ }
        const look = ['light', 'dark'].includes(saved) ? saved : system.matches ? 'light' : 'dark';
        document.documentElement.dataset.theme = look;
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', look === 'light' ? '#f5f3f8' : '#14131c');
        window.mysticThemeChoice = ['light', 'dark'].includes(saved) ? saved : 'auto';
    };
    window.mysticTheme();
    system.addEventListener('change', () => { if (window.mysticThemeChoice === 'auto') window.mysticTheme(); });
})();
