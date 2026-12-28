// Simple WebRTC multiplayer powered by PeerJS (star topology: Host <-> Players).
// Designed to be easy to expand with timers, chat, custom questions, etc.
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
  let clientConns = new Map(); // peerId -> DataConnection (used by host)
  let playersMap = new Map(); // playerId -> { id, name, isHost, score, answered, lastAnsweredIndex }
  let callbacks = {};
  let state = {
    active: false,
    isHost: false,
    roomCode: "",
    playerId: "",
    playerName: "",
    phase: "idle", // idle | lobby | playing | results
    currentQuestionIndex: 0,
    totalQuestions: 0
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

  function getPlayersArray() {
    return Array.from(playersMap.values()).map((p) => ({
      id: p.id,
      name: p.name,
      isHost: p.isHost,
      score: p.score,
      answered: p.answered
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
      roomCode: "",
      playerId: "",
      playerName: "",
      phase: "idle",
      currentQuestionIndex: 0,
      totalQuestions: 0
    };
  }

  function broadcast(payload) {
    clientConns.forEach((conn) => {
      if (conn.open) {
        try {
          conn.send(payload);
        } catch {
          // Ignore broken pipe; close event handles cleanup.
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

  function createRoom(hostName, cbs = {}, initialTotalQuestions = 0, attempt = 0) {
    if (typeof window.Peer !== "function") {
      cbs.onError?.("WebRTC library failed to load. Please refresh and try again.");
      return;
    }

    cleanup();
    callbacks = cbs;

    const cleanName = String(hostName || "").trim().slice(0, 20) || "Host";
    const roomCode = generateRoomCode(5);
    const peerId = ROOM_PREFIX + roomCode;

    state.active = true;
    state.isHost = true;
    state.roomCode = roomCode;
    state.playerId = peerId;
    state.playerName = cleanName;
    state.phase = "lobby";
    state.totalQuestions = Number(initialTotalQuestions) || 0;

    callbacks.onStatus?.("Creating room...", "info");

    peer = new window.Peer(peerId, PEER_CONFIG);

    peer.on("open", (id) => {
      state.playerId = id;
      playersMap.set(id, {
        id,
        name: cleanName,
        isHost: true,
        score: 0,
        answered: false,
        lastAnsweredIndex: -1
      });
      callbacks.onStatus?.("Room open! Share the code so friends can join.", "ok");
      callbacks.onRoomCreated?.(roomCode, getPlayersArray());
    });

    peer.on("connection", (conn) => {
      conn.on("data", (msg) => {
        if (!msg || typeof msg !== "object") return;

        if (msg.type === "join") {
          const joinedName = String(msg.name || "").trim().slice(0, 20) || "Player";
          clientConns.set(conn.peer, conn);
          playersMap.set(conn.peer, {
            id: conn.peer,
            name: joinedName,
            isHost: false,
            score: 0,
            answered: false,
            lastAnsweredIndex: -1
          });

          const list = getPlayersArray();
          conn.send({
            type: "welcome",
            roomCode: state.roomCode,
            players: list,
            phase: state.phase,
            questionIndex: state.currentQuestionIndex,
            totalQuestions: state.totalQuestions
          });
          notifyPlayersUpdated();
        } else if (msg.type === "answer") {
          const player = playersMap.get(conn.peer);
          if (!player) return;
          const qIndex = Number(msg.questionIndex);
          if (player.lastAnsweredIndex === qIndex) return;
          player.lastAnsweredIndex = qIndex;
          player.answered = true;
          if (msg.isCorrect) {
            player.score += 1;
          }
          notifyPlayersUpdated();
        }
      });

      const handleDrop = () => {
        if (clientConns.has(conn.peer) || playersMap.has(conn.peer)) {
          clientConns.delete(conn.peer);
          playersMap.delete(conn.peer);
          notifyPlayersUpdated();
        }
      };

      conn.on("close", handleDrop);
      conn.on("error", handleDrop);
    });

    peer.on("error", (err) => {
      if (err?.type === "unavailable-id" && attempt < 3) {
        createRoom(cleanName, cbs, state.totalQuestions, attempt + 1);
        return;
      }
      callbacks.onError?.(`Connection error: ${err?.message || err?.type || "Unable to create room."}`);
    });
  }

  function joinRoom(playerName, rawRoomCode, cbs = {}) {
    if (typeof window.Peer !== "function") {
      cbs.onError?.("WebRTC library failed to load. Please refresh and try again.");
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

        if (msg.type === "welcome") {
          state.phase = msg.phase || "lobby";
          state.currentQuestionIndex = Number(msg.questionIndex) || 0;
          state.totalQuestions = Number(msg.totalQuestions) || 0;
          callbacks.onStatus?.(`Connected to room ${roomCode}!`, "ok");
          callbacks.onJoined?.(
            roomCode,
            msg.players || [],
            state.phase,
            state.currentQuestionIndex,
            state.totalQuestions
          );
        } else if (msg.type === "players") {
          callbacks.onPlayersUpdated?.(msg.players || []);
        } else if (msg.type === "settings") {
          if (msg.totalQuestions) {
            state.totalQuestions = Number(msg.totalQuestions);
            callbacks.onSettingsUpdated?.(state.totalQuestions);
          }
        } else if (msg.type === "question") {
          state.phase = "playing";
          state.currentQuestionIndex = Number(msg.index) || 0;
          if (msg.totalQuestions) state.totalQuestions = Number(msg.totalQuestions);
          if (msg.players) callbacks.onPlayersUpdated?.(msg.players);
          callbacks.onQuestion?.(state.currentQuestionIndex, state.totalQuestions);
        } else if (msg.type === "results") {
          state.phase = "results";
          if (msg.players) callbacks.onPlayersUpdated?.(msg.players);
          callbacks.onResults?.(msg.players || []);
        } else if (msg.type === "lobby") {
          state.phase = "lobby";
          if (msg.players) callbacks.onPlayersUpdated?.(msg.players);
          callbacks.onReturnToLobby?.(msg.players || []);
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

  function hostSetTotalQuestions(totalQuestions) {
    if (!state.isHost) return;
    state.totalQuestions = Number(totalQuestions) || 0;
    broadcast({ type: "settings", totalQuestions: state.totalQuestions });
  }

  function hostStartQuiz(totalQuestions) {
    if (!state.isHost) return;
    state.phase = "playing";
    state.currentQuestionIndex = 0;
    state.totalQuestions = Number(totalQuestions) || 0;
    playersMap.forEach((p) => {
      p.score = 0;
      p.answered = false;
      p.lastAnsweredIndex = -1;
    });
    const list = getPlayersArray();
    broadcast({
      type: "question",
      index: 0,
      totalQuestions: state.totalQuestions,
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
    playersMap.forEach((p) => {
      p.answered = false;
    });
    const list = getPlayersArray();
    broadcast({ type: "lobby", players: list });
    callbacks.onPlayersUpdated?.(list);
  }

  function hostRecordLocalAnswer(questionIndex, isCorrect) {
    if (!state.isHost) return;
    const hostPlayer = playersMap.get(state.playerId);
    if (!hostPlayer || hostPlayer.lastAnsweredIndex === questionIndex) return;
    hostPlayer.lastAnsweredIndex = questionIndex;
    hostPlayer.answered = true;
    if (isCorrect) {
      hostPlayer.score += 1;
    }
    notifyPlayersUpdated();
  }

  function sendAnswer(questionIndex, selectedIndex, isCorrect) {
    if (!state.active || state.isHost) return;
    if (hostConn && hostConn.open) {
      hostConn.send({
        type: "answer",
        questionIndex,
        selectedIndex,
        isCorrect
      });
    }
  }

  window.QuizMultiplayer = {
    createRoom,
    joinRoom,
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
