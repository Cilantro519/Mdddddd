const form = document.getElementById("analyze-form");
const mp3Input = document.getElementById("mp3-url");
const sampleBtn = document.getElementById("sample-btn");
const statusMsg = document.getElementById("status-msg");
const audioPlayer = document.getElementById("audio-player");
const episodeTitle = document.getElementById("episode-title");
const nowPlayingCue = document.getElementById("now-playing-cue");
const coreThesis = document.getElementById("core-thesis");
const episodeContext = document.getElementById("episode-context");
const quotesList = document.getElementById("quotes-list");
const speakersList = document.getElementById("speakers-list");
const overquoteAlert = document.getElementById("overquote-alert");
const momentsList = document.getElementById("moments-list");

// Format seconds into MM:SS
function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

// Jump directly to a timestamp and play
function jumpToTimestamp(seconds, label) {
  if (!audioPlayer.src) {
    statusMsg.textContent = "No audio stream loaded for this item.";
    return;
  }
  audioPlayer.currentTime = seconds;
  audioPlayer.play();
  nowPlayingCue.textContent = `Jumped to ${formatTime(seconds)} — ${label}`;
}

function renderAnalysis(data) {
  episodeTitle.textContent = data.title || "NPR Podcast Analysis";
  if (data.audioUrl) {
    audioPlayer.src = data.audioUrl;
  }

  // 1. Lead with Essence & Context
  coreThesis.textContent = data.coreThesis;
  episodeContext.textContent = data.overallContext;

  // 2. Render Quotes with Context Beneath
  quotesList.innerHTML = "";
  data.keyQuotes.forEach((item) => {
    const card = document.createElement("article");
    card.className = "quote-card";
    card.innerHTML = `
      <p class="quote-text">“${item.quote}”</p>
      <div class="quote-attribution">
        <span>— ${item.speaker} (${item.role})</span>
        <button class="timestamp-btn" type="button">▶ ${formatTime(item.timestampSeconds)}</button>
      </div>
      <div class="quote-context">
        <strong>Context:</strong> ${item.contextBeneath}
      </div>
    `;
    card.querySelector(".timestamp-btn").addEventListener("click", () => {
      jumpToTimestamp(item.timestampSeconds, `${item.speaker} quote`);
    });
    quotesList.appendChild(card);
  });

  // 3. Render Speakers & Over-Quoting Flag
  speakersList.innerHTML = "";
  const overquotedSpeakers = data.speakers.filter((s) => s.overquoted);
  if (overquotedSpeakers.length > 0) {
    overquoteAlert.classList.remove("hidden");
    overquoteAlert.textContent = `Voice Balance Note: ${overquotedSpeakers
      .map((s) => `${s.name} (${s.quoteSharePercent}% of cited statements)`)
      .join(", ")} accounts for a disproportionate share of quoted claims in this segment.`;
  } else {
    overquoteAlert.classList.add("hidden");
  }

  data.speakers.forEach((speaker) => {
    const card = document.createElement("div");
    card.className = "speaker-card";
    card.innerHTML = `
      <strong>${speaker.name}</strong>
      <div>${speaker.affiliation}</div>
      <p style="font-size:0.9rem; margin:8px 0;">${speaker.perspectiveSummary}</p>
      <span class="speaker-badge ${speaker.overquoted ? "overquoted" : ""}">
        ${speaker.quoteSharePercent}% of key quotes ${speaker.overquoted ? "• Heavily Quoted" : ""}
      </span>
    `;
    speakersList.appendChild(card);
  });

  // 4. Render Pivotal Moments (Non-linear)
  momentsList.innerHTML = "";
  data.pivotalMoments.forEach((moment) => {
    const row = document.createElement("div");
    row.className = "moment-item";
    row.innerHTML = `
      <div>
        <strong>${moment.headline}</strong>
        <p style="margin:6px 0 0; font-size:0.94rem;">${moment.context}</p>
      </div>
      <button class="timestamp-btn" type="button">▶ ${formatTime(moment.timestampSeconds)}</button>
    `;
    row.querySelector(".timestamp-btn").addEventListener("click", () => {
      jumpToTimestamp(moment.timestampSeconds, moment.headline);
    });
    momentsList.appendChild(row);
  });
}

// Submit real NPR .mp3 URL to your backend API
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const mp3Url = mp3Input.value.trim();
  if (!mp3Url) return;

  statusMsg.textContent = "Fetching audio, transcribing with timestamps, and extracting editorial insights...";
  try {
    const response = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mp3Url })
    });

    if (!response.ok) {
      throw new Error(`Server error (${response.status})`);
    }
    const data = await response.json();
    renderAnalysis(data);
    statusMsg.textContent = "Analysis complete.";
  } catch (err) {
    statusMsg.textContent = `Could not reach backend API (${err.message}). Start server.js or click 'Load Sample Episode' to test the UI.`;
  }
});

// Sample NPR-style structured output for immediate frontend testing
sampleBtn.addEventListener("click", () => {
  statusMsg.textContent = "Loaded sample editorial breakdown.";
  renderAnalysis({
    title: "Sample NPR Segment: Transit Funding & Suburban Commuters",
    audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    coreThesis:
      "Regional rail ridership has rebounded faster on weekend off-peak routes than traditional 9-to-5 commuter lines, forcing transit boards to rethink fare structures before a 2027 budget cliff.",
    overallContext:
      "Recorded following a contentious regional transit board hearing, this discussion examines why agencies built around downtown office commuters are facing deficits even as overall weekend and midday ridership climbs.",
    keyQuotes: [
      {
        quote: "We are still funding a 2019 commuter railroad to serve a 2026 hybrid workforce.",
        speaker: "Elena Vance",
        role: "Transportation Policy Analyst",
        timestampSeconds: 18,
        contextBeneath:
          "Vance is referencing regional payroll tax formulas passed prior to remote-work shifts, which tie capital subsidies to peak weekday rush-hour volume."
      },
      {
        quote: "If you cut weekend frequency to balance the ledger, you eliminate the exact riders who came back first.",
        speaker: "Marcus Bell",
        role: "Transit Riders Coalition",
        timestampSeconds: 46,
        contextBeneath:
          "Internal ridership logs show Saturday service is operating at 104% of pre-pandemic levels, largely driven by service-sector workers and families without cars."
      }
    ],
    speakers: [
      {
        name: "Elena Vance",
        affiliation: "Metro Policy Institute",
        perspectiveSummary: "Argues for restructuring dedicated tax revenue toward all-day frequent service.",
        quoteSharePercent: 62,
        overquoted: true
      },
      {
        name: "Marcus Bell",
        affiliation: "Transit Riders Coalition",
        perspectiveSummary: "Represents hourly workers who rely on off-peak and weekend rail connections.",
        quoteSharePercent: 25,
        overquoted: false
      },
      {
        name: "David Cho",
        affiliation: "State Budget Office",
        perspectiveSummary: "Briefly noted state matching funds require local farebox recovery targets.",
        quoteSharePercent: 13,
        overquoted: false
      }
    ],
    pivotalMoments: [
      {
        headline: "The 2027 Fiscal Cliff Explained",
        timestampSeconds: 12,
        context: "Breaks down when federal relief funds expire and why fare hikes alone cannot close the $180M gap."
      },
      {
        headline: "Pushback on Suburban Station Closures",
        timestampSeconds: 58,
        context: "Bell challenges claims that outer-ring stations are underutilized, citing shift-worker boarding data."
      }
    ]
  });
});
