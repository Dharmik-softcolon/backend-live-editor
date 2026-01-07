import { EVENTS, ROLES } from "../config/config.js";
import UserManager from "../managers/UserManager.js";
import DocumentManager from "../managers/DocumentManager.js";

export const setupSocketHandlers = (io) => {
  io.on(EVENTS.CONNECTION, (socket) => {
    console.log(`🔌 Connected: ${socket.id}`);

    let currentUser = null;

    // User join
    socket.on(EVENTS.USER_JOIN, (userData) => {
      console.log(`👤 User joining: ${userData.name}`);
      const { user, approved } = UserManager.addUser(socket.id, userData);
      currentUser = user;

      if (approved) {
        // Send approval with initial Y.js state
        socket.emit(EVENTS.USER_APPROVED, {
          user,
          users: UserManager.getAllUsers(),
        });

        // Send Y.js document state
        const fullState = DocumentManager.getFullState();
        socket.emit(EVENTS.SYNC_STEP_1, Array.from(fullState));

        // Send current awareness states
        socket.emit(EVENTS.AWARENESS_UPDATE, {
          states: DocumentManager.getAwarenessStates(),
        });

        io.emit(EVENTS.USER_LIST, UserManager.getAllUsers());
        socket.broadcast.emit(EVENTS.USER_JOINED, user);

        if (user.role === ROLES.ADMIN) {
          socket.emit(EVENTS.PENDING_USERS, UserManager.getPendingUsers());
        }
      } else {
        socket.emit(EVENTS.USER_LIST, [user]);
        if (UserManager.adminSocketId) {
          io.to(UserManager.adminSocketId).emit(
              EVENTS.PENDING_USERS,
              UserManager.getPendingUsers()
          );
        }
      }
    });

    // Admin approve
    socket.on(EVENTS.ADMIN_APPROVE, ({ userId, role }) => {
      if (!UserManager.isAdmin(socket.id)) {
        socket.emit(EVENTS.ERROR, { message: "Not authorized" });
        return;
      }

      const user = UserManager.approveUser(userId, role || ROLES.EDITOR);
      if (user) {
        io.to(userId).emit(EVENTS.USER_APPROVED, {
          user,
          users: UserManager.getAllUsers(),
        });

        // Send Y.js document state to newly approved user
        const fullState = DocumentManager.getFullState();
        io.to(userId).emit(EVENTS.SYNC_STEP_1, Array.from(fullState));

        // Send awareness states
        io.to(userId).emit(EVENTS.AWARENESS_UPDATE, {
          states: DocumentManager.getAwarenessStates(),
        });

        io.emit(EVENTS.USER_LIST, UserManager.getAllUsers());
        socket.emit(EVENTS.PENDING_USERS, UserManager.getPendingUsers());
        socket.broadcast.emit(EVENTS.USER_JOINED, user);
      }
    });

    // Admin reject
    socket.on(EVENTS.ADMIN_REJECT, ({ userId }) => {
      if (!UserManager.isAdmin(socket.id)) {
        socket.emit(EVENTS.ERROR, { message: "Not authorized" });
        return;
      }

      const user = UserManager.rejectUser(userId);
      if (user) {
        io.to(userId).emit(EVENTS.USER_REJECTED, {
          message: "Your request was rejected",
        });
        socket.emit(EVENTS.PENDING_USERS, UserManager.getPendingUsers());
      }
    });

    // Y.js sync step 1 - Client sends state vector
    socket.on(EVENTS.SYNC_STEP_1, (clientStateVector) => {
      const user = UserManager.getUser(socket.id);
      if (!user) return;

      try {
        // Send diff to client
        const diff = DocumentManager.getDiff(clientStateVector);
        socket.emit(EVENTS.SYNC_STEP_2, Array.from(diff));
      } catch (error) {
        console.error("Sync step 1 error:", error);
      }
    });

    // Y.js sync update - Client sends document update
    socket.on(EVENTS.SYNC_UPDATE, (update) => {
      const user = UserManager.getUser(socket.id);
      if (!user || user.role === ROLES.VIEWER) return;

      try {
        // Apply update to server document
        DocumentManager.applyUpdate(update);

        // Broadcast to other clients
        socket.broadcast.emit(EVENTS.SYNC_UPDATE, update);
      } catch (error) {
        console.error("Sync update error:", error);
      }
    });

    // Awareness update (cursors, selections)
    socket.on(EVENTS.AWARENESS_UPDATE, (awarenessData) => {
      const user = UserManager.getUser(socket.id);
      if (!user) return;

      // Store awareness state
      DocumentManager.updateAwareness(socket.id, {
        ...awarenessData,
        user: {
          id: user.id,
          name: user.name,
          color: user.color,
        },
      });

      // Broadcast to others
      socket.broadcast.emit(EVENTS.AWARENESS_UPDATE, {
        clientId: socket.id,
        state: {
          ...awarenessData,
          user: {
            id: user.id,
            name: user.name,
            color: user.color,
          },
        },
      });
    });

    // Disconnect
    socket.on(EVENTS.DISCONNECT, () => {
      console.log(`🔌 Disconnected: ${socket.id}`);

      const user = UserManager.removeUser(socket.id);
      DocumentManager.removeAwareness(socket.id);

      if (user) {
        io.emit(EVENTS.USER_LEFT, user);
        io.emit(EVENTS.USER_LIST, UserManager.getAllUsers());

        // Broadcast awareness removal
        io.emit(EVENTS.AWARENESS_UPDATE, {
          clientId: socket.id,
          state: null,
        });

        const newAdmin = UserManager.getAllUsers().find(
            (u) => u.role === ROLES.ADMIN
        );
        if (newAdmin) {
          io.to(newAdmin.id).emit(
              EVENTS.PENDING_USERS,
              UserManager.getPendingUsers()
          );
        }
      }
    });
  });
};