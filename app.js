const chat = document.getElementById("chat");
const welcome = document.getElementById("welcome");
const form = document.getElementById("composer");
const promptBox = document.getElementById("prompt");
const sendBtn = document.getElementById("sendBtn");
const micBtn = document.getElementById("micBtn");
const status = document.getElementById("status");
const clearBtn = document.getElementById("clearBtn");

/* ===== HISTORY ELEMENTS ===== */

const historyBtn = document.getElementById("historyBtn");
const sidebar = document.getElementById("sidebar");
const closeSidebar = document.getElementById("closeSidebar");
const sidebarNewChat = document.getElementById("sidebarNewChat");
const historyList = document.getElementById("historyList");
const sidebarOverlay =
  document.getElementById("sidebarOverlay");

/* ===== ORB ELEMENTS ===== */

const orbStage = document.getElementById("orbStage");
const heroOrb = document.getElementById("heroOrb");

/* Reusable mini-orb markup (avatar / thinking indicator) */
const MINI_ORB =
  '<span class="orb orb-sm" aria-hidden="true">' +
  '<span class="orb-core"></span>' +
  '<span class="orb-shine"></span></span>';

/* =========================================================
   HEMTON CHAT STORAGE
   ========================================================= */

let messages = JSON.parse(
  localStorage.getItem("hemton_messages") || "[]"
);

let memory = JSON.parse(
  localStorage.getItem("hemton_memory") || "[]"
);

/*
   Each conversation is stored separately.
*/

let chats = JSON.parse(
  localStorage.getItem("hemton_chats") || "[]"
);

let activeChatId = localStorage.getItem(
  "hemton_active_chat"
);

/* True while a request is in flight */
let busy = false;

/* The "Hemton is thinking" element, if shown */
let thinkingEl = null;

/* =========================================================
   SAVE
   ========================================================= */

function save() {

  localStorage.setItem(
    "hemton_messages",
    JSON.stringify(messages)
  );

  localStorage.setItem(
    "hemton_memory",
    JSON.stringify(memory)
  );

  localStorage.setItem(
    "hemton_chats",
    JSON.stringify(chats)
  );

  if (activeChatId) {

    localStorage.setItem(
      "hemton_active_chat",
      activeChatId
    );

  }
}

/* =========================================================
   ESCAPE HTML
   ========================================================= */

function escapeHtml(s) {

  return String(s).replace(
    /[&<>"']/g,
    c =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
      }[c])
  );
}

/* =========================================================
   SCROLL
   The chat area is the only scrolling region.
   ========================================================= */

function scrollToBottom() {

  requestAnimationFrame(() => {

    chat.scrollTop = chat.scrollHeight;

  });
}

/* =========================================================
   CREATE CHAT
   ========================================================= */

function createChat() {

  const id =
    Date.now().toString() +
    Math.random()
      .toString(36)
      .slice(2);

  const newChat = {

    id,

    title: "New chat",

    messages: [],

    memory: [],

    createdAt: Date.now(),

    updatedAt: Date.now()

  };

  chats.unshift(newChat);

  activeChatId = id;

  messages = [];

  memory = [];

  save();

  render();

  renderHistory();

  return newChat;
}

/* =========================================================
   GET ACTIVE CHAT
   ========================================================= */

function getActiveChat() {

  return chats.find(
    c => c.id === activeChatId
  );
}

/* =========================================================
   SAVE CURRENT CHAT
   ========================================================= */

function saveCurrentChat() {

  if (!activeChatId) {
    return;
  }

  const current =
    getActiveChat();

  if (!current) {
    return;
  }

  current.messages =
    [...messages];

  current.memory =
    [...memory];

  current.updatedAt =
    Date.now();

  if (messages.length > 0) {

    const firstUserMessage =
      messages.find(
        m => m.role === "user"
      );

    if (firstUserMessage) {

      current.title =
        firstUserMessage.content
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 40);

      if (
        firstUserMessage.content.length > 40
      ) {

        current.title += "…";

      }

    }

  }

  save();
}

/* =========================================================
   LOAD CHAT
   ========================================================= */

function loadChat(id) {

  const selected =
    chats.find(
      c => c.id === id
    );

  if (!selected) {
    return;
  }

  activeChatId =
    selected.id;

  messages =
    Array.isArray(selected.messages)
      ? [...selected.messages]
      : [];

  memory =
    Array.isArray(selected.memory)
      ? [...selected.memory]
      : [];

  save();

  render();

  renderHistory();

  closeHistory();
}

/* =========================================================
   RENDER CHAT
   Messages from index `animateFrom` onward animate in;
   everything already on screen stays still.
   ========================================================= */

