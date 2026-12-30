

const introScreen = document.getElementById("introScreen");

const greetingScreen = document.getElementById("greetingScreen");

const enterBtn = document.getElementById("enterBtn");

const nameForm = document.getElementById("nameForm");

const visitorName = document.getElementById("visitorName");

const submitBtn = document.getElementById("submitBtn");

const statusMessage = document.getElementById("statusMessage");

const nameSection = document.getElementById("nameSection");

const personalGreeting = document.getElementById("personalGreeting");

const welcomeName = document.getElementById("welcomeName");

const fireworksAudio = document.getElementById("fireworksAudio");

let entered = false;

let audioCtx = null;

let fireworksBuffer = null;

let audioBufferLoading = false;

let explosionOffsets = [0];


function initWebAudioBuffer() {

    if (fireworksBuffer || audioBufferLoading) return;

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioCtx) {
        audioCtx = new AudioContextClass();
    }

    if (audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
    }

    audioBufferLoading = true;

    fetch("/freesound_community-fireworks-29629.mp3")
        .then((res) => res.arrayBuffer())
        .then((arr) => audioCtx.decodeAudioData(arr))
        .then((decoded) => {
            fireworksBuffer = decoded;

            // Find loud cracker blast moments in the MP3 so each tap/blast hits a real boom
            const data = decoded.getChannelData(0);
            const sampleRate = decoded.sampleRate;
            const step = Math.floor(sampleRate * 0.25);
            const peaks = [];

            for (let i = 0; i < data.length - sampleRate * 1.5; i += step) {
                let peak = 0;
                for (let j = 0; j < step && i + j < data.length; j += 64) {
                    const v = Math.abs(data[i + j]);
                    if (v > peak) peak = v;
                }
                if (peak > 0.22) {
                    peaks.push(Math.max(0, i / sampleRate - 0.06));
                }
            }

            if (peaks.length > 0) {
                explosionOffsets = peaks;
            }
        })
        .catch(() => {
            audioBufferLoading = false;
        });

}


function playCrackerBurstSound() {

    if (audioCtx && audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
    }

    if (audioCtx && fireworksBuffer) {
        const source = audioCtx.createBufferSource();
        const gain = audioCtx.createGain();
        source.buffer = fireworksBuffer;

        const offset = explosionOffsets[
            Math.floor(Math.random() * explosionOffsets.length)
        ];
        const duration = Math.min(1.8, Math.max(0.5, fireworksBuffer.duration - offset));
        const now = audioCtx.currentTime;

        gain.gain.setValueAtTime(0.01, now);
        gain.gain.linearRampToValueAtTime(0.85, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.01, now + duration);

        source.connect(gain);
        gain.connect(audioCtx.destination);
        source.start(now, offset, duration);
        return;
    }

    if (fireworksAudio) {
        const burst = fireworksAudio.cloneNode();
        burst.loop = false;
        burst.volume = 0.75;
        burst.play().catch(() => {});
        setTimeout(() => {
            burst.pause();
        }, 1800);
    }

}


function playFireworksSound() {

    initWebAudioBuffer();

    if (!fireworksAudio) return;

    fireworksAudio.loop = true;
    fireworksAudio.volume = 0.28;

    const playPromise = fireworksAudio.play();
    if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch((error) => {
            console.warn("Audio playback blocked or failed:", error);
        });
    }

}


window.addEventListener("load", () => {

    gsap.from(".year-title", {
        opacity: 0,
        scale: 0.7,
        y: 50,
        duration: 2,
        ease: "power3.out"
    });

    gsap.from(".small-heading, .gold-line, .intro-message", {
        opacity: 0,
        y: 20,
        duration: 1.5,
        stagger: 0.3,
        delay: 0.7
    });

    gsap.from(".enter-button", {
        opacity: 0,
        y: 20,
        duration: 1,
        delay: 1.7
    });

});



