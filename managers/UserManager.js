import { ROLES } from "../config/config.js";

class UserManager {
  constructor() {
    this.users = new Map();
    this.pendingUsers = new Map();
    this.adminSocketId = null;
  }

  generateColor() {
    const colors = [
      "#FF6B6B", "#4ECDC4", "#45B7D1", "#96CEB4",
      "#FFEAA7", "#DDA0DD", "#98D8C8", "#F7DC6F",
      "#BB8FCE", "#85C1E9", "#F8B500", "#00CED1",
      "#FF8C00", "#9370DB", "#20B2AA", "#FF69B4",
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  addUser(socketId, userData) {
    const user = {
      id: socketId,
      name: userData.name,
      role: userData.isAdmin ? ROLES.ADMIN : ROLES.PENDING,
      joinedAt: new Date().toISOString(),
      color: this.generateColor(),
    };

    if (userData.isAdmin) {
      this.adminSocketId = socketId;
      this.users.set(socketId, user);
      return { user, approved: true };
    }

    if (!this.adminSocketId || !this.users.has(this.adminSocketId)) {
      user.role = ROLES.ADMIN;
      this.adminSocketId = socketId;
      this.users.set(socketId, user);
      return { user, approved: true };
    }

    this.pendingUsers.set(socketId, user);
    return { user, approved: false };
  }

  approveUser(socketId, role = ROLES.EDITOR) {
    const user = this.pendingUsers.get(socketId);
    if (user) {
      user.role = role;
      this.users.set(socketId, user);
      this.pendingUsers.delete(socketId);
      return user;
    }
    return null;
  }

  rejectUser(socketId) {
    const user = this.pendingUsers.get(socketId);
    this.pendingUsers.delete(socketId);
    return user;
  }

  removeUser(socketId) {
    const user = this.users.get(socketId) || this.pendingUsers.get(socketId);
    this.users.delete(socketId);
    this.pendingUsers.delete(socketId);

    if (socketId === this.adminSocketId) {
      this.adminSocketId = null;
      const nextUser = this.users.values().next().value;
      if (nextUser) {
        nextUser.role = ROLES.ADMIN;
        this.adminSocketId = nextUser.id;
      }
    }
    return user;
  }

  getUser(socketId) {
    return this.users.get(socketId);
  }

  getAllUsers() {
    return Array.from(this.users.values());
  }

  getPendingUsers() {
    return Array.from(this.pendingUsers.values());
  }

  isAdmin(socketId) {
    return this.users.get(socketId)?.role === ROLES.ADMIN;
  }
}

export default new UserManager();