function render(animateFrom = Infinity) {

  document
    .querySelectorAll(".message")
    .forEach(
      x => x.remove()
    );

  welcome.style.display =
    messages.length
      ? "none"
      : "";

  messages.forEach((m, i) => {

    const row =
      document.createElement("div");

    row.className =
      `message ${m.role}` +
      (i >= animateFrom ? " enter" : "");

    if (m.role === "assistant") {

      const av =
        document.createElement("div");

      av.className = "avatar";

      av.innerHTML = MINI_ORB;

      row.appendChild(av);

    }

    /*
      Built with textContent (no template whitespace),
      so the pre-wrap bubble shows exactly the message.
      This is also XSS-safe.
    */

    const bubble =
      document.createElement("div");

    bubble.className = "bubble";

    bubble.textContent =
      String(m.content);

    row.appendChild(bubble);

    /* keep messages above the thinking indicator */
    chat.insertBefore(row, thinkingEl);
  });

  scrollToBottom();
}

/* =========================================================
   ADD MESSAGE
   ========================================================= */

function add(role, content) {

  const index = messages.length;

  messages.push({
    role,
    content
  });

  saveCurrentChat();

  render(index);

  renderHistory();
}

/* =========================================================
   THINKING INDICATOR
   ========================================================= */

function showThinking() {

  hideThinking();

  thinkingEl =
    document.createElement("div");

  thinkingEl.className =
    "thinking";

  thinkingEl.innerHTML =
    MINI_ORB +
    '<div class="dots"><span></span><span></span><span></span></div>';

  chat.appendChild(thinkingEl);

  scrollToBottom();
}

function hideThinking() {

  if (
    thinkingEl &&
    thinkingEl.isConnected
  ) {

    thinkingEl.remove();

  }

  thinkingEl = null;
}

/* =========================================================
   HISTORY UI
   ========================================================= */

function renderHistory() {

  if (!historyList) {
    return;
  }

  historyList.innerHTML = "";

  if (!chats.length) {

    historyList.innerHTML = `
      <div class="history-empty">
        Your conversations will appear here.
      </div>
    `;

    return;
  }

  for (const item of chats) {

    const button =
      document.createElement("button");

    button.className =
      "history-item";

    button.textContent =
      item.title || "New chat";

    if (
      item.id === activeChatId
    ) {

      button.classList.add("active");

    }

    button.onclick = () => {

      loadChat(item.id);

    };

    historyList.appendChild(
      button
    );
  }
}

/* =========================================================
   OPEN HISTORY
   ========================================================= */

function openHistory() {

  if (!sidebar) {
    return;
  }

  sidebar.classList.add("open");

  if (sidebarOverlay) {

    sidebarOverlay.classList.add(
      "open"
    );

  }

  renderHistory();
}

/* =========================================================
   CLOSE HISTORY
   ========================================================= */

function closeHistory() {

  if (sidebar) {

    sidebar.classList.remove(
      "open"
    );

  }

  if (sidebarOverlay) {

    sidebarOverlay.classList.remove(
      "open"
    );

  }
}

/* =========================================================
   HISTORY BUTTON
   ========================================================= */

if (historyBtn) {

  historyBtn.onclick = () => {

    if (
      sidebar &&
      sidebar.classList.contains("open")
    ) {

      closeHistory();

    } else {

      openHistory();

    }

  };

}

/* =========================================================
   CLOSE BUTTON
   ========================================================= */

if (closeSidebar) {

  closeSidebar.onclick =
    closeHistory;

}

/* =========================================================
   OVERLAY CLOSE
   ========================================================= */

if (sidebarOverlay) {

  sidebarOverlay.onclick =
    closeHistory;

}

/* Escape closes the sidebar */

document.addEventListener(
  "keydown",
  e => {

    if (e.key === "Escape") {

      closeHistory();

    }

  }
);

/* =========================================================
   NEW CHAT
   ========================================================= */

function startNewChat() {

  saveCurrentChat();

  /*
    If the current conversation is still empty,
    reuse it instead of stacking blank chats.
  */

  if (
    !(activeChatId &&
      getActiveChat() &&
      messages.length === 0)
  ) {

    createChat();

  }

  closeHistory();

  promptBox.value = "";

  promptBox.style.height =
    "auto";

  status.textContent = "";
}

/* Top-right + */

if (clearBtn) {

  clearBtn.onclick =
    startNewChat;

}

/* Sidebar + New chat */

if (sidebarNewChat) {

  sidebarNewChat.onclick =
    startNewChat;
}

/* =========================================================
   SEND
   ========================================================= */

