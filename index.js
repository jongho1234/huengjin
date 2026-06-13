/**
 * Enlistment Inferno (입대지옥) - Script Engine
 * Includes: Presenter scroller, Web Audio Synth, Dodge Button, Confetti Engine, Profile Switcher
 */

// KakaoTalk Open Chat Link (이 값을 실제 단톡방 링크로 변경하세요!)
const KAKAO_CHAT_URL = "https://open.kakao.com/o/your_link_here";

// Slide State
let currentSlide = 0;
const totalSlides = 6;
let isScrolling = false;
let touchStartY = 0;
let touchStartX = 0;

// Profiles State
let currentProfileIdx = 0;

// Web Audio API State
let audioCtx = null;
let bgmGain = null;
let bgmTimer = null;
let bgmStep = 0;
let isBgmPlaying = false;

// Confetti State
let confettiActive = false;
let confettiCanvas = null;
let confettiCtx = null;
let confettiParticles = [];
const confettiColors = ['#ff3b30', '#ff9500', '#d4af37', '#00c7be', '#007aff', '#ff2d55', '#ffffff'];

// Initialize App
window.addEventListener('DOMContentLoaded', () => {
    updateSlideDisplay();
    setupTouchEvents();
    setupKeyboardEvents();
    setupWheelEvents();
    
    // Bind click events directly to profile cards
    document.querySelectorAll('.profile-card').forEach((card, idx) => {
        card.addEventListener('click', () => {
            jumpToProfile(idx);
        });
    });
    
    // Set viewport height dynamically for mobile browsers (resolves 100vh address bar issue)
    const resizeVh = () => {
        let vh = window.innerHeight * 0.01;
        document.documentElement.style.setProperty('--vh', `${vh}px`);
    };
    window.addEventListener('resize', resizeVh);
    resizeVh();
});

/* ==========================================================================
   Slide Presenter Logic
   ========================================================================== */

function updateSlideDisplay() {
    const slidesContainer = document.getElementById('slidesContainer');
    const progressBar = document.getElementById('progressBar');
    const currentSlideNum = document.getElementById('currentSlideNum');
    const navPrev = document.getElementById('navPrev');
    const navNext = document.getElementById('navNext');
    
    // Slide container translation
    slidesContainer.style.transform = `translateY(-${currentSlide * 100}vh)`;
    
    // Toggle active-slide class
    document.querySelectorAll('.slide').forEach((slide, idx) => {
        if (idx === currentSlide) {
            slide.classList.add('active-slide');
        } else {
            slide.classList.remove('active-slide');
        }
    });

    // Update progress bar
    const progressPercent = ((currentSlide + 1) / totalSlides) * 100;
    progressBar.style.width = `${progressPercent}%`;

    // Update slide number display
    currentSlideNum.textContent = currentSlide + 1;

    // Sync Side dot navigations
    document.querySelectorAll('.side-dot').forEach((dot, idx) => {
        if (idx === currentSlide) {
            dot.classList.add('active');
        } else {
            dot.classList.remove('active');
        }
    });

    // Button states
    if (currentSlide === 0) {
        navPrev.classList.add('disabled');
    } else {
        navPrev.classList.remove('disabled');
    }
    
    if (currentSlide === totalSlides - 1) {
        navNext.classList.add('disabled');
    } else {
        navNext.classList.remove('disabled');
    }
}

function moveSlide(direction) {
    if (isScrolling) return;
    
    const target = currentSlide + direction;
    if (target >= 0 && target < totalSlides) {
        isScrolling = true;
        currentSlide = target;
        updateSlideDisplay();
        
        // Play slide transition sound effect
        playTransitionSfx();

        setTimeout(() => {
            isScrolling = false;
        }, 800); // lock dur match transition speed
    }
}

function goToSlide(index) {
    if (index >= 0 && index < totalSlides && index !== currentSlide) {
        currentSlide = index;
        updateSlideDisplay();
        playTransitionSfx();
    }
}

