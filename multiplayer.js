// Hybrid Multiplayer: WebRTC (PeerJS) primary + automatic WebSocket relay (MQTT over WSS) fallback.
// Direct P2P WebRTC is used whenever networks allow it, and WSS relay seamlessly takes over within
// ~2.5s on strict NATs, VPNs, cellular networks, or TV browsers so joins never time out.
// Player records are keyed by name and kept on the host until the lobby closes.
(() => {
  const ROOM_PREFIX = "winterquiz-v1-";
  const TOPIC_PREFIX = "winterquiz/v2/";
  const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  // Clean, fast, reachable STUN servers only (no dead/blackhole TURN endpoints)
  const PEER_CONFIG = {
    debug: 0,
    config: {
      iceCandidatePoolSize: 4,
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" },
        { urls: "stun:stun2.l.google.com:19302" },
        { urls: "stun:stun.cloudflare.com:3478" }
      ]
    }
  };

  // Public TLS WebSocket MQTT brokers for automatic fallback relay
  const WSS_BROKERS = [
    "wss://broker.emqx.io:8084/mqtt",
    "wss://broker.hivemq.com:8884/mqtt"
  ];

  let peer = null;
  let hostConn = null; // Guest WebRTC DataConnection
  let mqttClient = null; // Host or Guest WSS relay client
  let activeGuestTransport = null; // "webrtc" | "relay" | null
  let guestClientId = "";

  // Host registries
  let webrtcConns = new Map(); // nameKey -> DataConnection
  let relayClients = new Map(); // nameKey -> clientId
  let playersMap = new Map(); // nameKey -> player record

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
    questionOrder: [],
    timerSeconds: 20,
    questionStartedAt: 0,
    questionRevealed: false,
    firstCorrectKey: null,
    firstCorrectName: ""
  };

  function isFinalDoubleRound(qIndex = state.currentQuestionIndex) {
    return state.totalQuestions >= 2 && qIndex === state.totalQuestions - 1;
  }

  let connectTimer = null;
  let relayFallbackTimer = null;
  let joinResendTimer = null;
  let hostReconnectTimer = null;
  let heartbeatInterval = null;
  let hostPruneInterval = null;

  function generateRoomCode(length = 5) {
    let out = "";
    for (let i = 0; i < length; i += 1) {
      out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    return out;
  }

  function generateClientId() {
    return `wq-${Math.random().toString(36).slice(2, 9)}-${Date.now().toString(36)}`;
  }

  // Accepts bare code ("DKELB") or pasted room URL ("https://.../DKELB" or "?room=DKELB")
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

  function getTopics(roomCode) {
    const base = `${TOPIC_PREFIX}${roomCode}`;
    return {
      toHost: `${base}/to-host`,
      broadcast: `${base}/broadcast`,
      toClient: (cid) => `${base}/to-client/${cid}`
    };
  }

  function getPlayersArray() {
    return Array.from(playersMap.values()).map((p) => ({
      key: p.key,
      id: p.id,
      name: p.name,
      isHost: p.isHost,
      score: p.score,
      streak: p.streak || 0,
      answered: p.answered,
      connected: p.connected,
      lastPoints: p.lastPoints || 0,
      lastStreakBonus: Boolean(p.lastStreakBonus)
    }));
  }

  function clearAllTimers() {
    [connectTimer, relayFallbackTimer, joinResendTimer, hostReconnectTimer].forEach((t) => {
      if (t) clearTimeout(t);
    });
    connectTimer = null;
    relayFallbackTimer = null;
    joinResendTimer = null;
    hostReconnectTimer = null;

    if (heartbeatInterval) {
      clearInterval(heartbeatInterval);
      heartbeatInterval = null;
    }
    if (hostPruneInterval) {
      clearInterval(hostPruneInterval);
      hostPruneInterval = null;
    }
  }

  function safeWebRtcSend(conn, payload) {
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

  function safeMqttPublish(topic, payload) {
    if (!mqttClient || !mqttClient.connected) return;
    try {
      mqttClient.publish(topic, JSON.stringify(payload), { qos: 0, retain: false });
    } catch {
      // Ignore publish errors during teardown.
    }
  }

  function connectMqttRelay(onReady, brokerIndex = 0) {
    if (typeof window.mqtt?.connect !== "function") {
      onReady?.(null);
      return;
    }
    if (brokerIndex >= WSS_BROKERS.length) {
      onReady?.(null);
      return;
    }

    const url = WSS_BROKERS[brokerIndex];
    let settled = false;
    let client = null;

    const failoverTimer = setTimeout(() => {
      if (settled) return;
      settled = true;
      try {
        client?.end(true);
      } catch {
        // Ignore cleanup errors.
      }
      connectMqttRelay(onReady, brokerIndex + 1);
    }, 4500);

    try {
      client = window.mqtt.connect(url, {
        clientId: generateClientId(),
        clean: true,
        connectTimeout: 4000,
        reconnectPeriod: 3000,
        keepalive: 25
      });
    } catch {
      clearTimeout(failoverTimer);
      connectMqttRelay(onReady, brokerIndex + 1);
      return;
    }

    client.on("connect", () => {
      if (settled) return;
      settled = true;
      clearTimeout(failoverTimer);
      onReady?.(client);
    });

    client.on("error", () => {
      if (settled) return;
      settled = true;
      clearTimeout(failoverTimer);
      try {
        client.end(true);
      } catch {
        // Ignore cleanup errors.
      }
      connectMqttRelay(onReady, brokerIndex + 1);
    });
  }

  function cleanup(notifyPeers = false) {
    if (notifyPeers && state.active) {
      if (state.isHost) {
        broadcast({ type: "room-closed" });
      } else if (activeGuestTransport === "relay" && state.roomCode) {
        const topics = getTopics(state.roomCode);
        safeMqttPublish(topics.toHost, {
          clientId: guestClientId,
          msg: { type: "leave", name: state.playerName }
        });
      }
    }

    clearAllTimers();

    webrtcConns.forEach((conn) => {
      try {
        conn.close();
      } catch {
        // Ignore close errors.
      }
    });
    webrtcConns.clear();
    relayClients.clear();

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

    if (mqttClient) {
      const toClose = mqttClient;
      mqttClient = null;
      setTimeout(() => {
        try {
          toClose.end(true);
        } catch {
          // Ignore close errors.
        }
      }, notifyPeers ? 120 : 0);
    }

    activeGuestTransport = null;
    guestClientId = "";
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
      questionOrder: [],
      timerSeconds: 20,
      questionStartedAt: 0,
      questionRevealed: false,
      firstCorrectKey: null,
      firstCorrectName: ""
    };
  }

  function broadcast(payload) {
    webrtcConns.forEach((conn) => {
      if (conn.open) {
        safeWebRtcSend(conn, payload);
      }
    });
    if (state.roomCode && mqttClient && mqttClient.connected) {
      const topics = getTopics(state.roomCode);
      safeMqttPublish(topics.broadcast, payload);
    }
  }

  function notifyPlayersUpdated() {
    const list = getPlayersArray();
    if (state.isHost) {
      broadcast({ type: "players", players: list });
    }
    callbacks.onPlayersUpdated?.(list);
  }

  function scheduleHostSignalingReconnect(delayMs = 1500) {
    if (hostReconnectTimer) {
      clearTimeout(hostReconnectTimer);
      hostReconnectTimer = null;
    }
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

  window.addEventListener("beforeunload", () => {
    if (state.active) {
      cleanup(true);
    }
  });

  // Shared Host message handler (works identically for WebRTC and WSS Relay guests)
  function handleHostIncomingMessage({ msg, senderId, transport, conn, reply }) {
    if (!msg || typeof msg !== "object") return null;

    if (msg.type === "join") {
      const joinedName = String(msg.name || "").trim().slice(0, 20) || "Player";
      const nameKey = normalizeNameKey(joinedName);

      // Do not allow a guest to overwrite a playing host's slot
      if (!state.hostSpectator && nameKey === state.playerKey) {
        reply({
          type: "join-error",
          message: "That name is already used by the host. Please choose another name."
        });
        if (transport === "webrtc" && conn) {
          setTimeout(() => {
            try {
              conn.close();
            } catch {
              // Ignore close errors.
            }
          }, 200);
        }
        return null;
      }

      // Bind latest transport for this player (replaces old device/transport cleanly)
      if (transport === "webrtc" && conn) {
        const prevConn = webrtcConns.get(nameKey);
        if (prevConn && prevConn !== conn) {
          try {
            prevConn.close();
          } catch {
            // Ignore close errors.
          }
        }
        webrtcConns.set(nameKey, conn);
        relayClients.delete(nameKey);
      } else if (transport === "relay") {
        const prevConn = webrtcConns.get(nameKey);
        if (prevConn) {
          try {
            prevConn.close();
          } catch {
            // Ignore close errors.
          }
          webrtcConns.delete(nameKey);
        }
        relayClients.set(nameKey, senderId);
      }

      const existing = playersMap.get(nameKey);
      let restoredPlayer = null;
      if (existing) {
        existing.id = senderId;
        existing.connected = true;
        existing.transport = transport;
        existing.lastSeen = Date.now();
        restoredPlayer = {
          score: existing.score,
          streak: existing.streak || 0,
          answered: existing.answered,
          lastAnsweredIndex: existing.lastAnsweredIndex,
          lastSelectedIndex: existing.lastSelectedIndex,
          lastPoints: existing.lastPoints || 0,
          lastStreakBonus: Boolean(existing.lastStreakBonus),
          answers: existing.answers || []
        };
      } else {
        playersMap.set(nameKey, {
          key: nameKey,
          id: senderId,
          name: joinedName,
          isHost: false,
          score: 0,
          streak: 0,
          pendingPoints: 0,
          pendingStreak: 0,
          pendingStreakBonus: false,
          lastPoints: 0,
          lastStreakBonus: false,
          answered: false,
          lastAnsweredIndex: -1,
          lastSelectedIndex: -1,
          answers: [],
          connected: true,
          transport,
          lastSeen: Date.now()
        });
      }

      const remainingTimerMs =
        state.phase === "playing" &&
        !state.questionRevealed &&
        state.timerSeconds > 0 &&
        state.questionStartedAt > 0
          ? Math.max(0, state.timerSeconds * 1000 - (Date.now() - state.questionStartedAt))
          : 0;

      const list = getPlayersArray();
      reply({
        type: "welcome",
        roomCode: state.roomCode,
        playerKey: nameKey,
        players: list,
        phase: state.phase,
        questionIndex: state.currentQuestionIndex,
        totalQuestions: state.totalQuestions,
        quizCategories: state.quizCategories,
        questionOrder: state.questionOrder,
        timerSeconds: state.timerSeconds,
        remainingTimerMs,
        questionRevealed: state.questionRevealed,
        firstCorrectKey: state.firstCorrectKey,
        firstCorrectName: state.firstCorrectName,
        restoredPlayer
      });
      notifyPlayersUpdated();
      return nameKey;
    }

    const nameKey = msg.playerKey || normalizeNameKey(msg.name);
    const player = nameKey ? playersMap.get(nameKey) : null;
    if (!player) return null;
    player.lastSeen = Date.now();

    if (msg.type === "heartbeat") {
      if (!player.connected) {
        player.connected = true;
        notifyPlayersUpdated();
      }
      return nameKey;
    }

    if (msg.type === "leave") {
      if (player.id === senderId) {
        relayClients.delete(nameKey);
        player.connected = false;
        notifyPlayersUpdated();
      }
      return nameKey;
    }

    if (msg.type === "answer") {
      if (
        recordPlayerAnswer(
          player,
          Number(msg.questionIndex),
          Number(msg.selectedIndex),
          Boolean(msg.isCorrect),
          msg.answerRecord
        )
      ) {
        notifyPlayersUpdated();
      }
      return nameKey;
    }

    return nameKey;
  }

  function recordPlayerAnswer(player, qIndex, selectedIndex, isCorrect, answerRecord) {
    if (state.questionRevealed || qIndex !== state.currentQuestionIndex) return false;
    if (player.lastAnsweredIndex === qIndex) return false;

    player.lastAnsweredIndex = qIndex;
    player.lastSelectedIndex = Number(selectedIndex);
    player.answered = true;
    player.connected = true;

    let pointsEarned = 0;
    let nextStreak = 0;
    let gotStreakBonus = false;
    let gotFirstBonus = false;
    const doubleRound = isFinalDoubleRound(qIndex);

    if (isCorrect) {
      nextStreak = (player.streak || 0) + 1;
      if (!state.firstCorrectKey) {
        state.firstCorrectKey = player.key;
        state.firstCorrectName = player.name;
        gotFirstBonus = true;
      }
      gotStreakBonus = nextStreak >= 3;
      const basePts = 1 + (gotFirstBonus ? 1 : 0) + (gotStreakBonus ? 1 : 0);
      pointsEarned = doubleRound ? basePts * 2 : basePts;
    }

    // Hold points & streak until all players answer (or timer expires) & host reveals
    player.pendingPoints = pointsEarned;
    player.pendingStreak = nextStreak;
    player.pendingStreakBonus = gotStreakBonus;
    player.lastPoints = 0;
    player.lastStreakBonus = false;

    if (answerRecord && typeof answerRecord === "object") {
      player.answers.push({
        ...answerRecord,
        pointsEarned,
        gotFirstBonus,
        gotStreakBonus,
        doubleRound
      });
    }
    return true;
  }

  function createRoom(
    hostName,
    cbs = {},
    initialTotalQuestions = 0,
    initialHostSpectator = false,
    attempt = 0
  ) {
    const hasPeer = typeof window.Peer === "function";
    const hasMqtt = typeof window.mqtt?.connect === "function";
    if (!hasPeer && !hasMqtt) {
      cbs.onError?.("Multiplayer libraries failed to load. Please refresh and try again.");
      return;
    }

    cleanup(false);
    callbacks = cbs;

    const cleanName = String(hostName || "").trim().slice(0, 20) || "Host";
    const hostKey = normalizeNameKey(cleanName);
    const roomCode = generateRoomCode(5);
    const peerId = ROOM_PREFIX + roomCode;
    const topics = getTopics(roomCode);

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

    let roomReadyFired = false;
    const markRoomReady = (idOverride) => {
      if (!state.active || !state.isHost) return;
      if (idOverride) state.playerId = idOverride;
      if (roomReadyFired) return;
      roomReadyFired = true;
      if (connectTimer) {
        clearTimeout(connectTimer);
        connectTimer = null;
      }

      if (!state.hostSpectator && !playersMap.has(hostKey)) {
        playersMap.set(hostKey, {
          key: hostKey,
          id: state.playerId,
          name: cleanName,
          isHost: true,
          score: 0,
          streak: 0,
          pendingPoints: 0,
          pendingStreak: 0,
          pendingStreakBonus: false,
          lastPoints: 0,
          lastStreakBonus: false,
          answered: false,
          lastAnsweredIndex: -1,
          lastSelectedIndex: -1,
          answers: [],
          connected: true,
          transport: "local",
          lastSeen: Date.now()
        });
      }
      callbacks.onRoomCreated?.(roomCode, getPlayersArray());
    };

    // 1. Start WSS Relay listener immediately (works across all networks/VPNs/TVs)
    if (hasMqtt) {
      connectMqttRelay((client) => {
        if (!client || !state.active || !state.isHost || state.roomCode !== roomCode) {
          try {
            client?.end(true);
          } catch {
            // Ignore cleanup errors.
          }
          return;
        }
        mqttClient = client;
        client.subscribe(topics.toHost, { qos: 0 }, (err) => {
          if (!err) {
            markRoomReady();
          }
        });

        client.on("message", (topic, rawBuf) => {
          if (topic !== topics.toHost || !state.active || !state.isHost) return;
          let envelope = null;
          try {
            envelope = JSON.parse(rawBuf.toString());
          } catch {
            return;
          }
          if (!envelope || !envelope.clientId || !envelope.msg) return;
          const replyTopic = topics.toClient(envelope.clientId);
          handleHostIncomingMessage({
            msg: envelope.msg,
            senderId: envelope.clientId,
            transport: "relay",
            conn: null,
            reply: (payload) => safeMqttPublish(replyTopic, payload)
          });
        });

        // Mark relay players offline if their heartbeat stops for > 26s
        hostPruneInterval = setInterval(() => {
          const now = Date.now();
          let changed = false;
          playersMap.forEach((player) => {
            if (
              !player.isHost &&
              player.transport === "relay" &&
              player.connected &&
              now - (player.lastSeen || 0) > 26000
            ) {
              player.connected = false;
              changed = true;
            }
          });
          if (changed) notifyPlayersUpdated();
        }, 8000);
      });
    }

    // 2. Start WebRTC (PeerJS) listener in parallel for direct P2P
    if (hasPeer) {
      peer = new window.Peer(peerId, PEER_CONFIG);

      peer.on("open", (id) => {
        if (hostReconnectTimer) {
          clearTimeout(hostReconnectTimer);
          hostReconnectTimer = null;
        }
        markRoomReady(id);
      });

      peer.on("disconnected", () => {
        if (state.active && state.isHost && peer && !peer.destroyed) {
          scheduleHostSignalingReconnect(1500);
        }
      });

      peer.on("connection", (conn) => {
        let boundNameKey = null;

        conn.on("data", (msg) => {
          const resolvedKey = handleHostIncomingMessage({
            msg: boundNameKey ? { ...msg, playerKey: boundNameKey } : msg,
            senderId: conn.peer,
            transport: "webrtc",
            conn,
            reply: (payload) => safeWebRtcSend(conn, payload)
          });
          if (resolvedKey && !boundNameKey) {
            boundNameKey = resolvedKey;
          }
        });

        const handleDrop = () => {
          if (!boundNameKey) return;
          if (webrtcConns.get(boundNameKey) !== conn) return;
          webrtcConns.delete(boundNameKey);
          const player = playersMap.get(boundNameKey);
          if (player && player.transport === "webrtc") {
            player.connected = false;
            notifyPlayersUpdated();
          }
        };

        conn.on("close", handleDrop);
        conn.on("error", handleDrop);
      });

      peer.on("error", (err) => {
        if (err?.type === "unavailable-id" && !roomReadyFired && attempt < 3) {
          createRoom(cleanName, cbs, state.totalQuestions, state.hostSpectator, attempt + 1);
          return;
        }
        if (roomReadyFired) {
          if (err?.type === "network" || err?.type === "server-error") {
            scheduleHostSignalingReconnect(2500);
          }
          return;
        }
        if (!hasMqtt) {
          callbacks.onError?.(
            `Connection error: ${err?.message || err?.type || "Unable to create room."}`
          );
        }
      });
    }

    // Fail safely if neither transport connects within 12s
    connectTimer = setTimeout(() => {
      if (!roomReadyFired) {
        cleanup(false);
        cbs.onError?.("Could not create room. Please check your internet connection and try again.");
      }
    }, 12000);
  }

  function joinRoom(playerName, rawRoomCode, cbs = {}) {
    const hasPeer = typeof window.Peer === "function";
    const hasMqtt = typeof window.mqtt?.connect === "function";
    if (!hasPeer && !hasMqtt) {
      cbs.onError?.("Multiplayer libraries failed to load. Please refresh and try again.");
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

    cleanup(false);
    callbacks = cbs;

    const myClientId = generateClientId();
    guestClientId = myClientId;

    state.active = true;
    state.isHost = false;
    state.roomCode = roomCode;
    state.playerId = myClientId;
    state.playerKey = normalizeNameKey(cleanName);
    state.playerName = cleanName;
    state.phase = "lobby";

    const topics = getTopics(roomCode);
    let welcomeReceived = false;
    let relayStarted = false;

    callbacks.onStatus?.(`Connecting to room ${roomCode}...`, "info");

    connectTimer = setTimeout(() => {
      if (!welcomeReceived) {
        cleanup(false);
        cbs.onError?.(
          `Could not find room "${roomCode}". Double-check the room code and make sure the host lobby is open.`
        );
      }
    }, 15000);

    function handleGuestMessage(msg, transport) {
      if (!msg || typeof msg !== "object") return;
      if (activeGuestTransport && activeGuestTransport !== transport) return;

      if (msg.type === "join-error") {
        const errMsg = msg.message || "Unable to join this room.";
        cleanup(false);
        callbacks.onError?.(errMsg);
        return;
      }

      if (msg.type === "room-closed") {
        if (!state.active) return;
        cleanup(false);
        callbacks.onHostDisconnected?.();
        return;
      }

      if (msg.type === "welcome") {
        if (welcomeReceived) return;
        welcomeReceived = true;
        activeGuestTransport = transport;

        if (connectTimer) {
          clearTimeout(connectTimer);
          connectTimer = null;
        }
        if (relayFallbackTimer) {
          clearTimeout(relayFallbackTimer);
          relayFallbackTimer = null;
        }
        if (joinResendTimer) {
          clearTimeout(joinResendTimer);
          joinResendTimer = null;
        }

        // Tear down the unused competing transport cleanly
        if (transport === "webrtc" && mqttClient) {
          try {
            mqttClient.end(true);
          } catch {
            // Ignore cleanup errors.
          }
          mqttClient = null;
        } else if (transport === "relay") {
          if (hostConn) {
            try {
              hostConn.close();
            } catch {
              // Ignore cleanup errors.
            }
            hostConn = null;
          }
          if (peer) {
            try {
              peer.destroy();
            } catch {
              // Ignore cleanup errors.
            }
            peer = null;
          }
          // Send lightweight heartbeat every 8s over relay so host tracks online status
          heartbeatInterval = setInterval(() => {
            if (state.active && activeGuestTransport === "relay") {
              safeMqttPublish(topics.toHost, {
                clientId: guestClientId,
                msg: { type: "heartbeat", playerKey: state.playerKey, name: state.playerName }
              });
            }
          }, 8000);
        }

        state.phase = msg.phase || "lobby";
        state.playerKey = msg.playerKey || state.playerKey;
        state.currentQuestionIndex = Number(msg.questionIndex) || 0;
        state.totalQuestions = Number(msg.totalQuestions) || 0;
        state.quizCategories =
          Array.isArray(msg.quizCategories) && msg.quizCategories.length > 0
            ? msg.quizCategories
            : ["winter"];
        state.questionOrder = Array.isArray(msg.questionOrder) ? msg.questionOrder : [];
        state.timerSeconds =
          typeof msg.timerSeconds === "number" ? Math.max(0, msg.timerSeconds) : 20;
        state.questionRevealed = Boolean(msg.questionRevealed);
        state.firstCorrectKey = msg.firstCorrectKey || null;
        state.firstCorrectName = msg.firstCorrectName || "";
        callbacks.onJoined?.(
          roomCode,
          msg.players || [],
          state.phase,
          state.currentQuestionIndex,
          state.totalQuestions,
          msg.restoredPlayer || null,
          state.questionOrder,
          state.quizCategories,
          {
            questionRevealed: state.questionRevealed,
            firstCorrectKey: state.firstCorrectKey,
            firstCorrectName: state.firstCorrectName,
            timerSeconds: state.timerSeconds,
            remainingTimerMs: Number(msg.remainingTimerMs) || 0,
            isDoublePoints: isFinalDoubleRound(state.currentQuestionIndex)
          }
        );
        return;
      }

      if (!welcomeReceived) return;

      if (msg.type === "players") {
        callbacks.onPlayersUpdated?.(msg.players || []);
      } else if (msg.type === "settings") {
        if (msg.totalQuestions) {
          state.totalQuestions = Number(msg.totalQuestions);
        }
        if (Array.isArray(msg.quizCategories) && msg.quizCategories.length > 0) {
          state.quizCategories = msg.quizCategories;
        }
        if (typeof msg.timerSeconds === "number") {
          state.timerSeconds = Math.max(0, msg.timerSeconds);
        }
        callbacks.onSettingsUpdated?.(
          state.totalQuestions,
          state.quizCategories,
          state.timerSeconds
        );
      } else if (msg.type === "question") {
        state.phase = "playing";
        state.currentQuestionIndex = Number(msg.index) || 0;
        state.questionRevealed = false;
        state.firstCorrectKey = null;
        state.firstCorrectName = "";
        if (msg.totalQuestions) state.totalQuestions = Number(msg.totalQuestions);
        if (Array.isArray(msg.quizCategories) && msg.quizCategories.length > 0) {
          state.quizCategories = msg.quizCategories;
        }
        if (Array.isArray(msg.questionOrder) && msg.questionOrder.length > 0) {
          state.questionOrder = msg.questionOrder;
        }
        if (typeof msg.timerSeconds === "number") {
          state.timerSeconds = Math.max(0, msg.timerSeconds);
        }
        if (msg.players) callbacks.onPlayersUpdated?.(msg.players);
        callbacks.onQuestion?.(
          state.currentQuestionIndex,
          state.totalQuestions,
          state.questionOrder,
          state.quizCategories,
          state.timerSeconds
        );
      } else if (msg.type === "reveal") {
        state.questionRevealed = true;
        state.firstCorrectKey = msg.firstCorrectKey || null;
        state.firstCorrectName = msg.firstCorrectName || "";
        if (msg.players) callbacks.onPlayersUpdated?.(msg.players);
        callbacks.onReveal?.({
          questionIndex: Number(msg.questionIndex),
          firstCorrectKey: state.firstCorrectKey,
          firstCorrectName: state.firstCorrectName,
          isDoublePoints: Boolean(msg.isDoublePoints),
          players: msg.players || []
        });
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
        if (typeof msg.timerSeconds === "number") {
          state.timerSeconds = Math.max(0, msg.timerSeconds);
        }
        if (msg.players) callbacks.onPlayersUpdated?.(msg.players);
        callbacks.onReturnToLobby?.(
          msg.players || [],
          state.totalQuestions,
          state.quizCategories,
          state.timerSeconds
        );
      }
    }

    function startRelayFallback() {
      if (relayStarted || welcomeReceived || !state.active || !hasMqtt) return;
      relayStarted = true;

      connectMqttRelay((client) => {
        if (!client || welcomeReceived || !state.active || state.roomCode !== roomCode) {
          try {
            client?.end(true);
          } catch {
            // Ignore cleanup errors.
          }
          return;
        }

        mqttClient = client;
        const myDirectTopic = topics.toClient(myClientId);

        client.subscribe([myDirectTopic, topics.broadcast], { qos: 0 }, (err) => {
          if (err || welcomeReceived || !state.active) return;

          const sendRelayJoin = () => {
            if (welcomeReceived || !state.active) return;
            safeMqttPublish(topics.toHost, {
              clientId: myClientId,
              msg: { type: "join", name: cleanName }
            });
          };

          sendRelayJoin();
          joinResendTimer = setTimeout(sendRelayJoin, 2500);
        });

        client.on("message", (topic, rawBuf) => {
          if (topic !== myDirectTopic && topic !== topics.broadcast) return;
          let msg = null;
          try {
            msg = JSON.parse(rawBuf.toString());
          } catch {
            return;
          }
          handleGuestMessage(msg, "relay");
        });
      });
    }

    // Try WebRTC (PeerJS) first; automatically kick in WSS Relay after 2.5s if P2P hasn't connected
    if (hasPeer) {
      peer = new window.Peer(PEER_CONFIG);

      if (hasMqtt) {
        relayFallbackTimer = setTimeout(() => {
          if (!welcomeReceived && state.active) {
            startRelayFallback();
          }
        }, 2500);
      }

      peer.on("open", (myId) => {
        if (welcomeReceived || !state.active) return;
        state.playerId = myId;
        const targetPeerId = ROOM_PREFIX + roomCode;
        const conn = peer.connect(targetPeerId, {
          reliable: true,
          serialization: "json"
        });
        hostConn = conn;

        const pc = conn.peerConnection;
        if (pc) {
          pc.addEventListener("iceconnectionstatechange", () => {
            if (
              !welcomeReceived &&
              (pc.iceConnectionState === "failed" || pc.iceConnectionState === "disconnected")
            ) {
              startRelayFallback();
            }
          });
        }

        conn.on("open", () => {
          if (hostConn !== conn || welcomeReceived) return;
          safeWebRtcSend(conn, { type: "join", name: cleanName });
        });

        conn.on("data", (msg) => {
          if (hostConn !== conn) return;
          handleGuestMessage(msg, "webrtc");
        });

        conn.on("close", () => {
          if (activeGuestTransport !== "webrtc" || !state.active) return;
          cleanup(false);
          callbacks.onHostDisconnected?.();
        });

        conn.on("error", () => {
          if (!welcomeReceived) {
            startRelayFallback();
          }
        });
      });

      peer.on("error", () => {
        if (!welcomeReceived) {
          if (hasMqtt) {
            startRelayFallback();
          } else {
            cleanup(false);
            callbacks.onError?.(`Room "${roomCode}" wasn't found. Double-check the code!`);
          }
        }
      });
    } else {
      startRelayFallback();
    }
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
          streak: 0,
          pendingPoints: 0,
          pendingStreak: 0,
          pendingStreakBonus: false,
          lastPoints: 0,
          lastStreakBonus: false,
          answered: false,
          lastAnsweredIndex: -1,
          lastSelectedIndex: -1,
          answers: [],
          connected: true,
          transport: "local",
          lastSeen: Date.now()
        });
        playersMap.forEach((val, key) => rebuilt.set(key, val));
        playersMap = rebuilt;
      }
    }

    notifyPlayersUpdated();
  }

  function hostSetSettings({ totalQuestions, quizCategories, timerSeconds } = {}) {
    if (!state.isHost) return;
    if (totalQuestions !== undefined) {
      state.totalQuestions = Number(totalQuestions) || 0;
    }
    if (Array.isArray(quizCategories) && quizCategories.length > 0) {
      state.quizCategories = [...quizCategories];
    }
    if (timerSeconds !== undefined) {
      state.timerSeconds = Math.max(0, Number(timerSeconds) || 0);
    }
    broadcast({
      type: "settings",
      totalQuestions: state.totalQuestions,
      quizCategories: state.quizCategories,
      timerSeconds: state.timerSeconds
    });
  }

  function hostSetTotalQuestions(totalQuestions) {
    hostSetSettings({ totalQuestions });
  }

  function hostStartQuiz(questionOrder, quizCategories, timerSeconds) {
    if (!state.isHost) return;
    state.phase = "playing";
    state.currentQuestionIndex = 0;
    state.questionRevealed = false;
    state.firstCorrectKey = null;
    state.firstCorrectName = "";
    state.questionOrder = Array.isArray(questionOrder) ? questionOrder : [];
    state.totalQuestions = state.questionOrder.length;
    if (Array.isArray(quizCategories) && quizCategories.length > 0) {
      state.quizCategories = [...quizCategories];
    }
    if (timerSeconds !== undefined) {
      state.timerSeconds = Math.max(0, Number(timerSeconds) || 0);
    }
    state.questionStartedAt = Date.now();
    playersMap.forEach((p) => {
      p.score = 0;
      p.streak = 0;
      p.pendingPoints = 0;
      p.pendingStreak = 0;
      p.pendingStreakBonus = false;
      p.lastPoints = 0;
      p.lastStreakBonus = false;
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
      timerSeconds: state.timerSeconds,
      players: list
    });
    callbacks.onPlayersUpdated?.(list);
  }

  function hostNextQuestion(index) {
    if (!state.isHost) return;
    state.phase = "playing";
    state.currentQuestionIndex = index;
    state.questionRevealed = false;
    state.firstCorrectKey = null;
    state.firstCorrectName = "";
    state.questionStartedAt = Date.now();
    playersMap.forEach((p) => {
      p.answered = false;
      p.pendingPoints = 0;
      p.pendingStreak = 0;
      p.pendingStreakBonus = false;
      p.lastPoints = 0;
      p.lastStreakBonus = false;
    });
    const list = getPlayersArray();
    broadcast({
      type: "question",
      index,
      totalQuestions: state.totalQuestions,
      quizCategories: state.quizCategories,
      questionOrder: state.questionOrder,
      timerSeconds: state.timerSeconds,
      players: list
    });
    callbacks.onPlayersUpdated?.(list);
  }

  function hostRevealQuestion() {
    if (!state.isHost || state.questionRevealed) return null;
    state.questionRevealed = true;
    playersMap.forEach((p) => {
      const answeredThisRound = p.lastAnsweredIndex === state.currentQuestionIndex;
      const earned = answeredThisRound ? Number(p.pendingPoints) || 0 : 0;
      p.score += earned;
      p.streak = answeredThisRound ? Number(p.pendingStreak) || 0 : 0;
      p.lastPoints = earned;
      p.lastStreakBonus = answeredThisRound && Boolean(p.pendingStreakBonus);
      p.pendingPoints = 0;
      p.pendingStreak = 0;
      p.pendingStreakBonus = false;
    });
    const list = getPlayersArray();
    const revealInfo = {
      questionIndex: state.currentQuestionIndex,
      firstCorrectKey: state.firstCorrectKey,
      firstCorrectName: state.firstCorrectName,
      isDoublePoints: isFinalDoubleRound(state.currentQuestionIndex),
      players: list
    };
    broadcast({ type: "reveal", ...revealInfo });
    callbacks.onPlayersUpdated?.(list);
    return revealInfo;
  }

  function hostShowResults() {
    if (!state.isHost) return;
    if (!state.questionRevealed) {
      hostRevealQuestion();
    }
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
    state.questionStartedAt = 0;
    state.questionRevealed = false;
    state.firstCorrectKey = null;
    state.firstCorrectName = "";
    playersMap.forEach((p) => {
      p.score = 0;
      p.streak = 0;
      p.pendingPoints = 0;
      p.pendingStreak = 0;
      p.pendingStreakBonus = false;
      p.lastPoints = 0;
      p.lastStreakBonus = false;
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
      quizCategories: state.quizCategories,
      timerSeconds: state.timerSeconds
    });
    callbacks.onPlayersUpdated?.(list);
  }

  function hostRecordLocalAnswer(questionIndex, selectedIndex, isCorrect, answerRecord) {
    if (!state.isHost) return;
    const hostPlayer = playersMap.get(state.playerKey);
    if (!hostPlayer) return;
    if (recordPlayerAnswer(hostPlayer, questionIndex, selectedIndex, isCorrect, answerRecord)) {
      notifyPlayersUpdated();
    }
  }

  function sendAnswer(questionIndex, selectedIndex, isCorrect, answerRecord) {
    if (!state.active || state.isHost) return;
    const answerMsg = {
      type: "answer",
      playerKey: state.playerKey,
      name: state.playerName,
      questionIndex,
      selectedIndex,
      isCorrect,
      answerRecord
    };

    if (activeGuestTransport === "webrtc" && hostConn && hostConn.open) {
      safeWebRtcSend(hostConn, answerMsg);
    } else if (activeGuestTransport === "relay" && state.roomCode) {
      const topics = getTopics(state.roomCode);
      safeMqttPublish(topics.toHost, {
        clientId: guestClientId,
        msg: answerMsg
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
    hostRevealQuestion,
    hostShowResults,
    hostReturnToLobby,
    hostRecordLocalAnswer,
    sendAnswer,
    leaveRoom: () => cleanup(true),
    getState: () => ({ ...state, players: getPlayersArray() })
  };
})();