async function send(text) {

  text = text.trim();

  if (!text || busy) {
    return;
  }

  busy = true;

  /*
    If there is no active conversation,
    create one automatically.
  */

  if (!activeChatId) {

    createChat();

  }

  add(
    "user",
    text
  );

  promptBox.value = "";

  promptBox.style.height =
    "auto";

  sendBtn.disabled = true;

  status.textContent =
    "Hemton is thinking…";

  showThinking();

  try {

    /* =====================================================
       IMAGE REQUEST DETECTION
       ===================================================== */

    const imageRequest =
      /\b(create|generate|make|draw|show|render|design)\b.*\b(image|picture|photo|artwork|illustration|visual)\b/i
        .test(text);

    /* =====================================================
       IMAGE GENERATION
       ===================================================== */

    if (imageRequest) {

      status.textContent =
        "HEMTON is creating your image…";

      const imageRes =
        await fetch(
          "/api/image",
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json"
            },

            body:
              JSON.stringify({
                prompt: text
              })
          }
        );

      const imageData =
        await imageRes.json();

      if (!imageRes.ok) {

        throw new Error(
          imageData.error ||
          "Image generation failed."
        );

      }

      hideThinking();

      add(
        "assistant",
        "Here is your generated image. 🖼️"
      );

      const imageRow =
        document.createElement(
          "div"
        );

      imageRow.className =
        "message assistant enter";

      imageRow.innerHTML = `
        <div class="avatar">${MINI_ORB}</div>

        <div class="bubble generated"></div>
      `;

      const img =
        document.createElement("img");

      img.src = imageData.image;

      img.alt =
        "Generated by HEMTON.AI";

      imageRow
        .querySelector(".bubble")
        .appendChild(img);

      chat.appendChild(
        imageRow
      );

      scrollToBottom();

      img.addEventListener(
        "load",
        scrollToBottom
      );

      saveCurrentChat();

      renderHistory();

      return;
    }

    /* =====================================================
       NORMAL AI CHAT
       ===================================================== */

    const res =
      await fetch(
        "/api/chat",
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json"
          },

          body:
            JSON.stringify({

              messages:
                messages.slice(-20),

              memory:
                memory.slice(-30)

            })
          }
        );

    const data =
      await res.json();

    if (!res.ok) {

      throw new Error(
        data.error ||
        "Server error"
      );

    }

    hideThinking();

    add(
      "assistant",
      data.reply ||
      "I didn't get a response."
    );

    /* =====================================================
       MEMORY
       ===================================================== */

    if (
      Array.isArray(data.memory)
    ) {

      memory =
        data.memory.slice(-30);

    }

    saveCurrentChat();

    renderHistory();

    /* =====================================================
       SPEAK
       ===================================================== */

    speak(
      data.reply
    );

  } catch (e) {

    console.error(e);

    hideThinking();

    add(
      "assistant",
      "I couldn't connect to my AI server yet. Check that the backend is deployed and GROQ_API_KEY is configured."
    );

  } finally {

    hideThinking();

    busy = false;

    sendBtn.disabled =
      false;

    status.textContent =
      "";

  }
}

/* =========================================================
   SEND FORM
   ========================================================= */

form.addEventListener(
  "submit",
  e => {

    e.preventDefault();

    send(
      promptBox.value
    );

  }
);

/* =========================================================
   TEXT BOX
   ========================================================= */

promptBox.addEventListener(
  "input",
  () => {

    promptBox.style.height =
      "auto";

    promptBox.style.height =
      Math.min(
        promptBox.scrollHeight,
        140
      ) + "px";

  }
);

/*
   Enter sends on desktop (Shift+Enter = new line).
   On touch devices Enter keeps inserting a new line.
*/

promptBox.addEventListener(
  "keydown",
  e => {

    if (
      e.key === "Enter" &&
      !e.shiftKey &&
      !e.isComposing &&
      window.matchMedia(
        "(hover: hover) and (pointer: fine)"
      ).matches
    ) {

      e.preventDefault();

      form.requestSubmit();

    }

  }
);

/* =========================================================
   SUGGESTIONS
   ========================================================= */

document
  .querySelectorAll(
    ".suggestions button"
  )
  .forEach(
    button => {

      button.onclick = () => {

        send(
          button.textContent
        );

      };

    }
  );

/* =========================================================
   ORB INTERACTION
   Highlight follows the pointer; tap makes it ripple.
   ========================================================= */