function startCinematicPresentation() {
    // Enable audio context on user interaction
    initAudioContext();
    toggleBgm(true);
    moveSlide(1);
}

// Touch controls for Mobile Swipes
function setupTouchEvents() {
    window.addEventListener('touchstart', (e) => {
        touchStartY = e.touches[0].clientY;
        touchStartX = e.touches[0].clientX;
    }, { passive: true });

    window.addEventListener('touchend', (e) => {
        if (isScrolling) return;
        
        const deltaY = e.changedTouches[0].clientY - touchStartY;
        const deltaX = e.changedTouches[0].clientX - touchStartX;
        
        // Vertical swipe
        if (Math.abs(deltaY) > 50 && Math.abs(deltaY) > Math.abs(deltaX)) {
            if (deltaY < 0) {
                moveSlide(1); // Swipe up -> next slide
            } else {
                moveSlide(-1); // Swipe down -> prev slide
            }
        }
    }, { passive: true });
}

// Keyboard controls (Arrow keys & Space)
function setupKeyboardEvents() {
    window.addEventListener('keydown', (e) => {
        if (isScrolling) return;
        
        if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
            e.preventDefault();
            moveSlide(1);
        } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
            e.preventDefault();
            moveSlide(-1);
        }
    });
}

// Mouse Wheel controls
function setupWheelEvents() {
    window.addEventListener('wheel', (e) => {
        if (isScrolling) return;
        
        if (Math.abs(e.deltaY) > 30) {
            if (e.deltaY > 0) {
                moveSlide(1);
            } else {
                moveSlide(-1);
            }
        }
    }, { passive: false });
}


/* ==========================================================================
   Sound Engine: Web Audio API (No files needed!)
   ========================================================================== */

function initAudioContext() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

// Tropical Resort Arpeggio notes (luxurious, sun-kissed breezy chords)
const resortPattern = [
    // Step 0-7: C Major 7 (Bright, happy, comforting)
    261.63, 329.63, 392.00, 493.88, 523.25, 659.25, 783.99, 659.25,
    // Step 8-15: F Major 7 (Pleasant, warm, breezy)
    349.23, 440.00, 523.25, 659.25, 698.46, 880.00, 1046.50, 880.00,
    // Step 16-23: G Major 7 (Sparkling, uplifting)
    392.00, 493.88, 587.33, 739.99, 783.99, 987.77, 1174.66, 987.77,
    // Step 24-31: A minor 7 (Soft, sophisticated transition)
    440.00, 523.25, 659.25, 783.99, 880.00, 1046.50, 1318.51, 1046.50
];

function playResortStep() {
    if (!isBgmPlaying || !audioCtx) return;

    const now = audioCtx.currentTime;
    
    // Play warm base drone note on step 0, 8, 16, 24
    if (bgmStep % 8 === 0) {
        const baseOsc = audioCtx.createOscillator();
        const baseGain = audioCtx.createGain();
        
        baseOsc.type = 'sine'; // warm, cozy sine wave
        
        // Base note frequency (C3, F3, G3, A3)
        const baseFreqs = [130.81, 174.61, 196.00, 220.00];
        const currentBase = baseFreqs[Math.floor(bgmStep / 8)];
        baseOsc.frequency.setValueAtTime(currentBase, now);
        
        baseGain.gain.setValueAtTime(0.001, now);
        baseGain.gain.linearRampToValueAtTime(0.06, now + 0.1);
        baseGain.gain.exponentialRampToValueAtTime(0.001, now + 2.7);
        
        baseOsc.connect(baseGain);
        baseGain.connect(bgmGain);
        
        baseOsc.start(now);
        baseOsc.stop(now + 2.8);
    }

    // Play sparkling chime note
    const osc = audioCtx.createOscillator();
    const noteGain = audioCtx.createGain();
    
    // Warm marimba/pluck synthesizer sound
    osc.type = 'triangle';
    
    const freq = resortPattern[bgmStep];
    osc.frequency.setValueAtTime(freq, now);
    
    noteGain.gain.setValueAtTime(0.04, now);
    noteGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    
    osc.connect(noteGain);
    noteGain.connect(bgmGain);
    
    osc.start(now);
    osc.stop(now + 0.6);
    
    // Proceed to next step in pattern
    bgmStep = (bgmStep + 1) % resortPattern.length;
}

