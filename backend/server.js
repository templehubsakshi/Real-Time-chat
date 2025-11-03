import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import ChatRoom from './models/Chat.js';
import "./models/User.js";
import "./models/Post.js"; 

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST", "PATCH"],
    credentials: true,
  },
});

app.use(cors({
  origin: "http://localhost:5173",
  credentials: true
}));
app.use(express.json());

// ============================================
// MongoDB Connection
// ============================================
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('✅ MongoDB Connected (Chat Module)');
    console.log('📊 Connected to DB:', mongoose.connection.name);
    console.log('📂 Collections:', Object.keys(mongoose.connection.collections));
  })
  .catch((err) => console.error('❌ MongoDB Error:', err));
// ============================================
// Active Users Map
// ============================================
const activeUsers = new Map(); // userId -> socketId
const userSockets = new Map(); // socketId -> userId

// ============================================
// SOCKET.IO - CHAT HANDLERS
// ============================================
io.on('connection', (socket) => {
  console.log('🔌 User connected:', socket.id);

  // User joins with their ID
  socket.on('user:join', (userId) => {
    activeUsers.set(userId, socket.id);
    userSockets.set(socket.id, userId);
    socket.userId = userId;
    console.log(`✅ User ${userId} online`);
  });

  // Join a specific chat room
  socket.on('room:join', async (roomId) => {
    if (!mongoose.Types.ObjectId.isValid(roomId)) {
      console.error(`❌ Invalid Room ID: ${roomId}`);
      socket.emit('error', { message: 'Invalid Room ID' });
      return;
    }

    try {
      socket.join(roomId);
      console.log(`📥 User ${socket.userId} joined room ${roomId}`);
      
      // Load chat history with populated fields
      const chatRoom = await ChatRoom.findById(roomId)
        .populate('postOwner', 'name avatar email')
        .populate('claimer', 'name avatar email')
        .populate('postId', 'title images type')
        .populate('messages.sender', 'name avatar');
      
      if (!chatRoom) {
        socket.emit('error', { message: 'Chat room not found' });
        return;
      }

      if (chatRoom.status !== 'active') {
        socket.emit('error', { message: 'Chat room is not active' });
        return;
      }

      // Send room history to the user
      socket.emit('room:history', {
        room: {
          _id: chatRoom._id,
          postOwner: chatRoom.postOwner,
          claimer: chatRoom.claimer,
          postId: chatRoom.postId,
          status: chatRoom.status
        },
        messages: chatRoom.messages
      });

      console.log(`📤 Sent history to user ${socket.userId} for room ${roomId}`);
    } catch (err) {
      console.error('❌ Error loading chat:', err);
      socket.emit('error', { message: 'Failed to load chat' });
    }
  });

  // Send message - SIMPLIFIED VERSION
  socket.on('message:send', async (data) => {
    const { roomId, senderId, text } = data;
    
    console.log('📨 Received message:', { roomId, senderId, text });

    if (!text || !text.trim()) {
      socket.emit('error', { message: 'Message cannot be empty' });
      return;
    }

    if (!mongoose.Types.ObjectId.isValid(roomId)) {
      socket.emit('error', { message: 'Invalid Room ID' });
      return;
    }

    try {
      const chatRoom = await ChatRoom.findById(roomId);
      
      if (!chatRoom) {
        socket.emit('error', { message: 'Chat room not found' });
        return;
      }

      if (chatRoom.status !== 'active') {
        socket.emit('error', { message: 'Chat not active' });
        return;
      }

      // Verify sender is participant
      const isParticipant = 
        chatRoom.postOwner.toString() === senderId || 
        chatRoom.claimer.toString() === senderId;

      if (!isParticipant) {
        console.error(`❌ Unauthorized: ${senderId} not in room ${roomId}`);
        socket.emit('error', { message: 'Unauthorized' });
        return;
      }

      // Create and save message
      const message = {
        sender: new mongoose.Types.ObjectId(senderId),
        text: text.trim(),
        timestamp: new Date(),
        read: false,
      };

      chatRoom.messages.push(message);
      chatRoom.updatedAt = new Date();
      await chatRoom.save();
      
      // Get the saved message with populated sender
      const savedMessage = chatRoom.messages[chatRoom.messages.length - 1];
      
      // Populate the sender field manually
      const populatedMessage = await ChatRoom.populate(savedMessage, {
        path: 'sender',
        select: 'name avatar'
      });

      console.log('💬 Message saved:', populatedMessage);

      // Broadcast to ALL users in the room (including sender)
      io.to(roomId).emit('message:receive', {
        _id: populatedMessage._id,
        sender: populatedMessage.sender,
        text: populatedMessage.text,
        timestamp: populatedMessage.timestamp,
        read: populatedMessage.read
      });

      // Notify other user if online but not in room
      const recipientId = chatRoom.postOwner.toString() === senderId
        ? chatRoom.claimer.toString()
        : chatRoom.postOwner.toString();

      const recipientSocket = activeUsers.get(recipientId);
      if (recipientSocket && !io.sockets.adapter.rooms.get(roomId)?.has(recipientSocket)) {
        io.to(recipientSocket).emit('notification:new_message', {
          roomId,
          message: {
            text: populatedMessage.text,
            sender: populatedMessage.sender,
            timestamp: populatedMessage.timestamp
          }
        });
      }

      console.log(`✅ Message sent in room ${roomId}`);
    } catch (err) {
      console.error('❌ Error sending message:', err);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  // Mark messages as read
  socket.on('messages:mark_read', async ({ roomId, userId }) => {
    try {
      await ChatRoom.updateOne(
        { _id: roomId },
        { $set: { 'messages.$[elem].read': true } },
        { 
          arrayFilters: [{ 
            'elem.sender': { $ne: userId }, 
            'elem.read': false 
          }] 
        }
      );
      
      socket.to(roomId).emit('messages:read', { userId, roomId });
      console.log(`✅ Messages marked read in ${roomId}`);
    } catch (err) {
      console.error('❌ Error marking read:', err);
    }
  });

  // Typing indicators
  socket.on('typing:start', ({ roomId, userId, userName }) => {
    socket.to(roomId).emit('typing:user', { 
      userId, 
      userName,
      isTyping: true 
    });
  });

  socket.on('typing:stop', ({ roomId, userId }) => {
    socket.to(roomId).emit('typing:user', { 
      userId, 
      isTyping: false 
    });
  });

  // Leave room
  socket.on('room:leave', (roomId) => {
    socket.leave(roomId);
    console.log(`📤 User ${socket.userId} left room ${roomId}`);
  });

  // Disconnect
  socket.on('disconnect', () => {
    const userId = userSockets.get(socket.id);
    if (userId) {
      activeUsers.delete(userId);
      userSockets.delete(socket.id);
      console.log(`👋 User ${userId} disconnected`);
    }
  });
});

// ============================================
// REST APIs - CHAT ONLY
// ============================================

// Get all chat rooms for a user
app.get('/api/chat/rooms/:userId', async (req, res) => {
  try {
    const rooms = await ChatRoom.find({
      $or: [
        { postOwner: req.params.userId }, 
        { claimer: req.params.userId }
      ],
      status: 'active',
    })
      .populate('postOwner', 'name avatar')
      .populate('claimer', 'name avatar')
      .populate('postId', 'title images type')
      .sort({ updatedAt: -1 });

    const roomsWithInfo = rooms.map(room => {
      const unreadCount = room.messages.filter(
        msg => msg.sender.toString() !== req.params.userId && !msg.read
      ).length;

      const lastMessage = room.messages.length > 0 
        ? room.messages[room.messages.length - 1] 
        : null;

      return {
        _id: room._id,
        postOwner: room.postOwner,
        claimer: room.claimer,
        postId: room.postId,
        status: room.status,
        createdAt: room.createdAt,
        updatedAt: room.updatedAt,
        unreadCount,
        lastMessage
      };
    });

    res.json({ success: true, rooms: roomsWithInfo });
  } catch (err) {
    console.error('❌ Error fetching rooms:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get single chat room with full messages
app.get('/api/chat/room/:roomId', async (req, res) => {
  try {
    const room = await ChatRoom.findById(req.params.roomId)
      .populate('postOwner', 'name avatar')
      .populate('claimer', 'name avatar')
      .populate('postId', 'title images type description')
      .populate('messages.sender', 'name avatar');

    if (!room) {
      return res.status(404).json({ 
        success: false, 
        error: 'Chat room not found' 
      });
    }

    res.json({ success: true, room });
  } catch (err) {
    console.error('❌ Error fetching room:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Close a chat room
app.patch('/api/chat/room/:roomId/close', async (req, res) => {
  try {
    const room = await ChatRoom.findById(req.params.roomId);
    
    if (!room) {
      return res.status(404).json({ 
        success: false, 
        error: 'Chat room not found' 
      });
    }

    room.status = 'closed';
    await room.save();

    io.to(req.params.roomId).emit('room:closed', { 
      roomId: req.params.roomId 
    });

    res.json({ 
      success: true, 
      message: 'Chat closed successfully' 
    });
  } catch (err) {
    console.error('❌ Error closing room:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok',
    module: 'chat',
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    activeUsers: activeUsers.size
  });
});

// ============================================
// START SERVER
// ============================================
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`💬 Chat Server running on port ${PORT}`);
  console.log(`📊 MongoDB: ${process.env.MONGODB_URI}`);
});

export { io, activeUsers };