function enterCelebration() {

    if (entered) return;

    entered = true;

    playFireworksSound();

    gsap.to(introScreen, {

        opacity: 0,
        scale: 1.08,
        duration: 1,

        onComplete: () => {

            introScreen.classList.add("hidden");

            greetingScreen.classList.remove("hidden");

            gsap.fromTo(greetingScreen,

                {
                    opacity: 0,
                    scale: 0.95
                },

                {
                    opacity: 1,
                    scale: 1,
                    duration: 1.5,
                    ease: "power3.out"
                }

            );

    
            gsap.from(".happy-title, .new-year-number", {

                opacity: 0,
                y: 70,
                stagger: 0.3,
                duration: 1.5,
                ease: "power3.out"

            });

            gsap.from(".greeting-description", {

                opacity: 0,
                y: 20,
                delay: 1,
                duration: 1.2

            });

            gsap.from(".name-section", {

                opacity: 0,
                y: 30,
                delay: 1.4,
                duration: 1

            });


            launchCelebration();

            setTimeout(() => {
                visitorName.focus();
            }, 2200);

        }

    });

}



enterBtn.addEventListener("click", enterCelebration);



introScreen.addEventListener("click", (event) => {

    if (!enterBtn.contains(event.target) && !event.target.closest(".youtube-visit-link")) {
        enterCelebration();
    }

});




const canvas = document.getElementById("fireworks");

const ctx = canvas.getContext("2d");

let particles = [];

let animationRunning = false;

let celebrationRunning = false;

let isPointerDown = false;

let continuousBlastTimer = null;

let lastPointerX = window.innerWidth / 2;

let lastPointerY = window.innerHeight / 2;

let lastMoveBlastTime = 0;

function resizeCanvas() {

    const ratio = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = window.innerWidth * ratio;

    canvas.height = window.innerHeight * ratio;

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

}

window.addEventListener("resize", resizeCanvas);

resizeCanvas();



function createFirework(x, y) {

    const colors = [
        "#f8d78c",
        "#ffffff",
        "#e6a84b",
        "#d8b4fe",
        "#ffcf70"
    ];

    const color = colors[
        Math.floor(Math.random() * colors.length)
    ];

    const count = 65;

    for (let i = 0; i < count; i++) {

        const angle = (Math.PI * 2 * i) / count;

        const speed = Math.random() * 4 + 1.5;

        particles.push({

            x: x,
            y: y,

            vx: Math.cos(angle) * speed,

            vy: Math.sin(angle) * speed,

            alpha: 1,

            decay: Math.random() * 0.012 + 0.008,

            color: color,

            size: Math.random() * 2 + 1

        });

    }

}



function animateFireworks() {

    if (!animationRunning) return;

    ctx.clearRect(
        0,
        0,
        window.innerWidth,
        window.innerHeight
    );

    for (let i = particles.length - 1; i >= 0; i--) {

        const particle = particles[i];

        particle.x += particle.vx;

        particle.y += particle.vy;

        particle.vy += 0.025;

        particle.alpha -= particle.decay;

        ctx.globalAlpha = Math.max(0, particle.alpha);

        ctx.fillStyle = particle.color;

        ctx.beginPath();

        ctx.arc(
            particle.x,
            particle.y,
            particle.size,
            0,
            Math.PI * 2
        );

        ctx.fill();

        if (particle.alpha <= 0) {

            particles.splice(i, 1);

        }

    }

    ctx.globalAlpha = 1;

    requestAnimationFrame(animateFireworks);

}



function startFireworksLoop() {

    if (animationRunning) return;

    animationRunning = true;

    animateFireworks();

}


function blastCrackerAt(x, y) {

    startFireworksLoop();

    createFirework(x, y);

    playCrackerBurstSound();

}


function stopContinuousBlast() {

    isPointerDown = false;

    if (continuousBlastTimer) {
        clearInterval(continuousBlastTimer);
        continuousBlastTimer = null;
    }

}