// Generates continuous cheerful resort music pad
function toggleBgm(forcePlay = null) {
    initAudioContext();
    const soundControl = document.getElementById('soundControl');
    const soundWaves = soundControl.querySelector('.sound-waves');
    const soundIconActive = soundControl.querySelector('.sound-icon.active');
    const soundIconMuted = soundControl.querySelector('.sound-icon.muted');
    const soundText = soundControl.querySelector('.sound-text');

    const shouldPlay = forcePlay !== null ? forcePlay : !isBgmPlaying;

    if (shouldPlay) {
        if (isBgmPlaying) return; // already playing
        isBgmPlaying = true;
        
        // UI Update
        soundIconActive.classList.remove('hidden');
        soundIconMuted.classList.add('hidden');
        soundText.textContent = "PARADISE SOUND ON";

        // Creating Master Gain node
        bgmGain = audioCtx.createGain();
        bgmGain.gain.setValueAtTime(0.001, audioCtx.currentTime);
        bgmGain.gain.linearRampToValueAtTime(0.18, audioCtx.currentTime + 2); // Slow master fade-in
        bgmGain.connect(audioCtx.destination);

        // Start arpeggiator
        bgmStep = 0;
        playResortStep();
        bgmTimer = setInterval(playResortStep, 350); // Breeze 350ms tempo

    } else {
        if (!isBgmPlaying) return;
        isBgmPlaying = false;

        // UI Update
        soundIconActive.classList.add('hidden');
        soundIconMuted.classList.remove('hidden');
        soundText.textContent = "SOUND MUTED";

        // Stop arpeggiator
        if (bgmTimer) {
            clearInterval(bgmTimer);
            bgmTimer = null;
        }

        // Fade out synth BGM
        if (bgmGain) {
            bgmGain.gain.setValueAtTime(bgmGain.gain.value, audioCtx.currentTime);
            bgmGain.gain.linearRampToValueAtTime(0.0001, audioCtx.currentTime + 0.8);
            setTimeout(() => {
                bgmGain = null;
            }, 900);
        }
    }
}

// Slide transition whoosh sound FX
function playTransitionSfx() {
    if (!audioCtx || !isBgmPlaying) return;
    
    const now = audioCtx.currentTime;
    
    // Whoosh wind generator using white noise
    const bufferSize = audioCtx.sampleRate * 0.4; // 0.4 seconds duration
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
    }
    
    const noiseNode = audioCtx.createBufferSource();
    noiseNode.buffer = buffer;
    
    const noiseFilter = audioCtx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.setValueAtTime(200, now);
    noiseFilter.frequency.exponentialRampToValueAtTime(1000, now + 0.2);
    noiseFilter.frequency.exponentialRampToValueAtTime(150, now + 0.4);
    noiseFilter.Q.setValueAtTime(4, now);
    
    const noiseGain = audioCtx.createGain();
    noiseGain.gain.setValueAtTime(0.001, now);
    noiseGain.gain.linearRampToValueAtTime(0.18, now + 0.15);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    
    noiseNode.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(audioCtx.destination);
    
    noiseNode.start(now);
}

// Small UI chime sound
function playClickSfx() {
    if (!audioCtx || !isBgmPlaying) return;
    
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(523.25, now); // C5
    osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.12); // Sweep up to C6
    
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start(now);
    osc.stop(now + 0.16);
}

