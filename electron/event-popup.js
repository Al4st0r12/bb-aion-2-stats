const api = window.bbAionStats;
let audioContext = null;
const icons = {
  shugo: "shugo_festa_icon.png",
  invasion: "dimensional-invasion.png",
  abyss: "abyss-corridor-icon.svg"
};

async function playEventSound(sound, volume) {
  if (sound === "off" || volume <= 0) return;
  if (sound === "custom") {
    const result = await api.loadNotificationSound();
    if (!result.ok) return;
    const player = new Audio(result.dataUri);
    player.volume = Math.min(1, Math.max(0, volume / 100));
    try { await player.play(); } catch {}
    return;
  }
  const AudioContextType = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextType) return;
  if (!audioContext) audioContext = new AudioContextType();
  if (audioContext.state === "suspended") { try { await audioContext.resume(); } catch {} }
  const patterns = {
    bell: [{ frequency: 880, delay: 0, duration: 0.42 }, { frequency: 1320, delay: 0.12, duration: 0.6 }],
    crystal: [{ frequency: 1046, delay: 0, duration: 0.28 }, { frequency: 1568, delay: 0.1, duration: 0.35 }, { frequency: 2093, delay: 0.2, duration: 0.5 }],
    deep: [{ frequency: 523, delay: 0, duration: 0.5 }, { frequency: 392, delay: 0.2, duration: 0.65 }]
  };
  const now = audioContext.currentTime;
  for (const note of patterns[sound] || patterns.bell) {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = sound === "deep" ? "triangle" : "sine";
    oscillator.frequency.value = note.frequency;
    const start = now + note.delay;
    const peak = Math.max(0.015, volume / 100 * 0.38);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + note.duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(start);
    oscillator.stop(start + note.duration + 0.03);
  }
}

api.onEventAlert(function(alert) {
  document.documentElement.lang = alert.language;
  document.body.dataset.event = alert.id;
  document.getElementById("event-icon").src = "../assets/aion2/" + (icons[alert.id] || icons.shugo);
  document.getElementById("event-kicker").textContent = alert.kicker;
  document.getElementById("event-title").textContent = alert.title;
  document.getElementById("event-body").textContent = alert.body;
  void playEventSound(alert.sound, alert.volume).catch(function() {});
});
