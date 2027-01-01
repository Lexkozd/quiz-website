// Simple WebRTC multiplayer powered by PeerJS (star topology: Host <-> Players).
// Player records are keyed by name and kept on the host until the lobby closes,
// so disconnected players can rejoin from any device using the same name.
(() => {
  const ROOM_PREFIX = "winterquiz-v1-";
  const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const PEER_CONFIG = {
    debug: 0,
    config: {
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" }
      ]
    }
  };

  let peer = null;
  let hostConn = null; // Used by joining players
  let clientConns = new Map(); // nameKey -> DataConnection (used by host)
  let playersMap = new Map(); // nameKey -> { key, id, name, isHost, score, answered, lastAnsweredIndex, lastSelectedIndex, answers, connected }
  let callbacks = {};
  let state = {
    active: false,
    isHost: false,
    hostSpectator: false,
    roomCode: "",
    playerId: "",
    playerKey: "",
    playerName: "",
    phase: "idle", // idle | lobby | playing | results
    currentQuestionIndex: 0,
    totalQuestions: 0,
    quizCategory: "winter",
    autoTimer: true,
    questionOrder: []
  };
  let connectTimer = null;

  function generateRoomCode(length = 5) {
    let out = "";
    for (let i = 0; i < length; i += 1) {
      out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    return out;
  }

  function normalizeRoomCode(raw) {
    return String(raw || "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "");
  }

  function normalizeNameKey(raw) {
    return String(raw || "").trim().toLowerCase();
  }

  function getPlayersArray() {
    return Array.from(playersMap.values()).map((p) => ({
      key: p.key,
      id: p.id,
      name: p.name,
      isHost: p.isHost,
      score: p.score,
      answered: p.answered,
      connected: p.connected
    }));
  }

  function clearConnectTimer() {
    if (connectTimer) {
      clearTimeout(connectTimer);
      connectTimer = null;
    }
  }

  function cleanup() {
    clearConnectTimer();
    clientConns.forEach((conn) => {
      try {
        conn.close();
      } catch {
        // Ignore close errors.
      }
    });
    clientConns.clear();

    if (hostConn) {
      try {
        hostConn.close();
      } catch {
        // Ignore close errors.
      }
      hostConn = null;
    }

    if (peer) {
      try {
        peer.destroy();
      } catch {
        // Ignore destroy errors.
      }
      peer = null;
    }

    playersMap.clear();
    state = {
      active: false,
      isHost: false,
      hostSpectator: false,
      roomCode: "",
      playerId: "",
      playerKey: "",
      playerName: "",
      phase: "idle",
      currentQuestionIndex: 0,
      totalQuestions: 0,
      quizCategory: "winter",
      autoTimer: true,
      questionOrder: []
    };
  }

  function broadcast(payload) {
    clientConns.forEach((conn) => {
      if (conn.open) {
        try {
          conn.send(payload);
        } catch {
          // Ignore broken pipe; close event handles state update.
        }
      }
    });
  }

  function notifyPlayersUpdated() {
    const list = getPlayersArray();
    if (state.isHost) {
      broadcast({ type: "players", players: list });
    }
    callbacks.onPlayersUpdated?.(list);
  }

  function createRoom(
    hostName,
    cbs = {},
    initialTotalQuestions = 0,
    initialHostSpectator = false,
    attempt = 0
  ) {
    if (typeof window.Peer !== "function") {
      cbs.onError?.("Multiplayer library failed to load. Please refresh and try again.");
      return;
    }

    cleanup();
    callbacks = cbs;

    const cleanName = String(hostName || "").trim().slice(0, 20) || "Host";
    const hostKey = normalizeNameKey(cleanName);
    const roomCode = generateRoomCode(5);
    const peerId = ROOM_PREFIX + roomCode;

    state.active = true;
    state.isHost = true;
    state.hostSpectator = Boolean(initialHostSpectator);
    state.roomCode = roomCode;
    state.playerId = peerId;
    state.playerKey = hostKey;
    state.playerName = cleanName;
    state.phase = "lobby";
    state.totalQuestions = Number(initialTotalQuestions) || 0;
    state.quizCategory = "winter";
    state.autoTimer = true;

    callbacks.onStatus?.("Creating room...", "info");

    peer = new window.Peer(peerId, PEER_CONFIG);

    peer.on("open", (id) => {
      state.playerId = id;
      if (!state.hostSpectator) {
        playersMap.set(hostKey, {
          key: hostKey,
          id,
          name: cleanName,
          isHost: true,
          score: 0,
          answered: false,
          lastAnsweredIndex: -1,
          lastSelectedIndex: -1,
          answers: [],
          connected: true
        });
      }
      callbacks.onRoomCreated?.(roomCode, getPlayersArray());
    });

    peer.on("connection", (conn) => {
      let boundNameKey = null;

      conn.on("data", (msg) => {
        if (!msg || typeof msg !== "object") return;

        if (msg.type === "join") {
          const joinedName = String(msg.name || "").trim().slice(0, 20) || "Player";
          const nameKey = normalizeNameKey(joinedName);

          // Do not allow a guest to overwrite a playing host's slot
          if (!state.hostSpectator && nameKey === state.playerKey) {
            conn.send({
              type: "join-error",
              message: "That name is already used by the host. Please choose another name."
            });
            setTimeout(() => {
              try {
                conn.close();
              } catch {
                // Ignore close errors.
              }
            }, 150);
            return;
          }

          boundNameKey = nameKey;
          const existing = playersMap.get(nameKey);

          // If this player was previously connected on another device/tab, replace their old connection
          const prevConn = clientConns.get(nameKey);
          if (prevConn && prevConn !== conn) {
            try {
              prevConn.close();
            } catch {
              // Ignore close errors.
            }
          }
          clientConns.set(nameKey, conn);

          let restoredPlayer = null;
          if (existing) {
            existing.id = conn.peer;
            existing.connected = true;
            restoredPlayer = {
              score: existing.score,
              answered: existing.answered,
              lastAnsweredIndex: existing.lastAnsweredIndex,
              lastSelectedIndex: existing.lastSelectedIndex,
              answers: existing.answers || []
            };
          } else {
            playersMap.set(nameKey, {
              key: nameKey,
              id: conn.peer,
              name: joinedName,
              isHost: false,
              score: 0,
              answered: false,
              lastAnsweredIndex: -1,
              lastSelectedIndex: -1,
              answers: [],
              connected: true
            });
          }

          const list = getPlayersArray();
          conn.send({
            type: "welcome",
            roomCode: state.roomCode,
            playerKey: nameKey,
            players: list,
            phase: state.phase,
            questionIndex: state.currentQuestionIndex,
            totalQuestions: state.totalQuestions,
            quizCategory: state.quizCategory,
            autoTimer: state.autoTimer,
            questionOrder: state.questionOrder,
            restoredPlayer
          });
          notifyPlayersUpdated();
        } else if (msg.type === "answer") {
          if (!boundNameKey) return;
          const player = playersMap.get(boundNameKey);
          if (!player) return;
          const qIndex = Number(msg.questionIndex);
          if (player.lastAnsweredIndex === qIndex) return;

          player.lastAnsweredIndex = qIndex;
          player.lastSelectedIndex = Number(msg.selectedIndex);
          player.answered = true;
          if (msg.isCorrect) {
            player.score += 1;
          }
          if (msg.answerRecord && typeof msg.answerRecord === "object") {
            player.answers.push(msg.answerRecord);
          }
          notifyPlayersUpdated();
        }
      });

      // Keep the player's data until the lobby closes; just mark them offline if this is still their active socket
      const handleDrop = () => {
        if (!boundNameKey) return;
        if (clientConns.get(boundNameKey) !== conn) return;
        clientConns.delete(boundNameKey);
        const player = playersMap.get(boundNameKey);
        if (player) {
          player.connected = false;
          notifyPlayersUpdated();
        }
      };

      conn.on("close", handleDrop);
      conn.on("error", handleDrop);
    });

    peer.on("error", (err) => {
      if (err?.type === "unavailable-id" && attempt < 3) {
        createRoom(cleanName, cbs, state.totalQuestions, state.hostSpectator, attempt + 1);
        return;
      }
      callbacks.onError?.(`Connection error: ${err?.message || err?.type || "Unable to create room."}`);
    });
  }

  function joinRoom(playerName, rawRoomCode, cbs = {}) {
    if (typeof window.Peer !== "function") {
      cbs.onError?.("Multiplayer library failed to load. Please refresh and try again.");
      return;
    }

    const roomCode = normalizeRoomCode(rawRoomCode);
    const cleanName = String(playerName || "").trim().slice(0, 20);

    if (!cleanName) {
      cbs.onError?.("Please enter your name first.");
      return;
    }
    if (roomCode.length < 4) {
      cbs.onError?.("Please enter a valid room code.");
      return;
    }

    cleanup();
    callbacks = cbs;

    state.active = true;
    state.isHost = false;
    state.roomCode = roomCode;
    state.playerKey = normalizeNameKey(cleanName);
    state.playerName = cleanName;
    state.phase = "lobby";

    callbacks.onStatus?.(`Connecting to room ${roomCode}...`, "info");

    peer = new window.Peer(PEER_CONFIG);

    connectTimer = setTimeout(() => {
      if (!hostConn || !hostConn.open) {
        cleanup();
        cbs.onError?.("Timed out trying to reach that room. Check the room code and make sure the host is online.");
      }
    }, 12000);

    peer.on("open", (myId) => {
      state.playerId = myId;
      const targetPeerId = ROOM_PREFIX + roomCode;
      hostConn = peer.connect(targetPeerId, { reliable: true });

      hostConn.on("open", () => {
        clearConnectTimer();
        hostConn.send({ type: "join", name: cleanName });
      });

      hostConn.on("data", (msg) => {
        if (!msg || typeof msg !== "object") return;

        if (msg.type === "join-error") {
          clearConnectTimer();
          const errMsg = msg.message || "Unable to join this room.";
          cleanup();
          callbacks.onError?.(errMsg);
          return;
        }

        if (msg.type === "welcome") {
          state.phase = msg.phase || "lobby";
          state.playerKey = msg.playerKey || state.playerKey;
          state.currentQuestionIndex = Number(msg.questionIndex) || 0;
          state.totalQuestions = Number(msg.totalQuestions) || 0;
          state.quizCategory = msg.quizCategory || "winter";
          if (typeof msg.autoTimer === "boolean") state.autoTimer = msg.autoTimer;
          state.questionOrder = Array.isArray(msg.questionOrder) ? msg.questionOrder : [];
          callbacks.onJoined?.(
            roomCode,
            msg.players || [],
            state.phase,
            state.currentQuestionIndex,
            state.totalQuestions,
            msg.restoredPlayer || null,
            state.questionOrder,
            state.quizCategory,
            state.autoTimer
          );
        } else if (msg.type === "players") {
          callbacks.onPlayersUpdated?.(msg.players || []);
        } else if (msg.type === "settings") {
          if (msg.totalQuestions) {
            state.totalQuestions = Number(msg.totalQuestions);
          }
          if (msg.quizCategory) {
            state.quizCategory = msg.quizCategory;
          }
          if (typeof msg.autoTimer === "boolean") {
            state.autoTimer = msg.autoTimer;
          }
          callbacks.onSettingsUpdated?.(state.totalQuestions, state.quizCategory, state.autoTimer);
        } else if (msg.type === "question") {
          state.phase = "playing";
          state.currentQuestionIndex = Number(msg.index) || 0;
          if (msg.totalQuestions) state.totalQuestions = Number(msg.totalQuestions);
          if (msg.quizCategory) state.quizCategory = msg.quizCategory;
          if (Array.isArray(msg.questionOrder) && msg.questionOrder.length > 0) {
            state.questionOrder = msg.questionOrder;
          }
          if (msg.players) callbacks.onPlayersUpdated?.(msg.players);
          callbacks.onQuestion?.(
            state.currentQuestionIndex,
            state.totalQuestions,
            state.questionOrder,
            state.quizCategory
          );
        } else if (msg.type === "countdown") {
          callbacks.onCountdown?.(Number(msg.questionIndex), Number(msg.seconds) || 5);
        } else if (msg.type === "results") {
          state.phase = "results";
          if (msg.players) callbacks.onPlayersUpdated?.(msg.players);
          callbacks.onResults?.(msg.players || []);
        } else if (msg.type === "lobby") {
          state.phase = "lobby";
          state.questionOrder = [];
          if (msg.totalQuestions) state.totalQuestions = Number(msg.totalQuestions);
          if (msg.quizCategory) state.quizCategory = msg.quizCategory;
          if (typeof msg.autoTimer === "boolean") state.autoTimer = msg.autoTimer;
          if (msg.players) callbacks.onPlayersUpdated?.(msg.players);
          callbacks.onReturnToLobby?.(
            msg.players || [],
            state.totalQuestions,
            state.quizCategory,
            state.autoTimer
          );
        }
      });

      hostConn.on("close", () => {
        if (!state.active) return;
        cleanup();
        callbacks.onHostDisconnected?.();
      });

      hostConn.on("error", () => {
        clearConnectTimer();
        callbacks.onError?.("Lost connection to the room.");
      });
    });

    peer.on("error", (err) => {
      clearConnectTimer();
      if (err?.type === "peer-unavailable") {
        cleanup();
        callbacks.onError?.(`Room "${roomCode}" wasn't found. Double-check the code!`);
        return;
      }
      callbacks.onError?.(`Connection error: ${err?.message || err?.type || "Could not connect."}`);
    });
  }

  function hostSetSpectatorMode(enabled) {
    if (!state.isHost) return;
    const isSpectator = Boolean(enabled);
    if (state.hostSpectator === isSpectator) return;
    state.hostSpectator = isSpectator;

    if (isSpectator) {
      const existing = playersMap.get(state.playerKey);
      if (existing && existing.isHost) {
        playersMap.delete(state.playerKey);
      }
    } else {
      // Ensure the host gets a unique key if a guest took their original name while in TV mode
      let targetKey = state.playerKey;
      let targetName = state.playerName || "Host";
      if (playersMap.has(targetKey) && !playersMap.get(targetKey).isHost) {
        targetName = `${targetName} (Host)`;
        targetKey = normalizeNameKey(targetName);
        state.playerKey = targetKey;
        state.playerName = targetName;
      }
      if (!playersMap.has(targetKey)) {
        const rebuilt = new Map();
        rebuilt.set(targetKey, {
          key: targetKey,
          id: state.playerId,
          name: targetName,
          isHost: true,
          score: 0,
          answered: false,
          lastAnsweredIndex: -1,
          lastSelectedIndex: -1,
          answers: [],
          connected: true
        });
        playersMap.forEach((val, key) => rebuilt.set(key, val));
        playersMap = rebuilt;
      }
    }

    notifyPlayersUpdated();
  }

  function hostSetSettings({ totalQuestions, quizCategory, autoTimer } = {}) {
    if (!state.isHost) return;
    if (totalQuestions !== undefined) {
      state.totalQuestions = Number(totalQuestions) || 0;
    }
    if (quizCategory) {
      state.quizCategory = quizCategory;
    }
    if (typeof autoTimer === "boolean") {
      state.autoTimer = autoTimer;
    }
    broadcast({
      type: "settings",
      totalQuestions: state.totalQuestions,
      quizCategory: state.quizCategory,
      autoTimer: state.autoTimer
    });
  }

  function hostSetTotalQuestions(totalQuestions) {
    hostSetSettings({ totalQuestions });
  }

  function hostStartQuiz(questionOrder, quizCategory) {
    if (!state.isHost) return;
    state.phase = "playing";
    state.currentQuestionIndex = 0;
    state.questionOrder = Array.isArray(questionOrder) ? questionOrder : [];
    state.totalQuestions = state.questionOrder.length;
    if (quizCategory) {
      state.quizCategory = quizCategory;
    }
    playersMap.forEach((p) => {
      p.score = 0;
      p.answered = false;
      p.lastAnsweredIndex = -1;
      p.lastSelectedIndex = -1;
      p.answers = [];
    });
    const list = getPlayersArray();
    broadcast({
      type: "question",
      index: 0,
      totalQuestions: state.totalQuestions,
      quizCategory: state.quizCategory,
      questionOrder: state.questionOrder,
      players: list
    });
    callbacks.onPlayersUpdated?.(list);
  }

  function hostNextQuestion(index) {
    if (!state.isHost) return;
    state.phase = "playing";
    state.currentQuestionIndex = index;
    playersMap.forEach((p) => {
      p.answered = false;
    });
    const list = getPlayersArray();
    broadcast({
      type: "question",
      index,
      totalQuestions: state.totalQuestions,
      quizCategory: state.quizCategory,
      questionOrder: state.questionOrder,
      players: list
    });
    callbacks.onPlayersUpdated?.(list);
  }

  function hostBroadcastCountdown(questionIndex, seconds = 5) {
    if (!state.isHost) return;
    broadcast({ type: "countdown", questionIndex, seconds });
  }

  function hostShowResults() {
    if (!state.isHost) return;
    state.phase = "results";
    const list = getPlayersArray();
    broadcast({ type: "results", players: list });
    callbacks.onPlayersUpdated?.(list);
  }

  function hostReturnToLobby() {
    if (!state.isHost) return;
    state.phase = "lobby";
    state.currentQuestionIndex = 0;
    state.questionOrder = [];
    playersMap.forEach((p) => {
      p.score = 0;
      p.answered = false;
      p.lastAnsweredIndex = -1;
      p.lastSelectedIndex = -1;
      p.answers = [];
    });
    const list = getPlayersArray();
    broadcast({
      type: "lobby",
      players: list,
      totalQuestions: state.totalQuestions,
      quizCategory: state.quizCategory,
      autoTimer: state.autoTimer
    });
    callbacks.onPlayersUpdated?.(list);
  }

  function hostRecordLocalAnswer(questionIndex, selectedIndex, isCorrect, answerRecord) {
    if (!state.isHost) return;
    const hostPlayer = playersMap.get(state.playerKey);
    if (!hostPlayer || hostPlayer.lastAnsweredIndex === questionIndex) return;
    hostPlayer.lastAnsweredIndex = questionIndex;
    hostPlayer.lastSelectedIndex = selectedIndex;
    hostPlayer.answered = true;
    if (isCorrect) {
      hostPlayer.score += 1;
    }
    if (answerRecord) {
      hostPlayer.answers.push(answerRecord);
    }
    notifyPlayersUpdated();
  }

  function sendAnswer(questionIndex, selectedIndex, isCorrect, answerRecord) {
    if (!state.active || state.isHost) return;
    if (hostConn && hostConn.open) {
      hostConn.send({
        type: "answer",
        questionIndex,
        selectedIndex,
        isCorrect,
        answerRecord
      });
    }
  }

  window.QuizMultiplayer = {
    createRoom,
    joinRoom,
    hostSetSpectatorMode,
    hostSetSettings,
    hostSetTotalQuestions,
    hostStartQuiz,
    hostNextQuestion,
    hostBroadcastCountdown,
    hostShowResults,
    hostReturnToLobby,
    hostRecordLocalAnswer,
    sendAnswer,
    leaveRoom: cleanup,
    getState: () => ({ ...state, players: getPlayersArray() })
  };
})();