// Victory Fanfare brass synthesiser sound on RSVP accept
function playVictoryFanfare() {
    if (!audioCtx) return;
    initAudioContext();
    
    const now = audioCtx.currentTime;
    
    // Notes of a triumphant gold fanfare (C4, E4, G4, C5, E5)
    const notes = [261.63, 329.63, 392.00, 523.25, 659.25];
    const delays = [0, 0.12, 0.24, 0.36, 0.48];
    
    notes.forEach((freq, i) => {
        const osc1 = audioCtx.createOscillator();
        const osc2 = audioCtx.createOscillator();
        const oscGain = audioCtx.createGain();
        
        osc1.type = 'sawtooth';
        osc1.frequency.setValueAtTime(freq, now + delays[i]);
        
        osc2.type = 'sawtooth';
        osc2.frequency.setValueAtTime(freq * 1.008, now + delays[i]); // slightly detuned for chorus fat brass sound
        
        oscGain.gain.setValueAtTime(0, now + delays[i]);
        oscGain.gain.linearRampToValueAtTime(0.07, now + delays[i] + 0.05);
        oscGain.gain.exponentialRampToValueAtTime(0.001, now + delays[i] + 1.2);
        
        const filter = audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(600, now + delays[i]);
        filter.frequency.exponentialRampToValueAtTime(2500, now + delays[i] + 0.1);
        filter.frequency.exponentialRampToValueAtTime(800, now + delays[i] + 0.6);
        
        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(oscGain);
        oscGain.connect(audioCtx.destination);
        
        osc1.start(now + delays[i]);
        osc2.start(now + delays[i]);
        osc1.stop(now + delays[i] + 1.5);
        osc2.stop(now + delays[i] + 1.5);
    });
}


/* ==========================================================================
   Participant Profiles Carousel Click
   ========================================================================== */

function jumpToProfile(index) {
    if (index === currentProfileIdx) return;
    
    currentProfileIdx = index;
    playClickSfx();
    
    const profileGrid = document.getElementById('profilesGrid');
    const cards = profileGrid.querySelectorAll('.profile-card');
    
    cards.forEach((card, idx) => {
        if (idx === currentProfileIdx) {
            card.classList.add('active-card');
            
            // Auto scroll centered on mobile view
            if (window.innerWidth <= 900) {
                card.style.display = 'flex';
            }
        } else {
            card.classList.remove('active-card');
            
            if (window.innerWidth <= 900) {
                card.style.display = 'none';
            }
        }
    });
    
    // Sync Dots
    document.querySelectorAll('#carouselDots .dot').forEach((dot, idx) => {
        if (idx === currentProfileIdx) {
            dot.classList.add('active');
        } else {
            dot.classList.remove('active');
        }
    });
}


/* ==========================================================================
   Day Itinerary Tabs switcher
   ========================================================================== */

function switchDay(dayNum) {
    playClickSfx();
    
    // Tabs UI Sync
    document.querySelectorAll('.tab-btn').forEach((btn, idx) => {
        if (idx === (dayNum - 1)) {
            btn.classList.add('active-tab');
        } else {
            btn.classList.remove('active-tab');
        }
    });

    // Content Display
    document.querySelectorAll('.day-content').forEach((content, idx) => {
        if (idx === (dayNum - 1)) {
            content.classList.add('active-day');
        } else {
            content.classList.remove('active-day');
        }
    });
}


/* ==========================================================================
   RSVP Slide: The Dodging Reject Button & Confetti Success Engine
   ========================================================================== */

// Makes the Reject button dodge the cursor on hover/tap
function dodgeRejectButton() {
    const rejectBtn = document.getElementById('rejectBtn');
    const rsvpCard = rejectBtn.closest('.rsvp-card');
    const cardRect = rsvpCard.getBoundingClientRect();
    const btnRect = rejectBtn.getBoundingClientRect();

    // Funny reject phrases
    const phrases = [
        "거절은 거절한다 😜",
        "다시 생각해 봐요! 🥺",
        "클릭 실패! 😆",
        "천국도로 가셔야죠! 👑",
        "머슴들이 웁니다 😭",
        "선택 불가 버튼 🚫"
    ];
    rejectBtn.textContent = phrases[Math.floor(Math.random() * phrases.length)];

    // Calculate maximum boundaries inside the card padding
    const maxX = cardRect.width - btnRect.width - 40;
    const maxY = cardRect.height - btnRect.height - 40;

    // Generate random coordinates inside the card container limits
    const randomX = Math.max(20, Math.floor(Math.random() * maxX));
    const randomY = Math.max(120, Math.floor(Math.random() * maxY)); // start below header height

    // Apply absolute styling variables to push button away
    rejectBtn.style.position = 'absolute';
    rejectBtn.style.top = `${randomY}px`;
    rejectBtn.style.left = `${randomX}px`;
    rejectBtn.style.right = 'auto'; // cancel standard layout alignments

    playClickSfx(); // sound trigger on dodge
}