if (orbStage && heroOrb) {

  const ring =
    orbStage.querySelector(".orb-ring");

  orbStage.addEventListener(
    "pointermove",
    e => {

      const r =
        heroOrb.getBoundingClientRect();

      const dx =
        (e.clientX - (r.left + r.width / 2)) /
        (r.width / 2);

      const dy =
        (e.clientY - (r.top + r.height / 2)) /
        (r.height / 2);

      heroOrb.style.setProperty(
        "--ox",
        Math.max(-1, Math.min(1, dx))
      );

      heroOrb.style.setProperty(
        "--oy",
        Math.max(-1, Math.min(1, dy))
      );

    }
  );

  orbStage.addEventListener(
    "pointerleave",
    () => {

      heroOrb.style.setProperty("--ox", 0);

      heroOrb.style.setProperty("--oy", 0);

    }
  );

  heroOrb.addEventListener(
    "click",
    () => {

      if (!ring) {
        return;
      }

      ring.classList.remove("ping");

      /* restart the animation */
      void ring.offsetWidth;

      ring.classList.add("ping");

    }
  );

}

/* =========================================================
   KEYBOARD / VIEWPORT
   Keeps the layout equal to the visible area so the
   composer stays above the on-screen keyboard.
   ========================================================= */

if (window.visualViewport) {

  const syncViewport = () => {

    document.documentElement.style.setProperty(
      "--app-h",
      window.visualViewport.height + "px"
    );

    window.scrollTo(0, 0);

    if (
      document.activeElement === promptBox
    ) {

      scrollToBottom();

    }

  };

  window.visualViewport.addEventListener(
    "resize",
    syncViewport
  );

  syncViewport();

}

/* =========================================================
   VOICE OUTPUT
   ========================================================= */

function speak(text) {

  if (
    !(
      "speechSynthesis"
      in window
    )
  ) {

    return;

  }

  speechSynthesis.cancel();

  const u =
    new SpeechSynthesisUtterance(
      text
    );

  u.rate = 0.98;

  u.pitch = 1;

  speechSynthesis.speak(u);
}

/* =========================================================
   VOICE INPUT
   ========================================================= */

const SR =
  window.SpeechRecognition ||
  window.webkitSpeechRecognition;

if (SR) {

  const rec =
    new SR();

  let listening = false;

  rec.lang =
    navigator.language ||
    "en-US";

  rec.interimResults =
    false;

  rec.onstart = () => {

    listening = true;

    micBtn.classList.add(
      "listening"
    );

    status.textContent =
      "Listening…";

  };

  rec.onend = () => {

    listening = false;

    micBtn.classList.remove(
      "listening"
    );

    if (!busy) {

      status.textContent =
        "";

    }

  };

  rec.onerror = () => {

    listening = false;

    micBtn.classList.remove(
      "listening"
    );

  };

  rec.onresult = e => {

    promptBox.value =
      e.results[0][0]
        .transcript;

    send(
      promptBox.value
    );

  };

  micBtn.onclick = () => {

    try {

      if (listening) {

        rec.stop();

      } else {

        rec.start();

      }

    } catch {}

  };

} else {

  micBtn.disabled =
    true;

  micBtn.title =
    "Voice input is not supported in this browser";

}

/* =========================================================
   STARTUP
   ========================================================= */

/*
   Migrate the existing conversation into
   chat history without losing any messages.
*/

if (
  !chats.length &&
  messages.length
) {

  const oldMessages =
    [...messages];

  const oldMemory =
    [...memory];

  const id =
    Date.now().toString() +
    Math.random()
      .toString(36)
      .slice(2);

  const firstUser =
    oldMessages.find(
      m => m.role === "user"
    );

  let title =
    "New chat";

  if (firstUser) {

    title =
      firstUser.content
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 40);

    if (
      firstUser.content.length > 40
    ) {

      title += "…";

    }

  }

  chats.unshift({

    id,

    title,

    messages:
      oldMessages,

    memory:
      oldMemory,

    createdAt:
      Date.now(),

    updatedAt:
      Date.now()

  });

  activeChatId =
    id;

  save();
}

/*
   If an active chat exists,
   load its saved messages.
*/

if (
  activeChatId &&
  getActiveChat()
) {

  const active =
    getActiveChat();

  messages =
    Array.isArray(
      active.messages
    )
      ? [...active.messages]
      : [];

  memory =
    Array.isArray(
      active.memory
    )
      ? [...active.memory]
      : [];

}

/*
   If the saved active chat
   no longer exists, reset safely.
*/

if (
  activeChatId &&
  !getActiveChat()
) {

  activeChatId =
    null;

  messages = [];

  memory = [];

  localStorage.removeItem(
    "hemton_active_chat"
  );

  save();
}

/* =========================================================
   START HEMTON
   ========================================================= */

render();

renderHistory();
