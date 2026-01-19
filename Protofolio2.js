/**
 * ====================================================================
 *  SYSTEM KERNEL: MK-OS v4.0
 *  ARCHITECT: ENG. MOHAMED ALKILLANY
 *  TYPE: CORE JAVASCRIPT CONTROLLER
 * ====================================================================
 */

'use strict';

class MK_OS {
    constructor() {
        this.config = {
            soundEnabled: false,
            colors: {
                cyan: 0x00f3ff,
                grid: 0x0044ff
            }
        };
        
        // Modules
        this.audio = new AudioController();
        this.visuals = new VisualsController();
        this.ui = new UIController();
        
        this.init();
    }

    init() {
        console.log("%c SYSTEM BOOTING... ", "background: #000; color: #00f3ff; font-size: 20px; font-weight: bold;");
        
        // 1. Start Boot Sequence
        this.bootSequence();

        // 2. Event Listeners
        this.addGlobalEvents();
    }

    bootSequence() {
        const bootScreen = document.getElementById('system-boot');
        const progressBar = document.querySelector('.boot-progress');
        const percentage = document.querySelector('.loading-dots');
        
        // Simulate Loading
        let progress = 0;
        const interval = setInterval(() => {
            progress += Math.random() * 5;
            if (progress > 100) progress = 100;
            
            if (progressBar) progressBar.style.width = `${progress}%`;
            
            if (progress === 100) {
                clearInterval(interval);
                
                // Play Boot Sound
                if(this.config.soundEnabled) this.audio.playTone(600, 'sine', 0.1);

                setTimeout(() => {
                    // Unlock System
                    gsap.to(bootScreen, {
                        opacity: 0,
                        duration: 0.8,
                        onComplete: () => {
                            bootScreen.style.display = 'none';
                            this.visuals.animate(); // Start 3D Engine
                            this.ui.triggerHeroAnimations();
                        }
                    });
                }, 500);
            }
        }, 30);
    }

    addGlobalEvents() {
        // Sound Toggle
        const soundBtn = document.getElementById('sound-toggle');
        if(soundBtn) {
            soundBtn.addEventListener('click', () => {
                this.config.soundEnabled = !this.config.soundEnabled;
                soundBtn.classList.toggle('active');
                
                const icon = soundBtn.querySelector('i');
                if(this.config.soundEnabled) {
                    icon.className = 'fas fa-volume-up';
                    this.audio.init(); // Initialize Audio Context
                    this.audio.playTone(800, 'square', 0.1);
                } else {
                    icon.className = 'fas fa-volume-mute';
                }
            });
        }

        // Global Click Sounds
        document.addEventListener('click', (e) => {
            if(!this.config.soundEnabled) return;
            if(e.target.closest('a') || e.target.closest('button')) {
                this.audio.playClick();
            }
        });

        // Global Hover Sounds
        document.querySelectorAll('a, button, .cyber-card, .skill-btn').forEach(el => {
            el.addEventListener('mouseenter', () => {
                if(this.config.soundEnabled) this.audio.playHover();
                this.ui.scrambleText(el);
            });
        });
    }
}

/**
 * ====================================================================
 *  MODULE 1: AUDIO CONTROLLER (Synthesizer)
 *  Generates Sci-Fi sounds using Web Audio API (No external files)
 * ====================================================================
 */
class AudioController {
    constructor() {
        this.ctx = null;
    }

    init() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
    }

    playTone(freq, type, duration) {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
        
        gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
        
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        
        osc.start();
        osc.stop(this.ctx.currentTime + duration);
    }

    playHover() {
        // High pitched chirp
        this.playTone(1200, 'sine', 0.05);
    }

    playClick() {
        // Low mechanical thud
        this.playTone(200, 'square', 0.1);
        setTimeout(() => this.playTone(400, 'sine', 0.1), 50);
    }
}

/**
 * ====================================================================
 *  MODULE 2: VISUALS CONTROLLER (Three.js & Canvas)
 * ====================================================================
 */
class VisualsController {
    constructor() {
        this.canvas = document.getElementById('cyber-canvas');
        if (this.canvas) this.initThreeJS();
    }

    initThreeJS() {
        // Scene Setup
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, alpha: true, antialias: true });
        
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

        // Create Retro Grid (Terrain)
        const geometry = new THREE.PlaneGeometry(100, 100, 40, 40);
        const material = new THREE.MeshBasicMaterial({ 
            color: 0x00f3ff, 
            wireframe: true,
            transparent: true, 
            opacity: 0.15 
        });
        
        this.plane = new THREE.Mesh(geometry, material);
        this.plane.rotation.x = -Math.PI / 2;
        this.plane.position.y = -10;
        this.scene.add(this.plane);

        // Add Particles (Data Dust)
        const particlesGeom = new THREE.BufferGeometry();
        const particlesCount = 700;
        const posArray = new Float32Array(particlesCount * 3);

        for(let i=0; i < particlesCount * 3; i++) {
            posArray[i] = (Math.random() - 0.5) * 50;
        }

        particlesGeom.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
        const particlesMat = new THREE.PointsMaterial({
            size: 0.05,
            color: 0xff00ff, // Pink dust
            transparent: true,
            opacity: 0.8
        });

        this.particles = new THREE.Points(particlesGeom, particlesMat);
        this.scene.add(this.particles);

        this.camera.position.z = 10;
        this.camera.position.y = 2;

        // Resize Handle
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }

    animate() {
        requestAnimationFrame(this.animate.bind(this));
        
        // Move Grid to simulate forward speed
        this.plane.position.z = (Date.now() * 0.002) % 2;
        
        // Rotate Particles
        this.particles.rotation.y += 0.001;
        this.particles.rotation.x += 0.0005;

        this.renderer.render(this.scene, this.camera);
    }
}

