(() => {
    const backdrop = document.getElementById('data-center-backdrop');
    const image = new Image();
    image.alt = '';
    image.decoding = 'async';
    backdrop.append(image);
    const scenes = [
        'cold-aisle',
        'fiber-crossconnect',
        'liquid-cooling',
        'gpu-cluster',
        'security-cages',
        'raised-floor',
        'dark-control-room',
        'overhead-busway',
        'edge-module',
        'network-spine',
        'carrier-hall',
        'thermal-gallery'
    ];
    const storageKey = 'linktreePreviousDataCenter';

    function chooseScene() {
        let previousScene;
        try {
            previousScene = sessionStorage.getItem(storageKey);
        } catch {
            // The background still works when browser storage is unavailable.
        }

        const availableScenes = scenes.filter(scene => scene !== previousScene);
        const scene = availableScenes[Math.floor(Math.random() * availableScenes.length)];
        backdrop.hidden = true;
        image.src = `backgrounds/${scene}.webp`;

        try {
            sessionStorage.setItem(storageKey, scene);
        } catch {
            // Without storage, consecutive visits can pick the same scene.
        }
    }

    image.addEventListener('load', () => {
        backdrop.hidden = false;
    });

    image.addEventListener('error', () => {
        backdrop.hidden = true;
    });

    chooseScene();
    window.addEventListener('pageshow', event => {
        if (event.persisted) chooseScene();
    });
})();