document.addEventListener("pointerdown", (event) => {

    if (event.target.closest("input, textarea, select")) return;

    initWebAudioBuffer();

    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    lastMoveBlastTime = Date.now();

    blastCrackerAt(lastPointerX, lastPointerY);

    if (event.target.closest("a.youtube-visit-link")) return;

    stopContinuousBlast();
    isPointerDown = true;

    continuousBlastTimer = setInterval(() => {

        if (!isPointerDown) return;

        const jitterX = (Math.random() - 0.5) * 36;
        const jitterY = (Math.random() - 0.5) * 36;

        blastCrackerAt(
            lastPointerX + jitterX,
            lastPointerY + jitterY
        );

    }, 170);

});


document.addEventListener("pointermove", (event) => {

    if (!isPointerDown) return;

    lastPointerX = event.clientX;
    lastPointerY = event.clientY;

    const now = Date.now();
    if (now - lastMoveBlastTime >= 110) {
        lastMoveBlastTime = now;
        blastCrackerAt(lastPointerX, lastPointerY);
    }

});


window.addEventListener("pointerup", stopContinuousBlast);
window.addEventListener("pointercancel", stopContinuousBlast);
window.addEventListener("blur", stopContinuousBlast);


function launchCelebration() {

    if (celebrationRunning) return;

    celebrationRunning = true;

    startFireworksLoop();

    function randomFirework() {

        if (!celebrationRunning) return;

        const x = Math.random() * window.innerWidth;

        const y = Math.random() * window.innerHeight * 0.55;

        createFirework(x, y);

        setTimeout(
            randomFirework,
            Math.random() * 800 + 500
        );

    }

    randomFirework();

}




nameForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const name = visitorName.value.trim();

    if (name.length < 2 || name.length > 50) {

        statusMessage.textContent =
            "Please enter a name between 2 and 50 characters.";

        return;

    }

    submitBtn.disabled = true;

    submitBtn.textContent = "Saving...";

    statusMessage.textContent = "";


    try {

       
const response = await fetch("/api/visitors", {

    method: "POST",

    headers: {
        "Content-Type": "application/json"
    },

    body: JSON.stringify({
        name: name
    })

});


const responseText = await response.text();

console.log("Server status:", response.status);

console.log("Server response:", responseText);


if (!responseText) {
    throw new Error(
        "Server returned an empty response. Check server.js."
    );
}


let result;

try {

    result = JSON.parse(responseText);

} catch (error) {

    throw new Error(
        "Backend returned invalid JSON. Check server.js."
    );

}


if (!response.ok || !result.success) {

    throw new Error(
        result.message || "Unable to save visitor."
    );

}

// Hide the name input
nameSection.classList.add("hidden");

// Show emotional greeting
personalGreeting.classList.remove("hidden");

// Personalize greeting with visitor name
welcomeName.textContent =
    `Happy New Year, ${result.name}!`;

// Scroll to the beginning of the message
personalGreeting.scrollIntoView({
    behavior: "smooth",
    block: "start"
});

// Animate the greeting
gsap.fromTo(
    personalGreeting,
    {
        opacity: 0,
        y: 60,
        scale: 0.95
    },
    {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 1.5,
        ease: "power3.out"
    }
);

// Reveal the message paragraph by paragraph
gsap.from(".message-content > p, .emotional-heading, .your-year", {
    opacity: 0,
    y: 25,
    duration: 1,
    stagger: 0.35,
    delay: 0.8,
    ease: "power2.out"
});

// Extra celebration fireworks
for (let i = 0; i < 8; i++) {

    setTimeout(() => {

        blastCrackerAt(
            Math.random() * window.innerWidth,
            Math.random() * window.innerHeight * 0.5
        );

    }, i * 350);

}



    } catch (error) {

        statusMessage.textContent = error.message;

        submitBtn.disabled = false;

        submitBtn.textContent = "Continue →";

    }

});