/**
 * ====================================================================
 *  MODULE 3: UI CONTROLLER (Logic & Interactivity)
 * ====================================================================
 */
class UIController {
    constructor() {
        this.initTabs();
        this.initSkills();
        this.initTypewriter();
        this.initMobileMenu();
    }

    triggerHeroAnimations() {
        // Use GSAP for cinematic entrance
        gsap.from('.hero-title', { y: 50, opacity: 0, duration: 1, ease: 'power4.out' });
        gsap.from('.hero-terminal-window', { scale: 0.8, opacity: 0, duration: 0.8, delay: 0.5, ease: 'back.out(1.7)' });
        gsap.from('.holo-container', { opacity: 0, duration: 2, delay: 1 });
    }

    // --- Hacker Text Scramble Effect ---
    scrambleText(element) {
        if (element.classList.contains('scrambling')) return;
        
        // Only scramble elements with text content (not icons)
        let textNode = null;
        element.childNodes.forEach(node => {
            if (node.nodeType === 3 && node.textContent.trim().length > 0) textNode = node;
        });

        if (!textNode) return;

        const originalText = textNode.textContent;
        const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&";
        let iterations = 0;
        
        element.classList.add('scrambling');

        const interval = setInterval(() => {
            textNode.textContent = originalText.split("")
                .map((letter, index) => {
                    if (index < iterations) return originalText[index];
                    return chars[Math.floor(Math.random() * chars.length)];
                })
                .join("");

            if (iterations >= originalText.length) {
                clearInterval(interval);
                element.classList.remove('scrambling');
            }

            iterations += 1/2; 
        }, 30);
    }

    // --- Tab System (Data Files) ---
    initTabs() {
        const tabs = document.querySelectorAll('.cyber-tab');
        const contents = document.querySelectorAll('.tab-content');

        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                // Deactivate all
                tabs.forEach(t => t.classList.remove('active'));
                contents.forEach(c => c.classList.remove('active'));

                // Activate Clicked
                tab.classList.add('active');
                const targetId = tab.getAttribute('data-target');
                document.getElementById(targetId).classList.add('active');
            });
        });
    }

    // --- Skill Bars Animation ---
    initSkills() {
        // Skill Filtering
        const filters = document.querySelectorAll('.skill-btn');
        const groups = document.querySelectorAll('.skill-group');

        filters.forEach(btn => {
            btn.addEventListener('click', () => {
                filters.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                const filter = btn.getAttribute('data-filter');
                
                groups.forEach(g => {
                    g.style.display = 'none';
                    g.classList.remove('active');
                });

                const target = document.getElementById(filter);
                target.style.display = 'grid';
                setTimeout(() => target.classList.add('active'), 10);
            });
        });

        // Scroll Trigger for Progress Bars
        gsap.utils.toArray('.sb-fill').forEach(bar => {
            gsap.from(bar, {
                scrollTrigger: {
                    trigger: bar,
                    start: "top 90%"
                },
                width: 0,
                duration: 1.5,
                ease: "power2.out"
            });
        });
    }

    // --- Typewriter Effect ---
    initTypewriter() {
        if(document.querySelector('.type-writer')) {
            new TypeIt(".type-writer", {
                speed: 50,
                startDelay: 900,
                loop: true,
                breakLines: false,
                nextStringDelay: 2000,
                deleteSpeed: 25
            })
            .pause(2000)
            .delete(null, {instant: false})
            .type("SYSTEM ARCHITECT")
            .pause(2000)
            .delete(null, {instant: false})
            .type("INSTRUCTOR")
            .pause(2000)
            .go();
        }
    }

    // --- Mobile Menu ---
    initMobileMenu() {
        const burger = document.querySelector('.mobile-burger');
        const nav = document.querySelector('.cyber-nav');

        if(burger) {
            burger.addEventListener('click', () => {
                nav.classList.toggle('active');
                // Simple toggle for display in CSS would be needed for mobile
                if (nav.style.display === 'block') {
                    nav.style.display = 'none';
                } else {
                    nav.style.display = 'block';
                    nav.style.position = 'absolute';
                    nav.style.top = '70px';
                    nav.style.left = '0';
                    nav.style.width = '100%';
                    nav.style.background = '#000';
                    nav.style.padding = '20px';
                }
            });
        }
    }
}

// ====================================================================
//  BOOTSTRAP SYSTEM
// ====================================================================
window.addEventListener('DOMContentLoaded', () => {
    window.mkSystem = new MK_OS();
});