// RSVP accepted trigger
function acceptInvitation(event) {
    event.stopPropagation();
    
    // Bind KakaoTalk Open Chat link dynamically
    const kakaoBtn = document.getElementById('kakaoJoinBtn');
    if (kakaoBtn) {
        kakaoBtn.href = KAKAO_CHAT_URL;
    }
    
    // Play celebratory sound
    playVictoryFanfare();
    
    // Start canvas confetti
    startConfettiCelebration();

    // Show Success modal
    const overlay = document.getElementById('successOverlay');
    overlay.classList.remove('hidden');
}

function closeSuccessOverlay() {
    const overlay = document.getElementById('successOverlay');
    overlay.classList.add('hidden');
    stopConfettiCelebration();
}


/* ==========================================================================
   Custom Pure HTML5 Canvas Confetti Engine (No CDNs or libraries required!)
   ========================================================================== */

function startConfettiCelebration() {
    confettiCanvas = document.getElementById('confettiCanvas');
    confettiCanvas.classList.remove('hidden');
    confettiCtx = confettiCanvas.getContext('2d');
    confettiActive = true;
    confettiParticles = [];

    // Resize canvas
    resizeConfettiCanvas();
    window.addEventListener('resize', resizeConfettiCanvas);

    // Spawn initial particles
    for (let i = 0; i < 150; i++) {
        confettiParticles.push(createConfettiParticle());
    }

    requestAnimationFrame(updateConfettiLoop);
}

function stopConfettiCelebration() {
    confettiActive = false;
    window.removeEventListener('resize', resizeConfettiCanvas);
    if (confettiCanvas) {
        confettiCanvas.classList.add('hidden');
    }
}

function resizeConfettiCanvas() {
    if (confettiCanvas) {
        confettiCanvas.width = window.innerWidth;
        confettiCanvas.height = window.innerHeight;
    }
}

function createConfettiParticle() {
    return {
        x: Math.random() * window.innerWidth,
        y: Math.random() * -window.innerHeight - 20, // Start above viewport
        size: Math.random() * 8 + 6,
        color: confettiColors[Math.floor(Math.random() * confettiColors.length)],
        speedX: Math.random() * 4 - 2,
        speedY: Math.random() * 5 + 4,
        rotation: Math.random() * 360,
        rotationSpeed: Math.random() * 4 - 2
    };
}

function updateConfettiLoop() {
    if (!confettiActive) return;

    confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);

    confettiParticles.forEach((p, idx) => {
        // Update physics
        p.y += p.speedY;
        p.x += p.speedX;
        p.rotation += p.rotationSpeed;

        // Draw particle
        confettiCtx.save();
        confettiCtx.translate(p.x, p.y);
        confettiCtx.rotate((p.rotation * Math.PI) / 180);
        confettiCtx.fillStyle = p.color;
        
        // Alternate particle shapes (rectangle/circle)
        if (idx % 2 === 0) {
            confettiCtx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        } else {
            confettiCtx.beginPath();
            confettiCtx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
            confettiCtx.fill();
        }
        
        confettiCtx.restore();

        // Reset particles that falling off-screen
        if (p.y > window.innerHeight) {
            confettiParticles[idx] = createConfettiParticle();
            confettiParticles[idx].y = -20; // drop from absolute top
        }
    });

    requestAnimationFrame(updateConfettiLoop);
}
