// Simple WebRTC multiplayer powered by PeerJS (star topology: Host <-> Players).
// Player records are keyed by name and kept on the host until the lobby closes,
// so disconnected players can rejoin from any device using the same name.
(() => {
  const ROOM_PREFIX = "winterquiz-v1-";
  const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const PEER_CONFIG = {
    debug: 0,
    config: {
      iceCandidatePoolSize: 4,
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" },
        { urls: "stun:stun2.l.google.com:19302" },
        { urls: "stun:stun.cloudflare.com:3478" },
        { urls: "stun:openrelay.metered.ca:80" },
        {
          urls: "turn:openrelay.metered.ca:80",
          username: "openrelayproject",
          credential: "openrelayproject"
        },
        {
          urls: "turn:openrelay.metered.ca:443",
          username: "openrelayproject",
          credential: "openrelayproject"
        },
        {
          urls: "turn:openrelay.metered.ca:443?transport=tcp",
          username: "openrelayproject",
          credential: "openrelayproject"
        }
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
    quizCategories: ["winter"],
    questionOrder: []
  };
  let connectTimer = null;
  let retryTimer = null;
  let joinResendTimer = null;
  let hostReconnectTimer = null;

  function generateRoomCode(length = 5) {
    let out = "";
    for (let i = 0; i < length; i += 1) {
      out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    return out;
  }

  // Accepts either a bare code ("DKELB") or a pasted room URL ("https://.../DKELB" or "?room=DKELB")
  function normalizeRoomCode(raw) {
    const str = String(raw || "").trim();
    if (!str) return "";

    const queryMatch = str.match(/[?&]room=([A-Za-z0-9]{4,8})/i);
    if (queryMatch) {
      return queryMatch[1].toUpperCase();
    }

    if (str.includes("/") || str.includes(".")) {
      const cleanedUrl = str.split("?")[0].split("#")[0].replace(/\/+$/, "");
      const lastSeg = cleanedUrl.split("/").pop() || "";
      if (/^[A-Za-z0-9]{4,8}$/.test(lastSeg)) {
        return lastSeg.toUpperCase();
      }
    }

    return str.toUpperCase().replace(/[^A-Z0-9]/g, "");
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

  function clearJoinTimers() {
    if (connectTimer) {
      clearTimeout(connectTimer);
      connectTimer = null;
    }
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
    if (joinResendTimer) {
      clearTimeout(joinResendTimer);
      joinResendTimer = null;
    }
  }

  function clearHostReconnectTimer() {
    if (hostReconnectTimer) {
      clearTimeout(hostReconnectTimer);
      hostReconnectTimer = null;
    }
  }

  function safeSend(conn, payload) {
    if (!conn) return;
    const transmit = () => {
      try {
        conn.send(payload);
      } catch {
        // Ignore broken pipe; close event handles state cleanup.
      }
    };
    if (conn.open) {
      transmit();
    } else if (typeof conn.once === "function") {
      conn.once("open", transmit);
    }
  }

  function cleanup() {
    clearJoinTimers();
    clearHostReconnectTimer();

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
      quizCategories: ["winter"],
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

  function scheduleHostSignalingReconnect(delayMs = 1500) {
    clearHostReconnectTimer();
    if (!state.active || !state.isHost || !peer || peer.destroyed) return;
    hostReconnectTimer = setTimeout(() => {
      if (!state.active || !state.isHost || !peer || peer.destroyed) return;
      if (peer.disconnected) {
        try {
          peer.reconnect();
        } catch {
          scheduleHostSignalingReconnect(Math.min(delayMs * 2, 10000));
        }
      }
    }, delayMs);
  }

  window.addEventListener("online", () => {
    if (state.active && state.isHost && peer && !peer.destroyed && peer.disconnected) {
      scheduleHostSignalingReconnect(500);
    }
  });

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
    state.quizCategories = ["winter"];

    callbacks.onStatus?.("Creating room...", "info");

    peer = new window.Peer(peerId, PEER_CONFIG);
    let roomCreatedOnce = false;

    peer.on("open", (id) => {
      clearHostReconnectTimer();
      state.playerId = id;
      if (roomCreatedOnce) {
        // Reconnected to signaling server after idle disconnect — keep existing room alive!
        return;
      }
      roomCreatedOnce = true;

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

    // Keep the host reachable on PeerJS signaling if the WebSocket idles or drops
    peer.on("disconnected", () => {
      if (state.active && state.isHost && peer && !peer.destroyed) {
        scheduleHostSignalingReconnect(1500);
      }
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
            safeSend(conn, {
              type: "join-error",
              message: "That name is already used by the host. Please choose another name."
            });
            setTimeout(() => {
              try {
                conn.close();
              } catch {
                // Ignore close errors.
              }
            }, 200);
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
          safeSend(conn, {
            type: "welcome",
            roomCode: state.roomCode,
            playerKey: nameKey,
            players: list,
            phase: state.phase,
            questionIndex: state.currentQuestionIndex,
            totalQuestions: state.totalQuestions,
            quizCategories: state.quizCategories,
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
      if (err?.type === "unavailable-id" && !roomCreatedOnce && attempt < 3) {
        createRoom(cleanName, cbs, state.totalQuestions, state.hostSpectator, attempt + 1);
        return;
      }
      if (roomCreatedOnce && (err?.type === "network" || err?.type === "server-error")) {
        scheduleHostSignalingReconnect(2500);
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
    let welcomeReceived = false;
    let connectAttempt = 0;

    connectTimer = setTimeout(() => {
      if (!welcomeReceived) {
        cleanup();
        cbs.onError?.(
          "Timed out trying to reach that room. Double-check the code, make sure the host lobby is still open, and disable any browser VPN if enabled."
        );
      }
    }, 20000);

    function openHostChannel() {
      if (!peer || peer.destroyed || !state.active || welcomeReceived) return;
      connectAttempt += 1;

      if (hostConn) {
        try {
          hostConn.close();
        } catch {
          // Ignore close errors.
        }
        hostConn = null;
      }

      const targetPeerId = ROOM_PREFIX + roomCode;
      const conn = peer.connect(targetPeerId, {
        reliable: true,
        serialization: "json"
      });
      hostConn = conn;

      // Monitor WebRTC ICE failures for clearer diagnostics
      const attachIceWatcher = () => {
        const pc = conn.peerConnection;
        if (!pc) return;
        pc.addEventListener("iceconnectionstatechange", () => {
          if (hostConn !== conn || welcomeReceived) return;
          if (pc.iceConnectionState === "failed") {
            if (connectAttempt === 1) {
              callbacks.onStatus?.(`Retrying connection to ${roomCode}...`, "info");
              openHostChannel();
            } else {
              clearJoinTimers();
              cleanup();
              callbacks.onError?.(
                "WebRTC connection was blocked by a firewall or VPN. Try disabling VPN or connecting on the same Wi-Fi."
              );
            }
          }
        });
      };
      attachIceWatcher();

      // If the first handshake hasn't opened after 9s, retry once cleanly
      if (connectAttempt === 1) {
        retryTimer = setTimeout(() => {
          if (!welcomeReceived && hostConn === conn && !conn.open) {
            callbacks.onStatus?.(`Still connecting to ${roomCode}...`, "info");
            openHostChannel();
          }
        }, 9000);
      }

      conn.on("open", () => {
        if (hostConn !== conn) return;
        if (retryTimer) {
          clearTimeout(retryTimer);
          retryTimer = null;
        }
        safeSend(conn, { type: "join", name: cleanName });

        // Re-send join once after 2s if welcome hasn't arrived yet
        joinResendTimer = setTimeout(() => {
          if (!welcomeReceived && hostConn === conn && conn.open) {
            safeSend(conn, { type: "join", name: cleanName });
          }
        }, 2000);
      });

      conn.on("data", (msg) => {
        if (hostConn !== conn) return;
        if (!msg || typeof msg !== "object") return;

        if (msg.type === "join-error") {
          clearJoinTimers();
          const errMsg = msg.message || "Unable to join this room.";
          cleanup();
          callbacks.onError?.(errMsg);
          return;
        }

        if (msg.type === "welcome") {
          welcomeReceived = true;
          clearJoinTimers();
          state.phase = msg.phase || "lobby";
          state.playerKey = msg.playerKey || state.playerKey;
          state.currentQuestionIndex = Number(msg.questionIndex) || 0;
          state.totalQuestions = Number(msg.totalQuestions) || 0;
          state.quizCategories =
            Array.isArray(msg.quizCategories) && msg.quizCategories.length > 0
              ? msg.quizCategories
              : ["winter"];
          state.questionOrder = Array.isArray(msg.questionOrder) ? msg.questionOrder : [];
          callbacks.onJoined?.(
            roomCode,
            msg.players || [],
            state.phase,
            state.currentQuestionIndex,
            state.totalQuestions,
            msg.restoredPlayer || null,
            state.questionOrder,
            state.quizCategories
          );
        } else if (msg.type === "players") {
          callbacks.onPlayersUpdated?.(msg.players || []);
        } else if (msg.type === "settings") {
          if (msg.totalQuestions) {
            state.totalQuestions = Number(msg.totalQuestions);
          }
          if (Array.isArray(msg.quizCategories) && msg.quizCategories.length > 0) {
            state.quizCategories = msg.quizCategories;
          }
          callbacks.onSettingsUpdated?.(state.totalQuestions, state.quizCategories);
        } else if (msg.type === "question") {
          state.phase = "playing";
          state.currentQuestionIndex = Number(msg.index) || 0;
          if (msg.totalQuestions) state.totalQuestions = Number(msg.totalQuestions);
          if (Array.isArray(msg.quizCategories) && msg.quizCategories.length > 0) {
            state.quizCategories = msg.quizCategories;
          }
          if (Array.isArray(msg.questionOrder) && msg.questionOrder.length > 0) {
            state.questionOrder = msg.questionOrder;
          }
          if (msg.players) callbacks.onPlayersUpdated?.(msg.players);
          callbacks.onQuestion?.(
            state.currentQuestionIndex,
            state.totalQuestions,
            state.questionOrder,
            state.quizCategories
          );
        } else if (msg.type === "results") {
          state.phase = "results";
          if (msg.players) callbacks.onPlayersUpdated?.(msg.players);
          callbacks.onResults?.(msg.players || []);
        } else if (msg.type === "lobby") {
          state.phase = "lobby";
          state.questionOrder = [];
          if (msg.totalQuestions) state.totalQuestions = Number(msg.totalQuestions);
          if (Array.isArray(msg.quizCategories) && msg.quizCategories.length > 0) {
            state.quizCategories = msg.quizCategories;
          }
          if (msg.players) callbacks.onPlayersUpdated?.(msg.players);
          callbacks.onReturnToLobby?.(msg.players || [], state.totalQuestions, state.quizCategories);
        }
      });

      conn.on("close", () => {
        if (hostConn !== conn || !state.active) return;
        if (!welcomeReceived) return;
        cleanup();
        callbacks.onHostDisconnected?.();
      });

      conn.on("error", () => {
        if (hostConn !== conn) return;
        if (welcomeReceived) {
          callbacks.onError?.("Lost connection to the room.");
        }
      });
    }

    peer.on("open", (myId) => {
      state.playerId = myId;
      openHostChannel();
    });

    peer.on("error", (err) => {
      if (err?.type === "peer-unavailable") {
        clearJoinTimers();
        cleanup();
        callbacks.onError?.(`Room "${roomCode}" wasn't found. Double-check the code!`);
        return;
      }
      if (!welcomeReceived) {
        clearJoinTimers();
        cleanup();
        callbacks.onError?.(`Connection error: ${err?.message || err?.type || "Could not connect."}`);
      }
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

  function hostSetSettings({ totalQuestions, quizCategories } = {}) {
    if (!state.isHost) return;
    if (totalQuestions !== undefined) {
      state.totalQuestions = Number(totalQuestions) || 0;
    }
    if (Array.isArray(quizCategories) && quizCategories.length > 0) {
      state.quizCategories = [...quizCategories];
    }
    broadcast({
      type: "settings",
      totalQuestions: state.totalQuestions,
      quizCategories: state.quizCategories
    });
  }

  function hostSetTotalQuestions(totalQuestions) {
    hostSetSettings({ totalQuestions });
  }

  function hostStartQuiz(questionOrder, quizCategories) {
    if (!state.isHost) return;
    state.phase = "playing";
    state.currentQuestionIndex = 0;
    state.questionOrder = Array.isArray(questionOrder) ? questionOrder : [];
    state.totalQuestions = state.questionOrder.length;
    if (Array.isArray(quizCategories) && quizCategories.length > 0) {
      state.quizCategories = [...quizCategories];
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
      quizCategories: state.quizCategories,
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
      quizCategories: state.quizCategories,
      questionOrder: state.questionOrder,
      players: list
    });
    callbacks.onPlayersUpdated?.(list);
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
      quizCategories: state.quizCategories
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
      safeSend(hostConn, {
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
    normalizeRoomCode,
    hostSetSpectatorMode,
    hostSetSettings,
    hostSetTotalQuestions,
    hostStartQuiz,
    hostNextQuestion,
    hostShowResults,
    hostReturnToLobby,
    hostRecordLocalAnswer,
    sendAnswer,
    leaveRoom: cleanup,
    getState: () => ({ ...state, players: getPlayersArray() })
  };
})();
